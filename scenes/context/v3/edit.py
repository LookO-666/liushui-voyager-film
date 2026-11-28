"""80 s listening film. All labels and analytical graphics are composited on motion."""
import argparse
from functools import lru_cache
import json
import math
import os
from pathlib import Path
import subprocess
import sys

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
W, H, FPS = 1280, 720, 24
FFMPEG = None
FONT_FILES = {}
PAPER = (222, 236, 241)
GOLD = (135, 203, 236)
SEA = (188, 221, 187)
MUTED = (185, 205, 203)
SERIF, SANS, MONO = "STZHONGS.TTF", "msyh.ttc", "consola.ttf"
from water_scene import render_water

def configure(ffmpeg, fonts, envelope):
    global energy, times, FFMPEG, FONT_FILES
    FFMPEG = ffmpeg
    FONT_FILES = {SERIF: fonts["SERIF"], SANS: fonts["SANS"], MONO: fonts["MONO"]}
    energy = np.asarray(envelope, np.float32)
    times = np.arange(len(energy))/40 - 12
    glyphs.cache_clear()

cv.setNumThreads(2)


def ease(a):
    x = max(0, min(1, a))
    return x*x*(3-2*x)


def ramp(t, lo, hi):
    return ease((t-lo)/(hi-lo))


def present(t, lo, hi, fade=.30):
    return ramp(t, lo, lo+fade)*(1-ramp(t, hi-fade, hi))


def level(t):
    return float(np.interp(t,times,energy))


@lru_cache(maxsize=238)
def glyphs(text, size, font, track):
    face=ImageFont.truetype(FONT_FILES[font],size)
    advance=[face.getlength(c)+track for c in text]
    pad=4
    layer=Image.new("L",(max(2,math.ceil(sum(advance))+2*pad),size*2),0)
    d=ImageDraw.Draw(layer)
    x=pad
    for c,adv in zip(text,advance):
        d.text((x,0),c,font=face,fill=255)
        x+=adv
    bounds=layer.getbbox()
    if bounds: layer=layer.crop(bounds)
    return np.asarray(layer,dtype=np.uint8)


def ink(im,text,x,y,size,opacity=1,*,face=SANS,rgb=PAPER,tracking=0,align="left"):
    if opacity<=.002: return
    mask=glyphs(text,size,face,tracking)
    h,w=mask.shape
    x=round(x-w/2 if align=="center" else (x-w if align=="right" else x))
    y=round(y)
    lx,ly=max(0,x),max(0,y)
    rx,ry=min(W,x+w),min(H,y+h)
    if lx>=rx or ly>=ry:return
    a=mask[ly-y:ry-y,lx-x:rx-x].astype(np.float32)[:,:,None]*(opacity/255)
    dst=im[ly:ry,lx:rx]
    dst[:]=(dst*(1-a)+np.asarray(rgb,np.float32)*a).astype(np.uint8)


Y,X=np.mgrid[:H,:W]
Y=Y.astype(np.float32)/H
X=X.astype(np.float32)/W
LEFT=((1.0-X)**1.24*(.78+.22*np.sin(Y*np.pi))).astype(np.float32)
BOTTOM=np.clip((Y-.55)/.45,0,1)**1.65
DARKEN=np.array([4,8,9],np.float32)
strata=np.random.default_rng(1877).normal(0,1,(H,W)).astype(np.float32)
strata=cv.GaussianBlur(strata,(1,5),.8)
MATTE=np.uint8(np.clip(np.stack([16+7*(1-Y)+strata*1.7,17+8*(1-Y)+strata*1.6,12+7*(1-Y)+strata*1.4],axis=2),0,255))
@lru_cache(maxsize=80)
def light_lut(left, bottom):
    a=np.clip(.01+LEFT*(left*.025)+BOTTOM*(bottom*.025),0,.90)
    return np.rint((1-a)*255).astype(np.uint8)


def veil(im,left=.45,bottom=.36):
    # cv multiply applies a smoothly graduated neutral filter, not a text card.
    mask=light_lut(round(left*40),round(bottom*40))
    return cv.multiply(im,cv.cvtColor(mask,cv.COLOR_GRAY2BGR),scale=1/255)


def tag(im,text,x,y,alpha=1,color=GOLD):
    if alpha>.002:
        ink(im,text,x,y,23,alpha,face=SANS,rgb=color,tracking=1)


def caption(im,text,t,start,end,*,size=31):
    a=present(t,start,end,.22)
    ink(im,text,640,637+3*(1-a),size,a,face=SANS,align="center")


def annotation(im, txt, t, start, end):
    a=present(t,start,end,.3)
    ink(im,txt,91,555,25,a,face=SANS,rgb=PAPER,tracking=.25)


def water(source, mode, override=None):
    # The 20 second replay uses exactly the same optical path and energy samples.
    amp=level(source) if override is None else override
    img=render_water(source+14.5,amp,mode)
    # A quiet, continuous upstream drift gives the listening passage a time scale.
    # Frame coordinates repeat exactly across both takes.
    drift=(.5+.5*math.sin(source*.10-1.05))
    zoom=1.008+drift*.085 if mode=="quiet" else 1.020+.031*math.sin(source*.19+.75)
    zoom=max(1.,zoom)
    cw,ch=int(W/zoom),int(H/zoom)
    u=.24+.32*drift
    x=int((W-cw)*u); y=int((H-ch)*(.65-.22*drift))
    return cv.resize(img[y:y+ch,x:x+cw],(W,H),interpolation=cv.INTER_LINEAR)


def mix(a,b,k):
    return cv.addWeighted(a,1-k,b,k,0)


def transition_a(t,s):
    if s< -2.1:
        return water(s,"rush")
    if s<0:
        return mix(water(s,"rush"),water(s,"quiet"),ramp(s,-2.1,0))
    return water(s,"quiet")


def filmstrip(im,t):
    # The water itself contracts to a strip, then unrolls into the next shot.
    # The cut stays as a notch in it when the preceding 12 seconds are exposed.
    amount=ramp(t,27,28.4)*(1-ramp(t,32.0,33.0))
    if amount<.001:return im
    top=np.clip((Y*H-amount*421)/max(1,7*amount),0,1)
    bottom=np.clip(((H-amount*(H-548))-Y*H)/max(1,6*amount),0,1)
    alpha=np.uint8(np.clip(top*bottom*255,0,255))
    a=cv.cvtColor(alpha,cv.COLOR_GRAY2BGR)
    im=cv.add(cv.multiply(im,a,scale=1/255),cv.multiply(MATTE,cv.bitwise_not(a),scale=1/255))
    return im


def echo(im, a):
    if a<.003:return
    # An editorial splice marker stays at the same physical screen position on both passes.
    x,y=91,475
    start=np.array(im[y,x],float)
    col=tuple(int(n) for n in (start+(np.array(GOLD)-start)*a))
    cv.line(im,(x,y),(x+38,y),col,1,cv.LINE_AA)
    cv.circle(im,(x+3,y),3,col,-1,cv.LINE_AA)
    ink(im,"原来的起点",x,y+15,21,a,rgb=PAPER,tracking=0)


def waveform(im, t):
    # Envelope is sampled from the actual 32 s passage. The same source mark stays fixed.
    a=present(t,27.1,32.97,.36)
    if not a:return
    x0,x1,y=95,1147,497
    k=ramp(t,28.25,31.15)
    ref=x0+(x1-x0)*12/32
    xstart=ref+(x0-ref)*k
    xs=np.arange(round(xstart),x1+1,4)
    ss=(xs-x0)/(x1-x0)*32-12
    local=np.interp(ss,times,energy)
    lo=np.column_stack((xs,y+3+np.round(local*21))).astype(np.int32)
    hi=np.column_stack((xs,y-3-np.round(local*21))).astype(np.int32)
    over=im.copy()
    cv.fillPoly(over,[np.vstack((hi,lo[::-1]))],(110,144,153),cv.LINE_AA)
    for choose,colour in ((xs<ref,SEA),(xs>=ref,GOLD)):
        if np.count_nonzero(choose)>1:cv.polylines(over,[hi[choose]],False,colour,2,cv.LINE_AA)
    cv.line(over,(x0,y),(x1,y),(129,151,151),1,cv.LINE_AA)
    cv.line(over,(round(ref),y-46),(round(ref),y+46),GOLD,2,cv.LINE_AA)
    cv.line(over,(round(xstart),y-35),(round(xstart),y+35),SEA,2,cv.LINE_AA)
    im[:]=mix(im,over,a*.83)
    ink(im,"刚才的开头",ref,y+52,21,a,rgb=GOLD,align="center")
    ink(im,"−12 秒",x0,y+51,22,a*k,rgb=SEA)
    ink(im,"原录音强弱",x1,y+54,18,a*.90,rgb=MUTED,align="right")


def intro(im,t):
    a=present(t,.38,6.74,.50)
    tag(im,"古琴《流水》",91,174,a)
    y=235+12*(1-ramp(t,.38,1.12))
    ink(im,"水起，还是水退？",85,y,76,a,face=SERIF,rgb=PAPER,tracking=.5)
    b=present(t,2.8,6.85,.45)
    ink(im,"同样二十秒，听两遍。",94,348+5*(1-b),31,b)
    cc=present(t,.1,3.52,.23)
    ink(im,"1977 · 旅行者金唱片普通话问候",640,600,19,cc,rgb=MUTED,align="center")
    caption(im,"“各位都好吧？”",t,.11,1.50)
    caption(im,"“我们都很想念你们。”",t,1.51,3.65)


def recap(im,t):
    a=present(t,65.05,69.8,.32)
    tag(im,"往前听",90,415,a)
    ink(im,"琴声一拨紧接一拨。",87,460,48,a,face=SERIF)
    a=present(t,69.92,74.15,.28)
    tag(im,"再往后听",90,415,a,SEA)
    ink(im,"两个音之间，空了出来。",87,460,46,a,face=SERIF)
    a=present(t,73.95,77.0,.3)
    ink(im,"这一次，我听成了余波。",91,437,43,a,face=SERIF,rgb=PAPER)
    for start,end,source0,shade in [(65.27,69.57,-10.80,GOLD),(69.95,74.75,6.80,SEA)]:
        opa=present(t,start,end,.15)
        if opa<.002:continue
        x0,x1,y=92,553,554
        over=im.copy()
        xx=np.arange(x0,x1+1,3)
        ss=source0+(xx-x0)/(x1-x0)*(end-start)
        values=np.interp(ss,times,energy)
        cut=x0+(x1-x0)*max(0,min(1,(t-start)/(end-start)))
        for xpos,v in zip(xx,values):
            ht=int(2+v**2*27)
            color=shade if xpos<cut else (89,99,92)
            cv.line(over,(int(xpos),y-ht),(int(xpos),y+ht),color,1,cv.LINE_AA)
        cv.line(over,(round(cut),y-28),(round(cut),y+28),PAPER,1,cv.LINE_AA)
        im[:]=mix(im,over,.92*opa)


def frame(t):
    if t<7:
        im=water(-2.9+t*.30,"rush",.20)
        if t>6.05:im=mix(im,water(t-7,"quiet"),ramp(t,6.05,7))
        im=veil(im,.57,.53)
        intro(im,t)
    elif t<27:
        s=t-7
        im=veil(water(s,"quiet"),.20,.23)
        a=present(t,7.40,10.65,.4)
        tag(im,"先听这二十秒",91,85,a)
        echo(im,present(t,7.10,9.72,.38)*.92)
        annotation(im,"下一声，隔了多久才来？",t,17.2,21.30)
        annotation(im,"单听，我会把它当作水流的开头。",t,23.10,26.90)
    elif t<33:
        a=ramp(t,27.05,32.75)
        s=(20-32*a)
        if t>=31.8:
            img=mix(water(s,"quiet"),water(s,"rush"),ramp(t,31.8,32.98))
        else:img=water(s,"quiet")
        im=filmstrip(veil(img,.45,.53),t)
        h=present(t,27.05,32.97,.48)
        ink(im,"把开头往前挪十二秒。",90,246,53,h,face=SERIF)
        b=present(t,28.88,32.95,.37)
        ink(im,"接下来的声音，会一直经过刚才的起点。",93,331,27,b)
        waveform(im,t)
    elif t<65:
        s=t-45
        im=veil(transition_a(t,s),.20,.23)
        a=present(t,33.30,36.65,.4)
        tag(im,"先前的十二秒",91,85,a)
        echo(im,present(t,45.1,47.72,.38)*.92)
        annotation(im,"从这里起，就是刚才那二十秒。",t,45.48,49.62)
    elif t<75:
        if t<69.82:
            s=-10.8+t-65.27
            if t<65.5:
                im=mix(water(20+t-65,"quiet"),water(s,"rush"),ramp(t,65,65.5))
            else: im=water(s,"rush")
        elif t<70.1:
            im=mix(water(-6.25+t-69.82,"rush"), water(6.8+t-69.95,"quiet"),ramp(t,69.82,70.1))
        else:im=water(6.8+t-69.95,"quiet")
        im=veil(im,.48,.52)
        recap(im,t)
    else:
        im=water(11.85+(t-75)*.38,"quiet",.14)
        im=veil(im,.49,.52)
        recap(im,t)
        a=present(t,75.9,79.99,.42)
        ink(im,"寄往太空的二十秒，你从哪里开始？",89,249,49,a,face=SERIF)
        cc=present(t,76.48,79.29,.22)
        ink(im,"1977 · 旅行者金唱片普通话问候",640,600,19,cc,rgb=MUTED,align="center")
        caption(im,"“有空请到这儿来玩。”",t,76.57,79.31)
        if t>79.6:im=cv.convertScaleAbs(im,alpha=1-ramp(t,79.6,80))
    return im


def render(output):
    p=subprocess.Popen([FFMPEG,"-hide_banner","-v","error","-y","-f","rawvideo","-pix_fmt","bgr24",
        "-video_size",f"{W}x{H}","-framerate",str(FPS),"-i","-","-an","-c:v","libx264","-crf","18.7",
        "-preset","veryfast","-threads","5","-pix_fmt","yuv420p","-movflags","+faststart",str(output)],
        stdin=subprocess.PIPE,bufsize=0)
    try:
        for n in range(80*FPS):
            if n%(5*FPS)==0:print(f"Video {n//FPS}/80",flush=True)
            p.stdin.write(np.ascontiguousarray(frame(n/FPS)).tobytes())
    finally:
        p.stdin.close()
        if p.wait():raise RuntimeError("ffmpeg encode failed")
