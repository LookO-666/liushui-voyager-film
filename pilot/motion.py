"""The groove: camera animation and graphic match cuts for a 70-second listening film."""
import math
import subprocess
from functools import lru_cache

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFont


W, H, FPS = 1280, 720, 24
cv.setNumThreads(2)
rng = np.random.default_rng(9489)

def ease(a):
    x = np.clip(a,0,1)
    return float(x*x*(3-2*x))

def transition(t, a, b):
    return ease((t-a)/(b-a))

def blend(a,b,w):
    return cv.addWeighted(a,1-w,b,w,0)

def rgb(r,g,b): return (int(b),int(g),int(r))
def color(color1, color2, value):
    return tuple(int(a*(1-value)+b*value) for a,b in zip(color1,color2))

# Background film stock. Optics, haze, and texture all share one palette.
gy,gx=np.mgrid[0:H,0:W].astype(np.float32)
u,v = gx/W, gy/H
haze = np.exp(-((u-.71)**2/.17+(v-.37)**2/.11))
falloff = np.maximum(0,1-1.15*((u-.52)**2+(v-.55)**2))
grain = rng.normal(0,.75,(H,W))
BACK = np.uint8(np.clip(np.stack([8+26*haze+4*falloff+grain,
                                  6+18*haze+2*falloff+grain,
                                  3+8*haze+falloff+grain],axis=2),0,255))
sx,sy,sd,sphase,ssize = rng.random((5,140))

@lru_cache(maxsize=200)
def glyph(word,size,face):
    ff=ImageFont.truetype(str(FONTS[face]),size)
    x0,y0,x1,y1=ff.getbbox(word)
    im=Image.new("L",(max(1,x1-x0+6),max(1,y1-y0+6)),0)
    ImageDraw.Draw(im).text((3-x0,3-y0),word,fill=255,font=ff)
    return np.asarray(im)

def title(im,word,x,y,size,alpha=1.0,face="title",ink=(221,230,236)):
    if alpha<=.003: return
    mask=glyph(word,size,face)
    h,w=mask.shape
    x,y=round(x),round(y)
    X,Y=max(0,x),max(0,y)
    x1,y1=min(W,x+w),min(H,y+h)
    if X>=x1 or Y>=y1:return
    a=mask[Y-y:y1-y,X-x:x1-x].astype(np.float32)[:,:,None]*(alpha/255.)
    dst=im[Y:y1,X:x1]
    dst[:]=np.uint8(dst*(1-a)+np.array(ink)*a)

def dust(im,t,amp=1.0):
    for j in range(100):
        xx=int((sx[j]*W - t*(3+sd[j]*4.5)+19*math.sin(t*.038+5*sphase[j]))%(W+32))-16
        yy=int((sy[j]*H+5*math.sin(t*.14+9*sd[j]))%H)
        light=amp*(.16+.58*(.5+.5*math.sin(t*.42+15*sphase[j])))*(.24+.76*sd[j])
        if light<.11: continue
        col=rgb(24+110*light,31+96*light,35+77*light)
        cv.circle(im,(xx,yy),1 if ssize[j]>.30 else 0,col,-1,cv.LINE_AA)

# Pre-lit brushed metal. The light field is in the plane of the object; aspect
# and rotation are applied later, when the camera flies into the engraving.
K=1256
my,mx=np.mgrid[:K,:K].astype(np.float32)
mx=(mx-K/2)/(K/2-12); my=(my-K/2)/(K/2-12)
rr=np.sqrt(mx*mx+my*my)
angle=np.arctan2(my,mx)
def disc_texture():
    grooves=(.5+.5*np.sin(rr*820.0 + .65*np.sin(3*angle+rr*48)))**3
    sheen=.5+.47*np.cos(angle*2-1.61)
    cool=(.5+.5*np.cos(angle*2+1.6))**3
    key=(.5+.5*np.cos(angle-2.1))**14
    tone=(.32+.47*sheen+.22*key)*(.60+.23*grooves+.07*np.sin(rr*65+.48))
    particle=rng.normal(0,1.4,(K,K))
    r=49+205*tone+28*key+particle
    g=30+155*tone+33*key+9*cool+particle
    b=15+79*tone+27*key+28*cool+particle
    center=rr<.19
    r[center]=104+50*sheen[center]; g[center]=83+59*sheen[center]; b[center]=44+55*sheen[center]
    halo=(rr>.977)&(rr<.989);r[halo]+=56;g[halo]+=56;b[halo]+=48
    notches=(np.cos(angle*139)>.986)&(rr>.94)&(rr<.956)
    r[notches]*=.6;g[notches]*=.6;b[notches]*=.6
    base=np.uint8(np.clip(np.stack([b,g,r],-1),0,255))
    alpha=np.uint8(np.clip(np.minimum((.996-rr)*285,(rr-.036)*285),0,1)*255)
    return np.dstack([base,alpha])
DISC=disc_texture()

def draw_disc(t):
    im=BACK.copy()
    dust(im,t,1.4)
    zoom=1+1.9*transition(t,1.75,4.75)
    cx=910+(zoom-1)*205-15*t
    cy=368+(zoom-1)*87
    rx=(480+12*t)*zoom
    ry=(201+20*t)*zoom
    turn=math.radians(-24+1.4*t)
    spin=math.radians(12 + 7*t)
    rot=np.array([[math.cos(turn),-math.sin(turn)],[math.sin(turn),math.cos(turn)]])
    sr=np.array([[math.cos(spin),-math.sin(spin)],[math.sin(spin),math.cos(spin)]])
    mat=rot@np.diag([rx/(K/2),ry/(K/2)])@sr
    m=np.column_stack([mat,np.array([cx,cy])-mat@np.array([K/2,K/2])])
    # The lower edge is a distinct strip; its slight offset reveals its depth.
    warp=cv.warpAffine(DISC,m,(W,H),flags=cv.INTER_LINEAR)
    mask=warp[:,:,3]
    shadow=np.roll(mask,6,axis=0)
    alpha=(shadow.astype(np.float32)/255)[:,:,None]
    im=np.uint8(im*(1-alpha)+np.array([37,97,137])*alpha)
    a=(mask.astype(np.float32)/255)[:,:,None]
    im=np.uint8(im*(1-a)+warp[:,:,:3]*a)
    return im

X=np.linspace(-170,W+170,265,dtype=np.float32)
XF=X/W
SOUND = {}
FONTS = {}


def density(s):
    curve=SOUND.get('energy',[])
    if not len(curve): return .2
    x=np.clip((s+12)*40,0,len(curve)-1)
    n=int(x)
    return float(curve[n])*(1-(x-n))+float(curve[min(n+1,len(curve)-1)])*(x-n)

def filament_y(s,j,x=XF):
    # Seven threads, with a broad perspective curve and torsional propagation.
    phase=.39+s*.115
    drift=.5+.5*math.sin(s*.156-1.0)
    cn=304 + 143*(x-.4) -132*np.sin(2.85*x+phase)-61*np.cos(5.1*x-.048*s+1.9)
    cn+=50*np.sin(.6+.075*s+1.85*x)
    spread=36+24*np.sin(3.1*x+s*.048+1.35)
    sep=j*spread*(.77+.23*math.sin(s*.1+.75))
    displacement=(11+7*drift)*np.sin((3.8+.12*j)*x+1.0*j+.33*s)*(1+.06*j)
    # The traveling shimmer stays graphic and never claims to be the recording's waveform.
    return (cn+sep+displacement).astype(np.float32)

def line_points(x,y):
    return np.int32(np.round(np.stack([x,y],axis=1))).reshape(-1,1,2)

def poly(im,x,y,col,th=1):
    cv.polylines(im,[line_points(x,y)],False,col,th,cv.LINE_AA)

def lacquer(im,s,y0,y1):
    # Lacquer surface and mother-of-pearl dots make the origin of the threads
    # visible whenever the moving light catches the soundboard.
    top=y0-39; bottom=y1+56
    bands=32
    for j in range(bands):
        a=j/bands;b=(j+1)/bands
        y_a=top*(1-a)+bottom*a;y_b=top*(1-b)+bottom*b
        pts=np.vstack((np.stack([X,y_a],-1),np.stack([X,y_b],-1)[::-1]))
        spec=math.exp(-((a-.25-.07*math.sin(s*.13))/.22)**2)
        c=rgb(14+12*spec,24+10*spec,30+7*spec)
        cv.fillPoly(im,[np.int32(pts)],c,cv.LINE_AA)
    for i in range(61):
        a=(i+.3)/61
        fine=top*(1-a)+bottom*a+(.8+.6*math.sin(i*.51))*np.sin(6*XF-.35*s+.63*i)
        base=26+3*math.sin(i*.14)
        poly(im,X,fine,rgb(base-8,base+2,base+7))
    for dy,col in [(5,rgb(31,49,58)),(2,rgb(105,103,83)),(0,rgb(45,61,66))]:
        poly(im,X,bottom+dy,col)
    poly(im,X,top,rgb(91,85,67),1)
    # A fly-by. Across a moving crop these points mark the board's scale.
    slots=np.array([-.86,-.66,-.47,-.30,-.12,.08,.27,.52,.72,.89,1.08,1.27,1.47,1.69,1.86])
    pitch=.50+.5*math.cos(s*.16)
    shift=(s+12)*.025
    for i,slot in enumerate(slots):
        p=slot-shift+.20
        if -.055<p<1.04:
            xx=int(p*W);yy=int(np.interp(xx,X,bottom)-22)
            long=max(5,int(9+5*math.sin(slot*5+.2)+5*pitch))
            tilt=int(np.rad2deg(math.atan2(np.interp(xx+4,X,bottom)-np.interp(xx-4,X,bottom),8)))
            cv.ellipse(im,(xx,yy),(long+2,5),tilt,0,360,rgb(18,25,26),-1,cv.LINE_AA)
            cv.ellipse(im,(xx,yy),(long,4),tilt,0,360,rgb(139,154,143),-1,cv.LINE_AA)
            cv.ellipse(im,(xx-1,yy-1),(max(3,long-4),2),tilt,0,360,rgb(197,192,151),-1,cv.LINE_AA)

def filaments(s):
    im=BACK.copy()
    dust(im,s+20)
    light=np.zeros((H//4,W//4,3),np.uint8)
    ys=[filament_y(s,j) for j in range(-3,4)]
    lacquer(im,s,ys[0],ys[-1])
    for k,yy in enumerate(ys):
        poly(light,X/4,yy/4,(14+7*k,26+6*k,40+5*k),2)
    glow=cv.GaussianBlur(light,(0,0),5)
    im=cv.add(im,cv.resize(glow,(W,H),interpolation=cv.INTER_LINEAR))
    amp=max(0,min(1,density(s)))
    pulses=SOUND.get('onsets',[])
    for k,(j,y) in enumerate(zip(range(-3,4),ys)):
        y=y.copy()
        for n,onset in enumerate(pulses):
            if isinstance(onset,dict): onset=onset.get('t',onset.get('time',0))
            age=s+12-float(onset)
            if 0<=age<1.35 and k==(n*3+2)%7:
                center=.29+age*.69
                env=np.exp(-((XF-center)/(.07+.10*age))**2)*np.exp(-1.8*age)
                y+= (4.8+9.0*amp)*env*np.sin(XF*77-age*30)
                ix=(XF>center-.05)&(XF<center+.052)
                if ix.sum()>1:poly(im,X[ix],y[ix]+3,color(rgb(42,79,81),rgb(161,155,109),amp),1)
        # The bundle has hairline grooves; center and lower strings catch separate sources.
        warm=np.clip(.90-.14*abs(j+.6),.3,1)
        lw=1.65 + (3-abs(j))*.55
        shadow=rgb(19,29,30)
        for off,c in [(-lw-1.8,rgb(22,34,39)),(lw+1.2,rgb(13,18,21)),(0,shadow)]:
            poly(im,X,y+off,c,2)
        poly(im,X,y,color(rgb(100,134,141),rgb(175,133,86),warm),max(1,round(lw)))
        poly(im,X,y-1.5,color(rgb(131,170,172),rgb(225,190,131),warm),1)
        poly(im,X,y+lw*.5,color(rgb(49,74,84),rgb(89,71,52),warm),1)
        # Restrict the brightest highlight to a moving part of each filament.
        pos=(.17+s*.017+.145*k+.055*math.sin(.37*s+k*1.9))%1.30-.08
        idx=np.flatnonzero((XF>pos-.085)&(XF<pos+.085))
        if len(idx)>1:
            poly(im,X[idx],y[idx]-1.25,rgb(235,213,159) if k<5 else rgb(165,211,210),1)
        # Small spiral windings give the macro cinematic surface physical scale.
        first=(s*11+j*9)%19
        xid=np.arange(-22+first,W+17,19)
        yy=np.interp(xid,X,y)
        for xx,yp in zip(xid,yy):
            if 0<yp<H and 0<xx<W and k in (2,3,4):
                cv.line(im,(int(xx-1),int(yp+lw*.6)),(int(xx+1),int(yp-lw*.60)),rgb(116,103,80),1,cv.LINE_AA)
    # At original cut, a narrow gleam crosses the middle string; on replay the same
    # point appears at the same depth, inviting recognition without textual direction.
    for idx,beat in enumerate([0]):
        age=s-beat
        if -.7<age<3.0:
            p=.49+age*.165
            yy=filament_y(s,0,np.array([p],np.float32))[0]
            strength=ease((age+.7)/.65)*(1-transition(age,1.05,3))
            xx=int(p*W); yy=int(yy)
            col=color(rgb(56,76,79),rgb(246,217,160),strength)
            cv.line(im,(xx-9,yy+1),(xx+9,yy-1),col,1,cv.LINE_AA)
            cv.circle(im,(xx,yy),1,col,-1,cv.LINE_AA)
    cam=.5+.5*math.cos(s*.255-1.62)
    zoom=1.0+.62*cam**2
    cx=720+190*math.sin(.101*s+.23)
    cy=304+43*math.cos(.146*s)
    camera=np.array([[zoom,0,cx*(1-zoom)],[0,zoom,cy*(1-zoom)]],np.float32)
    return cv.warpAffine(im,camera,(W,H),flags=cv.INTER_LINEAR)

def intro(t):
    w=transition(t,2.7,5)
    a=draw_disc(t) if w<1 else None
    if w>0:a=blend(a,filaments(t-5),w)
    fade=1-transition(t,2.8,4.25)
    for k,c in enumerate("如果只能寄出"):
        op=transition(t,.08+.055*k,.60+.055*k)*fade
        title(a,c,78+k*43,182+(1-op)*12,35,op,ink=rgb(223,218,202))
    for k,c in enumerate("二十秒"):
        op=transition(t,.22+.09*k,.86+.09*k)*fade
        title(a,c,73+k*101,239+(1-op)*22,102,op,ink=rgb(244,231,196))
    return a

def ribbon_geometry(s,t):
    q=transition(t,0,3.7)
    mid=filament_y(20+min(t,2),0,s)
    # Pull from the original central filament into a gently bowed cutting table.
    curve=355+49*np.sin(s*3+.7)+46*(s-.5)
    return mid*(1-q)+curve*q

def end_scene(t):
    strength=transition(t,0,1.5)
    win=transition(t,.25,4.3)
    im=filaments(20+t*.5) if strength<.99999 else BACK.copy()
    if strength>.0001 and strength<.99999:im=blend(im,BACK,strength)
    dust(im,t+22)
    for z,(start,end,off,base,edge) in enumerate([(0,.625,1,rgb(48,92,94),rgb(119,197,189)),(.375,1,-1,rgb(112,78,48),rgb(240,202,134))]):
        s=np.linspace(start,end,170)
        x=160+s*950
        yf=ribbon_geometry(s,t)
        yy=yf+(off*94.)*win+ (off*15.)*np.sin(s*3.8+t*.18)*win
        width=(4+24*win)*(1+.13*np.sin(s*5.4+t*.22))
        points=np.vstack((np.stack([x,yy-width],-1),np.stack([x,yy+width],-1)[::-1]))
        overlay=im.copy()
        cv.fillPoly(overlay,[np.int32(points)],base,cv.LINE_AA)
        im=blend(im,overlay,.85*strength)
        for h in np.linspace(-1,1,13):
            c=color(base,edge, .90 if abs(h)>.98 else .20+.25*(.5+.5*math.sin(h*13)))
            poly(im,x,yy+width*h,c)
        # Their vertical cut faces and shared stretch mark the exchanged musical material.
        for ix in [0,-1]:
            cv.line(im,(int(x[ix]),int(yy[ix]-width[ix])),(int(x[ix]),int(yy[ix]+width[ix])),edge,2,cv.LINE_AA)
        strt,stop=(.375,.625)
        i=(s>=strt)&(s<=stop)
        for h in [-.88,.88]:poly(im,x[i],(yy+width*h)[i],color(base,rgb(247,231,187),.83))
        if win>.65:
            tag='提前十二秒' if z==0 else '原来的剪点'
            ti=127 if z==0 else 95
            title(im,tag,int(x[ti]-45),int(yy[ti]+(32 if z==0 else -64)),24,transition(win,.65,1),
                  face='label',ink=edge)
    op=transition(t,3.4,4.8)
    title(im,'哪二十秒',85,109,46,op,ink=rgb(238,222,189))
    title(im,'？',274,110,47,op,ink=rgb(238,222,189))
    return im

def getframe(t):
    if t<5: return intro(t)
    if t<25: return filaments(t-5)
    if t<29:
        w=transition(t,25,29)
        im=filaments(20-32*w)
        label=transition(t,25.25,25.75)*(1-transition(t,28.45,28.94))
        title(im,'往前十二秒',80,106,47,label,ink=rgb(221,206,167))
        return im
    if t<61:return filaments(t-41)
    return end_scene(t-61)

def render(path, ffmpeg, features, fonts):
    """Draw both passes from the same source-relative time and audio features."""
    global SOUND, FONTS
    attacks = []
    for onset in features["onsets"]:
        if not attacks or onset - attacks[-1] > .30:
            attacks.append(onset)
    SOUND = {**features, "onsets": attacks}
    FONTS = fonts
    glyph.cache_clear()
    command = [ffmpeg, "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24",
               "-video_size", f"{W}x{H}", "-framerate", str(FPS), "-i", "-", "-an",
               "-c:v", "libx264", "-preset", "veryfast", "-threads", "4", "-crf", "18",
               "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(path)]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as proc:
        try:
            for i in range(70 * FPS):
                if i % (10 * FPS) == 0:
                    print(f"Picture: {i // FPS}s / 70s", flush=True)
                frame = np.ascontiguousarray(getframe(i / FPS))
                proc.stdin.write(frame.tobytes())
        except BaseException:
            proc.kill()
            raise
        finally:
            proc.stdin.close()
        if proc.wait() != 0:
            raise RuntimeError("The FFmpeg picture encoder failed.")
