"""Render only [10:54, 11:10) of the PR 16 review. Both outputs are picture only."""
import argparse
import hashlib
import math
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H, FPS = 1280, 720, 30
START, END = 654, 670
SEED = 660.5
MACRO = np.array([1135., 116., 655., 315., -.26])
ATLAS, HALF = 1152, 552.
CW, CH, PW, PH = 1920, 656, 928, 522


def ease(a, b, v):
    if np.isscalar(v):
        u = min(1., max(0., (v - a) / (b - a)))
    else:
        u = np.clip((v - a) / (b - a), 0., 1.)
    return u * u * (3 - 2 * u)


def pixel_frame(cap, t):
    cap.set(cv2.CAP_PROP_POS_FRAMES, round(t * FPS))
    ok, image = cap.read()
    if not ok or image.shape[:2] != (H, W):
        raise ValueError(f'Missing review frame at {t:.3f}s')
    return image


def river(t):
    local = t - 654.
    u = ease(4.22, 7.04, local)
    reach = 1 - math.exp(-(local - 2.18) * .64)
    p = np.array([731., 677., 66 + 920*reach, 8 + 86*reach, -.045])
    p += u * (np.array([1490., 395., 934., 350., -.29]) - p)
    p[:4] *= 2/3
    return p


def disc(t):
    arrival = ease(664., 670.5, t)
    r = (845 - 398 * arrival) * 2/3
    return np.array([(1840 - 385*arrival)*2/3, (502 - 52*arrival)*2/3,
                     r, r * (.59 + .23*arrival), -.32 + math.sin(.035*t)*.022])


def camera(t):
    water = river(t)
    p = water + (MACRO - water) * ease(SEED, 663.8, t)
    drift = (t - 664.) * ease(663., 663.9, t) * (1 - ease(665.05, 666.15, t))
    p[:4] += np.array([-.8, .35, -.6, .22]) * drift
    p += (disc(t) - p) * ease(665.05, 669.6, t)
    return p


def space(e):
    cx, cy, rx, ry, a = e
    co, si = math.cos(a), math.sin(a)
    return np.array([[rx*co, -ry*si, cx], [rx*si, ry*co, cy], [0., 0., 1.]])


def sample_atlas(src, e, u, v):
    p = space(e)
    sx = (u*p[0,0] + v*p[0,1] + p[0,2]).astype(np.float32)
    sy = (u*p[1,0] + v*p[1,1] + p[1,2]).astype(np.float32)
    return cv2.remap(src, sx, sy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)


def reveal5(t, start, end):
    u = min(1., max(0., (t-start)/(end-start)))
    return u**3 * (10 + u*(6*u-15))


def recorded_disc(t):
    a = reveal5(t, 664, 670.5)
    r = (845 - 398*a)*2/3
    return space([(1840-385*a)*2/3, (502-52*a)*2/3, r,
                  r*(.59+.23*a), -.32+.022*math.sin(.035*t)])


class CleanDisc:
    def __init__(self, cap):
        # The overlay ends at 11:11; the disc face stays under the same light.
        self.ref = pixel_frame(cap, 671.5)
        self.ref_inv = np.linalg.inv(recorded_disc(671.5))
        f = np.linspace(0, 1, 141)
        z = np.pi*(.92+1.15*f)
        self.flat = np.column_stack([150+1604*f, np.full_like(f,618)])
        self.arc = np.column_stack([1457+451*np.cos(z), 450+336*np.sin(z)-40*np.cos(z)])

    def stroke(self,t):
        q = reveal5(t,664,670)
        return ((self.flat*(1-q)+self.arc*q)*2/3).astype(np.float32)

    def remove(self, image, t):
        if not 668.75 <= t < 671:
            return image
        path = np.rint(16*self.stroke(t)).astype(np.int32)
        core = np.zeros((H,W),np.uint8)
        cv2.polylines(core,[path],False,255,9,cv2.LINE_8,4)
        feather = cv2.GaussianBlur(core,(7,7),.85).astype(np.float32)/255
        support = 1-cv2.dilate(core,np.ones((5,5),np.uint8)).astype(np.float32)/255
        donor = cv2.warpAffine(self.ref,(recorded_disc(t)@self.ref_inv)[:2],(W,H),flags=cv2.INTER_CUBIC,
                               borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
        # Read shade from both sides of the stroke; the donor supplies the continuous physical rim and grooves.
        residual = (image.astype(np.float32)-donor)*support[...,None]
        weights = cv2.GaussianBlur(support,(33,33),6.5)
        donor += cv2.GaussianBlur(residual,(33,33),6.5) / np.maximum(.001,weights[...,None])
        return np.clip(np.rint(image*(1-feather[...,None])+donor*feather[...,None]),0,255).astype(np.uint8)


class Shot:
    def __init__(self, cap, style, clean_disc=False):
        cv2.setNumThreads(4)
        self.seed = pixel_frame(cap, SEED)
        self.seed[593:, :788] = self.seed[593:, -1:]
        self.seed_inverse = np.linalg.inv(space(river(SEED)))
        self.cleaner = CleanDisc(cap) if clean_disc else None
        self.endcard = pixel_frame(cap, END - 1/FPS)
        record = pixel_frame(cap, 670.5)
        if self.cleaner:
            self.endcard = self.cleaner.remove(self.endcard, END - 1/FPS)
            record = self.cleaner.remove(record, 670.5)
        self.coords = np.array([[1/HALF, 0, -ATLAS/(2*HALF)],
                                [0, 1/HALF, -ATLAS/(2*HALF)], [0, 0, 1.]])
        uv = (np.arange(ATLAS, dtype=np.float32)-ATLAS/2) / HALF
        u, v = np.meshgrid(uv, uv)
        self.rows = uv
        r = cv2.magnitude(u, v)
        true_metal = sample_atlas(record, disc(670.5), u, v)
        m = space(MACRO)
        xm = m[0,0]*u + m[0,1]*v + m[0,2]
        alpha = (ease(.57,.91,r) * (1-ease(.992,1.005,r)) * ease(-.05,.46,v)
                 * ease(752,932,xm) * .89).astype(np.float32)
        glint = (.54*np.exp(-((r-.982)/.0031)**2) + .29*np.exp(-((r-.949)/.0022)**2)
                 + .13*np.exp(-((r-.923)/.002)**2))
        glint *= ease(.18,.78,v) * np.exp(-((xm-1010)/330)**2) * ease(680,850,xm)
        glint = glint.astype(np.float32)
        bronze = true_metal * (alpha * (1-glint))[...,None] + np.array([151,208,240],np.float32) * glint[...,None]
        self.rim = np.ascontiguousarray(np.dstack([bronze, alpha*(1-glint) + glint]), dtype=np.float32)
        edge = (1-ease(.997,1.003,r)).astype(np.float32)
        self.full = np.ascontiguousarray(np.dstack([true_metal * edge[...,None],edge]),dtype=np.float32)
        self.diff = self.full - self.rim
        yy, xx = np.mgrid[:H,:W].astype(np.float32)
        light = np.exp(-((xx-640)/880)**2-((yy-280)/650)**2)
        self.bg = np.dstack([22+11*light,14+14*light,3+6*light]).astype(np.float32)
        self.endcard_mask = ((1-ease(601,675,xx[:404,:675])) * (1-ease(369,404,yy[:404,:675])))[...,None].astype(np.float32)
        plate = self.plate(MACRO, 0.)
        self.notes = style.astype(np.int16) - plate.astype(np.int16)
        self.style = style
        self.raw_subtitle_error = 0

    def plate(self, ellipse, expose):
        if expose == 0:
            tex = self.rim
        elif expose == 1:
            tex = self.full
        else:
            edge = 1.32 - 2.64*expose
            wipe = ease(edge-.28,edge+.28,self.rows).astype(np.float32)[:,None,None]
            tex = self.rim + self.diff * wipe
        view = cv2.warpAffine(tex, (space(ellipse)@self.coords)[:2], (W,H), flags=cv2.INTER_LINEAR)
        return np.clip(np.rint(self.bg*(1-view[:,:,3:]) + view[:,:,:3]),0,255).astype(np.uint8)

    def picture(self, i, original):
        t = START + i/FPS
        if self.cleaner and t >= 668.77:
            original = self.cleaner.remove(original,t)
        if t <= SEED or t >= 669.8:
            return original
        e = camera(t)
        plate = self.plate(e,ease(665.05,669.24,t))
        change = ease(SEED,663.12,t)
        if change < 1:
            seed = cv2.warpAffine(self.seed,(space(e) @ self.seed_inverse)[:2],(W,H),flags=cv2.INTER_CUBIC,
                                  borderMode=cv2.BORDER_REPLICATE)
            plate = cv2.addWeighted(seed,1-change,plate,change,0)
        titles = ease(661.60,662.58,t) * (1-ease(665.05,666.45,t))
        if titles:
            plate = np.clip(plate.astype(np.int16)+np.rint(self.notes*titles).astype(np.int16),0,255).astype(np.uint8)
        catalogue = ease(666.65,669.25,t)
        if catalogue:
            a = catalogue * self.endcard_mask
            box = plate[:404,:675]
            box[:] = np.rint(box * (1-a) + self.endcard[:404,:675] * a).astype(np.uint8)
        settle = ease(668.77,669.8,t)
        if settle:
            plate = cv2.addWeighted(plate,1-settle,original,settle,0)
        if t < 662.34 or 665.0 <= t < 667.68:
            xr = 792 if t < 662.34 else 522
            box = np.s_[593:700,54:xr]
            src = original[box]; dst = plate[box]
            bright = (np.max(src,axis=2)>47).astype(np.uint8)*255
            mask = cv2.dilate(bright, np.ones((5,5), np.uint8))
            a = (cv2.GaussianBlur(mask,(7,7),1.15).astype(np.float32)/255)[...,None]
            a[bright==255]=1
            dst[:] = np.rint(dst*(1-a)+src*a).astype(np.uint8)
            if np.any(bright):
                self.raw_subtitle_error = max(self.raw_subtitle_error, int(np.abs(dst[bright>0].astype(int)-src[bright>0]).max()))
        if i == (664-START)*FPS and not np.array_equal(self.style,plate):
            raise ValueError('The 11:04 frame differs from the approved composition')
        return plate


def font(name, px):
    return ImageFont.truetype(str(Path('C:/Windows/Fonts') / name),px)


class Compare:
    def __init__(self):
        base = Image.new('RGB',(CW,CH),'#0a171b'); d = ImageDraw.Draw(base)
        sans,bold,mono = font('msyh.ttc',23),font('msyhbd.ttc',28),font('consola.ttf',23)
        for x,tag,title,accent in [(24,'A','原版','#a7c6bd'),(968,'B','试剪版','#e3bd7c')]:
            d.rectangle((x,22,x+33,54),outline=accent,width=1)
            d.text((x+17,38),tag,anchor='mm',fill=accent,font=font('consolab.ttf',23))
            d.text((x+48,36),title,fill='#f1ede0',anchor='lm',font=bold)
            d.line((x,68,x+PW-1,68),fill=accent,width=1)
        d.text((1896,37),'金唱片上的两种水  /  片尾',anchor='rm',fill='#b4c4bf',font=sans)
        d.text((24,625),'全片时码',anchor='lm',fill='#9fb0ab',font=font('msyh.ttc',20))
        d.text((1896,625),'同一条原声   ·   原速同步',anchor='rm',fill='#c4c8bb',font=sans)
        self.base=cv2.cvtColor(np.asarray(base),cv2.COLOR_RGB2BGR)
        self.mono=mono

    def frame(self,i,a,b):
        img=self.base.copy()
        for x,view in [(24,a),(968,b)]:
            img[74:74+PH,x:x+PW]=cv2.resize(view,(PW,PH),interpolation=cv2.INTER_AREA)
        total=START*FPS+i; stamp=f'{total//(60*FPS):02d}:{(total//FPS)%60:02d}:{total%FPS:02d}'
        text=Image.new('RGB',(150,40),'#0a171b');ImageDraw.Draw(text).text((0,20),stamp,anchor='lm',font=self.mono,fill='#e0c28a')
        img[605:645,121:271]=cv2.cvtColor(np.asarray(text),cv2.COLOR_RGB2BGR)
        return img


def open_writer(path,size):
    w = cv2.VideoWriter(str(path),cv2.CAP_MSMF,cv2.VideoWriter_fourcc(*'avc1'),FPS,size)
    if not w.isOpened(): raise RuntimeError(f'Unable to encode H.264 {size}: {path}')
    return w


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('source',type=Path);p.add_argument('style',type=Path);p.add_argument('work',type=Path)
    p.add_argument('--stills',action='store_true')
    a=p.parse_args()
    with a.source.open('rb') as f:
        if hashlib.file_digest(f, 'sha256').hexdigest() != '59950f355a03e048618b7ed761cdd24d17e22f3130df83e807c23dcccd59480e':
            p.error('Expected the PR 16 pitch-film.mp4 review identified in README.md.')
    cap=cv2.VideoCapture(str(a.source)); assert cap.get(5)==FPS and int(cap.get(7))==21600
    style=cv2.imread(str(a.style),cv2.IMREAD_COLOR)
    if style is None or style.shape!=(H,W,3): p.error('Expected a 1280x720 approved style frame.')
    a.work.mkdir(exist_ok=True,parents=True)
    shot=Shot(cap,style,clean_disc=True); compare=Compare()
    if a.stills:
        times=[654.8,658.5,660.5,661,661.6,662.4,663.1,664,665.05,665.8,666.5,667.25,668,668.8,669.6]
        grid=Image.new('RGB',(1200,5*250),'#101c21');d=ImageDraw.Draw(grid);f=font('consola.ttf',17)
        for j,t in enumerate(times):
            i=round((t-START)*FPS);t=START+i/FPS;old=pixel_frame(cap,t);b=shot.picture(i,old)
            im=Image.fromarray(cv2.cvtColor(cv2.resize(b,(400,225),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGB));x,y=j%3*400,j//3*250
            grid.paste(im,(x,y));d.text((x+9,y+226),f'{int(t//60):02d}:{t%60:05.2f}',font=f,fill='#dec592')
        grid.save(a.work/'b-motion-proof.jpg',quality=94)
        i=300;orig=pixel_frame(cap,664); preview=compare.frame(i,orig,shot.picture(i,orig)); cv2.imwrite(str(a.work/'comparison-layout.jpg'),preview)
    else:
        b_writer=open_writer(a.work/'B-picture.mp4',(W,H));comp_writer=open_writer(a.work/'AB-picture.mp4',(CW,CH))
        try:
            cap.set(cv2.CAP_PROP_POS_FRAMES,START*FPS)
            for i in range((END-START)*FPS):
                ok,old=cap.read(); assert ok,i
                picture=shot.picture(i,old)
                b_writer.write(picture); comp_writer.write(compare.frame(i,old,picture))
        finally:
            b_writer.release();comp_writer.release()
        print(f'Rendered {(END-START)*FPS} frames per cut. Bright caption pixel error before encoding: {shot.raw_subtitle_error}.')
    cap.release()


if __name__=='__main__': main()
