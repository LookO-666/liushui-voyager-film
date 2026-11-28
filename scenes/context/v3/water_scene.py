"""Photographic water cinemagraph. Renders a continuous clean plate without any typography.

The flow map is a graphic interpretation; energy controls the strength of the moving
surface. The rocks and banks stay fixed. No part of this draws a qin string or
purports to identify which technique was played.
"""
from functools import lru_cache
from pathlib import Path
import math
import os

import cv2 as cv
import numpy as np


HERE = Path(__file__).resolve().parent
WIDTH, HEIGHT = 1280, 720
SMALL_W, SMALL_H = 640, 360
cv.setNumThreads(2)
F32 = np.float32
SY, SX = np.mgrid[:SMALL_H, :SMALL_W].astype(F32)
Y, X = np.mgrid[:HEIGHT, :WIDTH].astype(F32)
U, V = SX / SMALL_W, SY / SMALL_H
RNG = np.random.default_rng(5128)


def noise(width, height, sx, sy, rng=RNG):
    little = rng.standard_normal((sy, sx)).astype(F32)
    return cv.resize(little, (width, height), interpolation=cv.INTER_CUBIC)


def trim01(a):
    return np.clip(a, 0., 1.)


def normalize(x, y):
    n = np.maximum(1e-4, np.sqrt(x*x + y*y))
    return x/n, y/n


def oriented_flow(thumb,source):
    """Use a gently curved bulk flow; align near local veins of white water."""
    lum = cv.cvtColor(thumb, cv.COLOR_BGR2GRAY).astype(F32)/255
    edge = cv.GaussianBlur(lum, (0,0), 2.8)
    a=cv.Sobel(edge,cv.CV_32F,1,0); b=cv.Sobel(edge,cv.CV_32F,0,1)
    aa=cv.GaussianBlur(a*a,(0,0),8.0)
    bb=cv.GaussianBlur(b*b,(0,0),8.0)
    ab=cv.GaussianBlur(a*b,(0,0),8.0)
    angle=0.5*np.arctan2(2*ab,aa-bb)+np.pi/2
    tx=np.cos(angle); ty=np.sin(angle)
    vx=.36+.22*np.sin(4.8*V+4*U)
    vy=.75+.15*np.cos(3.1*U)
    if source.startswith("pool."):
        # Photograph contains shallow concentric wavefronts seen at a grazing angle.
        # Surface highlights propagate outwards, with a gentle downstream drift.
        px=(U-.710)*1.7
        py=(V-.557)*1.12
        rx,ry=normalize(px,py)
        return rx*.87+.14,ry*.46+.10
    if source=="backup_photo.jpg":
        vx=-.07-.64*V
        vy=1.-.36*V
    elif source.startswith("plate."):
        # The upper channel slopes towards lower left; its eddy alongside the
        # veined boulder peels away more horizontally.
        vx=-.56-.40*V+.13*np.cos(5*U+.7)
        vy=.82-.42*U+.14*np.sin(4*V)
    bx,by=normalize(vx,vy)
    sign=np.where((tx*bx+ty*by)<0,-1.,1.).astype(F32)
    tx*=sign; ty*=sign
    aniso=trim01(np.sqrt((aa-bb)**2+4*ab**2)/(aa+bb+.003))
    w=.44*aniso
    ax,ay=normalize(bx*(1-w)+tx*w,by*(1-w)+ty*w)
    return ax.astype(F32),ay.astype(F32)


def cover(image):
    h,w=image.shape[:2]
    scale=max(WIDTH/w,HEIGHT/h)
    nw,nh=round(w*scale),round(h*scale)
    large=cv.resize(image,(nw,nh),interpolation=cv.INTER_AREA if scale<1 else cv.INTER_CUBIC)
    top=(nh-HEIGHT)//2; left=(nw-WIDTH)//2
    return np.ascontiguousarray(large[top:top+HEIGHT,left:left+WIDTH])


def fixed_mask(pool=False):
    p=HERE/("pool_water_mask.png" if pool else "plate_water_mask.png")
    if p.exists():
        x=cv.imread(str(p),cv.IMREAD_GRAYSCALE)
        if x is not None:
            return cv.resize(x,(SMALL_W,SMALL_H),interpolation=cv.INTER_AREA).astype(F32)/255
    return None





@lru_cache(maxsize=2)
def _environment(pool):
    src = 'pool.png' if pool else 'plate.png'
    plate_path = HERE / (Path(src).stem + ".webp")
    image = cv.imdecode(np.fromfile(plate_path, dtype=np.uint8), cv.IMREAD_COLOR)
    if image is None or image.shape[:2] != (HEIGHT, WIDTH):
        raise ValueError(f"Missing or invalid water plate: {plate_path}")
    mask=fixed_mask(pool and src.startswith("pool."))
    if mask is None:
        thumb=cv.resize(image,(SMALL_W,SMALL_H),interpolation=cv.INTER_AREA)
        bb,gg,rr=cv.split(thumb.astype(F32))
        wh=(np.minimum(np.minimum(bb,gg),rr))
        green=(gg-rr)*.9
        static_guess=trim01((rr-gg+6)/26)*trim01((129-wh)/92)
        mask=np.clip(.90-.73*cv.GaussianBlur(static_guess,(0,0),4)+green/140+wh/550,.10,1)
    thumb=cv.resize(image,(SMALL_W,SMALL_H),interpolation=cv.INTER_AREA)
    mask=cv.GaussianBlur(mask.astype(F32),(0,0),1.4)
    ax,ay=oriented_flow(thumb,src)
    lum=cv.cvtColor(thumb,cv.COLOR_BGR2GRAY).astype(F32)/255
    local=cv.GaussianBlur(lum,(0,0),6.0)
    texture=cv.GaussianBlur(np.abs(lum-local),(0,0),2.5)
    speed=13.+32*trim01(lum*.85+texture*2.5)
    if src.startswith("plate."):
        speed=23.+67*trim01(lum*.88+texture*2.8)
    elif src.startswith("pool."):
        speed=10.+18*trim01(lum*.9+texture*1.9)
    fade=mask*mask*(3-2*mask)
    phase=noise(SMALL_W,SMALL_H,9,6,np.random.default_rng(34))*.13
    phase+=.43*U-.28*V
    field=noise(SMALL_W,SMALL_H,21,13,np.random.default_rng(23))
    return image,fade,ax*speed*fade,ay*speed*fade,phase,field,src


def environment(mode="rush"):
    return _environment(mode in ("quiet","tail"))


def plate_name(mode="rush"):
    return environment(mode)[-1]


@lru_cache(maxsize=1)
def framing():
    """A closer upstream view for the fast phrase, a lower and wider view for its tail."""
    override=HERE/"plate_framing.json"
    if override.exists():
        import json
        config=json.loads(override.read_text(encoding="utf-8"))
        return tuple(config["rush"]),tuple(config["quiet"])
    if plate_name()=="backup_photo.jpg":
        return (.595,.22,1.59),(.29,.73,1.47)
    return (.53,.34,1.47),(.48,.60,1.12)


def frame_camera(image,t,mode):
    rush,quiet=framing()
    cx,cy,zoom=rush if mode=="rush" else quiet
    # Subtle source-locked creep is repeated intact when the phrase returns.
    cx+=.007*math.sin(t*.25)
    cy+=.008*math.sin(.9+t*.18)
    zoom+=.012*math.cos(t*.22)
    ww=int(WIDTH/zoom); hh=int(HEIGHT/zoom)
    left=int(np.clip(cx*WIDTH-ww/2,0,WIDTH-ww)); top=int(np.clip(cy*HEIGHT-hh/2,0,HEIGHT-hh))
    return cv.resize(image[top:top+hh,left:left+ww],(WIDTH,HEIGHT),interpolation=cv.INTER_LINEAR)


def render_water(t, energy=.4, mode="quiet"):
    """Render an unlabelled, camera-stable 1280x720 BGR water shot.

    t is source time in seconds (or another deterministic continuous film clock).
    If t and energy repeat with the same mode the same image is returned.
    """
    plate,mask,vx,vy,phase,field,src=environment(mode)
    energy=float(np.clip(energy,0,1)); t=float(t)
    # Short distributed transport cycles crossfade at opposite phases. Both passes
    # carry photographic detail downstream while the middle layer stays in focus.
    power={"quiet":.67,"rush":1.37,"tail":.74,"river":.84}.get(mode,.84)
    travel=power*(.73+.57*energy)
    cycle=1.26
    ph=np.mod(t/cycle+phase,1.).astype(F32)
    ph2=np.mod(ph+.5,1.).astype(F32)
    xx=.46*SX+.13*SY
    yy=.10*SX+.54*SY
    offset_x=(1.18*np.sin(xx*.13+field+t*3.0)+.48*np.sin(yy*.31-t*4.3))*(.72+.8*energy)*mask
    offset_y=(1.27*np.sin(yy*.13+field*.55-t*3.1)+.47*np.sin(xx*.27+t*5.3))*(.85+.65*energy)*mask
    if src.startswith("pool."):
        px=(U-.710)*640;py=(V-.557)*717
        dist=np.sqrt(px*px+py*py)
        press=(1.25+.80*energy)*mask*np.sin(dist*.12-t*2.75)
        offset_x=offset_x*.48+press*px/(1+dist)
        offset_y=offset_y*.48+press*py/(1+dist)*.57
    def remap(p):
        slip=(p-.50)*cycle*travel
        dx=-vx*slip+offset_x
        dy=-vy*slip+offset_y
        fx=X+cv.resize(dx,(WIDTH,HEIGHT),interpolation=cv.INTER_LINEAR)
        fy=Y+cv.resize(dy,(WIDTH,HEIGHT),interpolation=cv.INTER_LINEAR)
        return cv.remap(plate,fx,fy,cv.INTER_LINEAR,borderMode=cv.BORDER_REFLECT101)
    a=remap(ph); b=remap(ph2)
    # Smooth interpolation avoids any flashing at phase boundaries.
    k=np.sin(np.pi*ph)**2
    k=cv.resize(k,(WIDTH,HEIGHT),interpolation=cv.INTER_LINEAR)
    return frame_camera(cv.blendLinear(a,b,k,1-k),t,mode)
