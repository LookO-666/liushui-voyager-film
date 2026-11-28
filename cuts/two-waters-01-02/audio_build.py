"""Rebuild the two-section sound master and word-group subtitle cues from named source stems.

Supports mono/stereo narration stems named after cue ids as .wav or .mp3.
For each music example keep a single gain and playback rate across the whole film.
"""
from __future__ import annotations

import argparse
import copy
import hashlib
import json
import math
import re
import shutil
import subprocess
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

HERE = Path(__file__).resolve().parent
FS = 48000
MUSIC_SHA256 = "698348dc1c9e831b080db32596e4a4f4973edf932ab78b66e1bcc54f8fc8c5c4"
NARRATION_TARGET_DB = -18.8


def get_pcm(ffmpeg, path, rate=FS, channels=2):
    command = [ffmpeg, "-nostdin", "-v", "error", "-i", str(path), "-map", "0:a:0",
               "-ac", str(channels), "-ar", str(rate), "-f", "f32le", "-"]
    data = subprocess.run(command, capture_output=True, check=True).stdout
    return np.frombuffer(data, dtype="<f4").reshape(-1, channels).copy()


def envelope(signal, hop):
    mono = signal.mean(axis=1)
    n = len(mono) // hop
    return np.sqrt(np.mean(mono[:n*hop].reshape(n,hop)**2, axis=1) + 1.e-12)


def trim_stem(signal):
    hop = 240
    levels = envelope(signal, hop)
    relative = max(0.0006, np.max(levels) * .009)
    sel = np.flatnonzero(levels > relative)
    if not len(sel):
        raise ValueError("Narration stem contains no speech")
    return signal[max(0, int(sel[0])*hop - int(.045*FS)):
                  min(len(signal), int(sel[-1]+1)*hop + int(.085*FS))].copy()


def tempo(ffmpeg, signal, ratio):
    if abs(ratio-1.) < .015:
        return signal
    # FFmpeg atempo preserves pitch when a voice must be fitted to its cue.
    command=[ffmpeg,"-nostdin","-v","error","-f","f32le","-ar",str(FS),
             "-ac","2","-i","-","-af",f"atempo={ratio:.8f}","-f","f32le","-"]
    data=subprocess.run(command,input=signal.astype("<f4").tobytes(),
                        stdout=subprocess.PIPE,check=True).stdout
    return np.frombuffer(data,dtype="<f4").reshape(-1,2).copy()


def prepare_voice(ffmpeg, stem, slot):
    data=trim_stem(get_pcm(ffmpeg,stem))
    length=len(data)/FS
    # Long slots preserve natural breathing; fast reads receive at most a small slowdown.
    speed=np.clip(length/(slot-.045), .94, 1.8)
    if length < .72*slot and length < 2.2:
        speed=1.
    data=tempo(ffmpeg,data,float(speed))
    if len(data)/FS > slot+.012:
        data=tempo(ffmpeg,data,(len(data)/FS)/(slot-.04))
    if len(data)/FS > slot+.015:
        raise RuntimeError(f"Narration does not fit: {stem.name}, {slot:.2f} second slot")
    data[:] = sosfilt(butter(2,62.,btype="highpass",fs=FS,output="sos"),data,axis=0)
    levels=envelope(data,480)
    active=levels[levels>max(float(levels.max())*.07,.0001)]
    rms=np.sqrt(np.mean(active**2))
    gain=10**(NARRATION_TARGET_DB/20)/max(1.e-6,rms)
    gain=min(gain,.83/max(1.e-6,float(np.max(np.abs(data)))))
    return data*gain, float(speed)


def write_clip(master, begin, data, fade_in=.012, fade_out=.045):
    offset=round(begin*FS)
    pcm=data.copy()
    for entering,seconds in [(True,fade_in),(False,fade_out)]:
        n=min(round(seconds*FS),len(pcm)//2)
        if n:
            ramp=.5-.5*np.cos(np.linspace(0,np.pi,n))
            if entering:
                pcm[:n]*=ramp[:,None]
            else:
                pcm[-n:]*=ramp[::-1,None]
    if offset<0 or offset+len(pcm)>len(master):
        raise ValueError(f"Clip at {begin} would run beyond the master")
    master[offset:offset+len(pcm)]+=pcm


def subtitle_phrases(cue, pcm):
    text=cue["text"].strip()
    if len(text)<=24:
        return [dict(start=cue["start"],end=cue["end"],text=text)]
    # Split at a real clause boundary; then find the nearest audible pause.
    cuts=[m.end() for m in re.finditer(r"[，。？！；]",text) if 5<m.end()<len(text)-4]
    if not cuts:
        return [dict(start=cue["start"],end=cue["end"],text=text)]
    pos=min(cuts,key=lambda p:abs(p-len(text)/2))
    expected=(cue["end"]-cue["start"])*pos/len(text)
    levels=envelope(pcm,480)
    scan=np.arange(max(0,round((expected-.48)*100)),min(len(levels),round((expected+.48)*100)))
    if len(scan):
        center=expected*100
        rank=levels[scan]/max(.001,float(levels.max()))+.07*(np.abs(scan-center)/48)**2
        expected=float(scan[np.argmin(rank)])/100
    boundary=round(cue["start"]+expected,3)
    return [dict(start=cue["start"],end=boundary,text=text[:pos]),
            dict(start=boundary,end=cue["end"],text=text[pos:])]


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--music",type=Path,required=True)
    parser.add_argument("--surf",type=Path,required=True,help="Already selected seven-second archive excerpt.")
    parser.add_argument("--voice-dir",type=Path,required=True)
    parser.add_argument("--voice-name",required=True)
    parser.add_argument("--out",type=Path,required=True)
    parser.add_argument("--plan",type=Path,default=HERE/"audio_plan.json")
    parser.add_argument("--cues",type=Path,default=HERE/"cues.json")
    parser.add_argument("--ffmpeg",default=shutil.which("ffmpeg"))
    opts=parser.parse_args()
    if not opts.ffmpeg:
        parser.error("Supply --ffmpeg or install FFmpeg on PATH.")
    if hashlib.sha256(opts.music.read_bytes()).hexdigest() != MUSIC_SHA256:
        parser.error("The music hash differs from the cut that these film times use.")
    data=json.loads(opts.plan.read_text(encoding="utf-8"))
    mix=np.zeros((round(FS*data["duration"]),2),np.float32)
    src=get_pcm(opts.ffmpeg,opts.music)
    surf=get_pcm(opts.ffmpeg,opts.surf)
    if len(surf)<round(7*FS)-24:
        parser.error("Surf excerpt is shorter than the seven-second scene.")
    if len(surf)<7*FS:
        surf=np.pad(surf,((0,7*FS-len(surf)),(0,0)))
    # Use the same music gain for every quote. Retain the relative loudness of
    # the bright, distant harmonics and the crescendo at the rolling passage.
    music_peak=max(float(np.max(np.abs(src[round(c["source_start"]*FS):round(c["source_end"]*FS)])))
                   for c in data["music"] if c["source"]=="guqin")
    rolling=src[247*FS:277*FS]
    music_rms=float(np.sqrt(np.mean(rolling**2)))
    music_gain=min(.84/music_peak,10**(-20./20)/music_rms)
    surf_gain=min(.80/max(.0001,float(np.max(np.abs(surf)))),10**(-23.0/20)/max(.0001,float(np.sqrt(np.mean(surf**2)))))
    for c in data["music"]:
        signal,gain=(src,music_gain) if c["source"]=="guqin" else (surf,surf_gain)
        s=round(c["source_start"]*FS); n=round((c["end"]-c["start"])*FS)
        cut=signal[s:s+n]*gain
        if len(cut)!=n:
            raise RuntimeError(f"Source too short for cue {c['id']}")
        # Edges are editor cuts, not additional reverb or dramatic water effects.
        write_clip(mix,c["start"],cut,fade_in=.075 if c["id"]!="coda" else .12,
                   fade_out=.105 if c["id"]!="coda" else .47)
    voice_cues=[]; captions=[]
    for original in data["speech"]:
        cue=copy.copy(original)
        stem=next((opts.voice_dir/f"{cue['id']}{suffix}" for suffix in (".wav",".mp3",".flac")
                   if (opts.voice_dir/f"{cue['id']}{suffix}").is_file()),None)
        if not stem:
            raise FileNotFoundError(f"Missing voice stem {cue['id']}")
        slot=cue["end"]-cue["start"]
        clip,speed=prepare_voice(opts.ffmpeg,stem,slot)
        write_clip(mix,cue["start"],clip,fade_in=.006,fade_out=.022)
        cue["end"]=round(cue["start"]+len(clip)/FS,3)
        cue["duration_fit_ratio"]=round(speed,3)
        voice_cues.append(cue); captions.extend(subtitle_phrases(cue,clip))
    # Preserve the real performance beneath the slower illustrative gesture. Duck
    # it under speech, and release softly into the space between two sentences.
    # This is one continuous recording; the diagram sketches the directions.
    bed_start,bed_end,bed_source=134.8,173.3,239.2
    frames=round((bed_end-bed_start)*FS)
    bed=src[round(bed_source*FS):round(bed_source*FS)+frames]
    t=bed_start+np.arange(frames)/FS
    duck=np.ones(frames,dtype=np.float32)
    for cue in voice_cues:
        if cue["end"] < bed_start or cue["start"] > bed_end:
            continue
        attack=np.clip((t-cue["start"]+.24)/.24,0,1)
        release=np.clip((cue["end"]+.42-t)/.42,0,1)
        duck=np.minimum(duck,1.-.70*np.minimum(attack,release))
    bed_rms=float(np.sqrt(np.mean(bed**2)))
    bed_gain=10**(-26./20)/max(.0001,bed_rms)
    write_clip(mix,bed_start,bed*duck[:,None]*bed_gain,fade_in=.40,fade_out=.48)
    data["narration_underscore"]={"start":bed_start,"end":bed_end,"source_start":bed_source,
                                    "source":"guqin","gain_between_utterances_db":round(20*math.log10(bed_gain),2)}
    peak=float(np.max(np.abs(mix)))
    if peak>=.995:
        raise ValueError(f"Mix peak is too high ({peak:.4f}). Adjust gains before writing.")
    opts.out.parent.mkdir(parents=True,exist_ok=True)
    wavfile.write(opts.out, FS, np.int16(np.round(np.clip(mix,-1.,1.)*32767)))
    data.update(speech=voice_cues,captions=captions,narration_provisional=False,
                narrator=opts.voice_name,source_sha256=MUSIC_SHA256,
                music_gain_db=round(20*math.log10(music_gain),2),
                surf_gain_db=round(20*math.log10(surf_gain),2),
                pcm_peak_dbfs=round(20*math.log10(peak),2))
    opts.cues.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(f"{opts.out}: {len(mix)/FS:g}s, 48 kHz stereo PCM, peak {20*math.log10(peak):.1f} dBFS; {len(captions)} timed subtitles")


if __name__=="__main__":
    main()
