"""Combine shared sound graphics with measured RMS detail for the consecutive A/B figures."""
import argparse
import json
from pathlib import Path

HERE=Path(__file__).resolve().parent

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',type=Path,default=HERE.parent/'peaks.json')
    parser.add_argument('--figures',type=Path,default=HERE/'replay_features.json')
    parser.add_argument('--out',type=Path,default=HERE/'peaks_en.json')
    opt=parser.parse_args()
    data=json.loads(opt.base.read_text(encoding='utf-8'))
    detail=json.loads(opt.figures.read_text(encoding='utf-8'))
    if len(detail['mono_rms_shared_scale'])!=round((detail['source_to_s']-detail['source_from_s'])*detail['sample_rate_hz']):
        raise ValueError('Waveform samples do not cover the stated interval.')
    data['figureDetail']=detail
    opt.out.write_text(json.dumps(data,separators=(',',':'))+'\n',encoding='utf-8')

if __name__=='__main__':main()
