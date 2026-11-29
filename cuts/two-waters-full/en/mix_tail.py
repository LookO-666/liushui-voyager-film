"""Build the 3:35–12:00 soundtrack and frame-synchronous listening data.

Inputs are the identified project recordings, the selected seven-second NASA
excerpt used in the opening, and the absolute-timed bilingual voice assembly.
Numpy and SciPy are required. Pass --features-only to work on picture first.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess

import numpy as np
from scipy.io import wavfile


HERE = Path(__file__).resolve().parent
RATE = 48000
ORIGIN = 215
END = 720
ENVELOPE_HZ = 50


def tick(seconds):
    return round(seconds * RATE)


def decode(ffmpeg, file, checksum):
    with file.open('rb') as handle:
        if hashlib.file_digest(handle, 'sha256').hexdigest() != checksum:
            raise ValueError(f'Unexpected source: {file.name}')
    raw = subprocess.check_output([ffmpeg, '-nostdin','-v','error','-i',str(file),'-map','0:a:0',
                                   '-ac','2','-ar',str(RATE),'-f','f32le','-'])
    return np.frombuffer(raw,dtype='<f4').reshape(-1,2)


def ramp_edges(audio, seconds_in, seconds_out):
    """Half-cosine tapers in place."""
    for entering, duration in [(True,seconds_in),(False,seconds_out)]:
        count = tick(duration)
        if not count:
            continue
        weights = 0.5 - 0.5*np.cos(np.linspace(0, np.pi, count))
        if entering:
            audio[:count] *= weights[:, None]
        else:
            audio[-count:] *= weights[::-1, None]


def original_gain(sources, comparison_gain):
    # These are the reference windows and targets used in the approved English opening.
    principal = sources['principal']
    wins = [(262,272),(36.5,56.5),(247,277),(258,273),(271,277)]
    peak = max(float(np.max(np.abs(principal[tick(a):tick(b)]))) for a,b in wins)
    rms = float(np.sqrt(np.mean(principal[tick(247):tick(277)] ** 2)))
    surf = sources['surf']
    surf_gain = min(.80/max(.0001,float(np.max(np.abs(surf)))),
                    10**(-23/20)/max(.0001,float(np.sqrt(np.mean(surf**2)))))
    return {'principal':min(.84/peak,10**(-20/20)/rms),
            'comparison':comparison_gain,'surf':surf_gain}


def cut_sources(plan, sources, gains):
    music = {}
    for key, cue in plan['clips'].items():
        asset = cue['asset']
        offset = cue.get('excerptStartsAt',0)
        signal = sources[asset][tick(cue['sourceStart']-offset):tick(cue['sourceEnd']-offset)]
        if len(signal) != tick(cue['filmEnd']-cue['filmStart']):
            raise ValueError(f'Incomplete source for {key}')
        # Extend headroom for a whole take when its loudest attack requires it.
        # Its relative dynamics, and the timbre of the attack, are preserved.
        transfer = gains[asset] * 10**(cue.get('headroomDb',0)/20)
        rendered = signal * transfer
        ramp_edges(rendered, *cue['fades'])
        music[key] = rendered
    return music


def spectral_columns(signal):
    hz, bands, lo, hi, size = 12,36,90,3600,4096
    signal = np.pad(signal.mean(axis=1), (size//2,size//2))
    freqs = np.fft.rfftfreq(size,1/RATE)
    edges = np.geomspace(lo,hi,bands+1)
    indices = np.searchsorted(freqs,edges)
    hann = np.hanning(size)
    count = (len(signal)-size)*hz//RATE
    columns = []
    for i in range(count):
        offset = round((i+.5)*RATE/hz)
        frames = signal[offset:offset+size]
        strength = np.abs(np.fft.rfft(frames*hann)) / (hann.sum()*.5)
        band = np.array([np.max(strength[a:max(a+1,b)]) for a,b in zip(indices,indices[1:])])
        db = 20*np.log10(np.maximum(band,1.e-12))
        columns.append(np.rint(np.clip((db+74)/59.,0,1)*255).astype('uint8').tolist())
    return dict(hz=hz,bands=bands,lo=lo,hi=hi,dbRange=[-74,-15],columns=columns)


def features(plan, music, gains):
    data = dict(version=1, hz=ENVELOPE_HZ, rmsFullScale=.32, peakFullScale=.90,
                envelope='Linear stereo RMS and peak with two fixed film-wide scales; 20 ms per bin.',
                gains=gains, clips={})
    for key, rendered in music.items():
        cue = dict(plan['clips'][key])
        blocks = rendered.reshape(-1,RATE//ENVELOPE_HZ,2)
        rms = np.sqrt(np.mean(blocks**2, axis=(1,2)))
        peak = np.max(np.abs(blocks),axis=(1,2))
        cue.update(hz=ENVELOPE_HZ,rms=np.round(np.clip(rms/.32,0,1).astype(float),4).tolist(),
                   peak=np.round(np.clip(peak/.90,0,1).astype(float),4).tolist())
        if key == 'transition':
            cue['spectrum'] = spectral_columns(rendered)
        data['clips'][key] = cue
    return data


def stereo_voice(file):
    rate, data = wavfile.read(file, mmap=True)
    if rate != RATE or data.shape != (tick(END-ORIGIN),2):
        raise ValueError('Expected a 505 s stereo 48 kHz tail narration')
    if data.dtype == np.int16:
        # Preserve the original stem's PCM quantization on quantizing this mix.
        return data.astype(np.float32)/32767
    if np.issubdtype(data.dtype, np.floating):
        return data.astype(np.float32)
    raise ValueError(f'Unsupported voice sample type {data.dtype}')


def interval(master,start,end):
    return master[tick(start-ORIGIN):tick(end-ORIGIN)]


def assemble(plan,music,sources,gains,opts):
    combined = stereo_voice(opts.voice)
    for cue in [*plan['clips'].values(),plan['comparisonReplay'],plan['readingHold']]:
        region = interval(combined,cue['filmStart'],cue['filmEnd'])
        if np.any(region):
            raise ValueError(f'Narration inside reserved listening/reading window: {cue}')
    for key, cue in plan['clips'].items():
        interval(combined,cue['filmStart'],cue['filmEnd'])[:] = music[key]
    short = plan['comparisonReplay']
    match = short['sampleOffset']
    interval(combined,short['filmStart'],short['filmEnd'])[:] = music['comparison'][match:]
    # A three-ms source handle immediately before the nominal short cut suppresses a
    # click. No sample after that cut is processed differently in the two hearings.
    source_index = tick(short['sourceStart'])
    handle = sources['comparison'][source_index-tick(.003):source_index]*gains['comparison']
    ramp_edges(handle,.003,0)
    interval(combined,short['filmStart']-.003,short['filmStart'])[:] += handle
    for cue in plan.get('underNarration',[]):
        asset = cue['asset']
        start,end = cue['filmStart'],cue['filmEnd']
        sample = sources[asset][tick(cue['sourceStart']):tick(cue['sourceStart'])+tick(end-start)]
        # Fixed relative gain; this is a labelled quiet replay during explanation.
        bed = sample * (gains[asset] * 10**(cue['relativeGainDb']/20))
        ramp_edges(bed,.25,.38)
        interval(combined,start,end)[:] += bed
    from history_sound import add_history_sound
    add_history_sound(combined, sources["principal"], gains["principal"], RATE, ORIGIN)
    maxlevel = float(np.max(np.abs(combined)))
    if maxlevel >= .995:
        raise ValueError(f'Soundtrack clips at {maxlevel:.4f}')
    pcm = np.rint(combined*32767).astype('<i2')
    a,b = interval(pcm,short['filmStart'],short['filmEnd']), interval(pcm,short['continuousPassMatchStart'],plan['clips']['comparison']['filmEnd'])
    if not np.array_equal(a,b):
        raise ValueError('Two listening passes must share every PCM sample')
    if opts.approved_pcm:
        sr,opening = wavfile.read(opts.approved_pcm,mmap=True)
        if sr != RATE or not np.array_equal(opening[tick(3):tick(10)],interval(pcm,670,677)):
            raise ValueError('Sea return differs from opening mix')
    opts.out.parent.mkdir(exist_ok=True,parents=True)
    wavfile.write(opts.out,RATE,pcm)
    report = dict(cutSeconds=505,filmStart=215,stereoFrames=len(pcm),
                  samplePeakDbFS=round(20*np.log10(maxlevel),3),
                  sampleMatchedFrames=len(a),comparisonPcmSHA256=hashlib.sha256(a.tobytes()).hexdigest(),
                  surfComparedWithOpening=bool(opts.approved_pcm),
                  surfPcmSHA256=hashlib.sha256(interval(pcm,670,677).tobytes()).hexdigest())
    print(json.dumps(report,indent=2))
    if opts.report:
        opts.report.write_text(json.dumps(report,indent=2)+'\n',encoding='utf8')


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--principal',required=True,type=Path)
    p.add_argument('--comparison',required=True,type=Path)
    p.add_argument('--surf',required=True,type=Path,help='Verified 7-second opening excerpt.')
    p.add_argument('--plan',type=Path,default=HERE/'music_plan.json')
    p.add_argument('--evidence',type=Path,default=HERE/'music_evidence.json')
    p.add_argument('--voice',type=Path)
    p.add_argument('--out',type=Path)
    p.add_argument('--approved-pcm',type=Path)
    p.add_argument('--report',type=Path)
    p.add_argument('--features-only',action='store_true')
    p.add_argument('--ffmpeg',default=os.environ.get('FFMPEG') or shutil.which('ffmpeg'))
    opts=p.parse_args()
    if not opts.ffmpeg:
        p.error('Pass --ffmpeg or set FFMPEG.')
    if not opts.features_only and (not opts.out or not opts.voice):
        p.error('Pass --voice and --out when assembling a mix.')
    plan=json.loads(opts.plan.read_text(encoding='utf8'))
    sources={key:decode(opts.ffmpeg,getattr(opts,key),item['sha256']) for key,item in plan['sources'].items()}
    gains=original_gain(sources,plan['sources']['comparison']['gainLinear'])
    music=cut_sources(plan,sources,gains)
    evidence=features(plan,music,gains)
    opts.evidence.write_text(json.dumps(evidence,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
    if not opts.features_only:
        assemble(plan,music,sources,gains,opts)


if __name__=='__main__':
    main()
