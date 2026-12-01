"""Copy the pitch film's [654, 670) AAC audio onto a 480-frame MSMF AVC MP4.

This is a stream copy for these two flat, self-contained MP4 layouts, not a
transcoder or a general-purpose movie editor. It requires a NEW output path.
The audio's coded duration includes preroll and padding; its edit (in the
VIDEO movie's timescale) presents exactly 16 seconds, starting at movie time 0.
"""

import argparse
from dataclasses import dataclass
import mmap
from pathlib import Path
import struct

START, END = 654, 670  # seconds on the source movie's presentation clock
FRAMES = 480


def require(test, message):
    if not test:
        raise ValueError(message)


def pack(fmt, *values):
    return struct.pack('>' + fmt, *values)


def box(kind, *parts):
    data = b''.join(parts)
    return pack('I4s', 8 + len(data), kind) + data


@dataclass
class Box:
    buf: object  # read-only file mapping, or the new moov bytearray
    kind: bytes
    start: int
    body: int
    end: int

    def raw(self):
        return self.buf[self.start:self.end]

    def get(self, fmt, offset=0):
        pos = self.body + offset
        require(pos + struct.calcsize('>' + fmt) <= self.end, f'truncated {self.kind!r}')
        return struct.unpack_from('>' + fmt, self.buf, pos)

    def children(self, skip=0):
        return boxes(self.buf, self.body + skip, self.end)

    def path(self, *kinds):
        child = self
        for kind in kinds:
            child = one(child.children(), kind)
        return child


def boxes(buf, pos=0, end=None):
    end = len(buf) if end is None else end
    out = []
    while pos < end:
        require(end - pos >= 8, 'truncated MP4 box header')
        size, kind = struct.unpack_from('>I4s', buf, pos)
        header = 8
        if size == 1:
            require(end - pos >= 16, 'truncated extended box size')
            size, = struct.unpack_from('>Q', buf, pos + 8)
            header = 16
        elif size == 0:
            size = end - pos
        require(header <= size <= end - pos, f'invalid size for {kind!r}')
        out.append(Box(buf, kind, pos, pos + header, pos + size))
        pos += size
    return out


def one(items, *kinds):
    hits = [b for b in items if b.kind in kinds]
    require(len(hits) == 1, f'expected one of {kinds!r}, found {len(hits)}')
    return hits[0]


def changed(b, offset, fmt, value):
    data = bytearray(b.raw())
    struct.pack_into('>' + fmt, data, b.body - b.start + offset, value)
    return bytes(data)


def rows(b, fmt, count_at=4):
    count, = b.get('I', count_at)
    pos = b.body + count_at + 4
    require(b.end - pos == count * struct.calcsize('>' + fmt), f'bad {b.kind!r} table size')
    return struct.iter_unpack('>' + fmt, b.buf[pos:b.end])


def clock(b):
    # mvhd/mdhd: timescale, duration; tkhd: track ID, duration in movie ticks.
    require(b.get('B') == (0,), f'expected a version-0 {b.kind!r} header')
    key, = b.get('I', 12)
    duration, = b.get('I', 20 if b.kind == b'tkhd' else 16)
    require(key > 0, f'invalid timescale or track ID in {b.kind!r}')
    return key, duration


def movie_parts(buf):
    top = boxes(buf)
    moov = one(top, b'moov')
    require(not any(b.kind in (b'moof', b'mvex') for b in top + moov.children()),
            'fragmented MP4 is not supported')
    return top, moov, one(top, b'mdat')


def stbl_of(track):
    return track.path(b'mdia', b'minf', b'stbl')


def check_entry(track, codec):
    stsd = stbl_of(track).path(b'stsd')
    require(stsd.get('II') == (0, 1), 'expected one sample description')
    entry = one(stsd.children(8), codec)
    require(entry.get('H', 6) == (1,), 'unexpected sample data reference')
    dref = track.path(b'mdia', b'minf', b'dinf', b'dref')
    require(dref.get('II') == (0, 1) and one(dref.children(8), b'url ').get('I') == (1,),
            'only self-contained media is supported')
    return entry


def offset_table(stbl):
    table = one(stbl.children(), b'stco', b'co64')
    return table, 'I' if table.kind == b'stco' else 'Q'


def packets(stbl, mdat):
    """Map each sample to its original (absolute file offset, size)."""
    stsz = stbl.path(b'stsz')
    fixed, count = stsz.get('II', 4)
    if fixed:
        require(stsz.end - stsz.body == 12 and fixed * count <= mdat.end - mdat.body,
                'bad fixed-size sample table')
        sizes = [fixed] * count
    else:
        sizes = [n for n, in rows(stsz, 'I', 8)]
    table, fmt = offset_table(stbl)
    offsets = [n for n, in rows(table, fmt)]
    rules = list(rows(stbl.path(b'stsc'), 'III'))
    require(rules and rules[0][0] == 1, 'missing first sample-to-chunk rule')
    rules.append((len(offsets) + 1, 0, 0))  # sentinel: first chunk after last run
    locations = []
    for (first, per_chunk, desc), (stop, _, _) in zip(rules, rules[1:]):
        require(first < stop <= len(offsets) + 1 and desc == 1 and per_chunk > 0,
                'unsupported sample-to-chunk rule')
        for pos in offsets[first - 1:stop - 1]:
            i = len(locations)
            require(pos >= mdat.body and i + per_chunk <= count, 'bad chunk start or sample count')
            for size in sizes[i:i + per_chunk]:
                locations.append((pos, size))
                pos += size
            require(pos <= mdat.end, 'chunk extends beyond media data')
    require(len(locations) == count, 'incomplete sample-to-chunk map')
    return locations


def audio_excerpt(track, mdat, source_scale, movie_duration):
    mdia = track.path(b'mdia')
    minf = mdia.path(b'minf')
    stbl = minf.path(b'stbl')
    mdhd = mdia.path(b'mdhd')
    scale, source_media_duration = clock(mdhd)
    entry = check_entry(track, b'mp4a')
    require(scale == 48000 and entry.get('H', 8) == (0,) and entry.get('I', 24) == (scale << 16,),
            'expected the review film\'s 48 kHz mp4a sample entry')
    one(entry.children(28), b'esds')  # copied below, including the original AudioSpecificConfig
    allowed = {b'stsd', b'stts', b'stsc', b'stsz', b'stco', b'co64', b'sgpd', b'sbgp'}
    require(all(b.kind in allowed for b in stbl.children()), 'unsupported extra AAC sample tables')

    # Source elst media_time accounts for the film's AAC encoder priming.
    edit = track.path(b'edts', b'elst')
    require(edit.get('II') == (0, 1), 'expected one version-0 source audio edit')
    duration, origin, rate = edit.get('Iii', 8)
    require(rate == 65536 and origin >= 0 and END * source_scale <= duration,
            'requested interval is outside a simple rate-1 source audio edit')
    begin, end = origin + START * scale, origin + END * scale

    info = packets(stbl, mdat)
    times = list(rows(stbl.path(b'stts'), 'II'))
    require(times == [(len(info), 1024)] and source_media_duration == len(info) * 1024,
            'expected one 1024-sample AAC access unit per packet')
    step = 1024
    sgpd, sbgp = stbl.path(b'sgpd'), stbl.path(b'sbgp')
    version, kind, length, entries, distance = sgpd.get('I4sIIh')
    require((version, kind, length, entries) == (1 << 24, b'roll', 2, 1) and distance < 0
            and sbgp.get('I4sIII') == (0, b'roll', 1, len(info), 1),
            'expected the review film\'s uniform AAC roll-preroll group')
    first = begin // step + distance  # include whole preroll AUs BEFORE the overlapping AU
    stop = (end + step - 1) // step  # exclusive; retain the complete last overlapping AU
    require(0 <= first < stop <= len(info), 'AAC excerpt or preroll outside source media')
    cut = info[first:stop]
    count = len(cut)
    skip = begin - first * step
    padding = stop * step - end
    audio = b''.join(mdat.buf[pos:pos + size] for pos, size in cut)

    # One local audio chunk. Do not copy the source track's chapter reference.
    tables = box(b'stbl', stbl.path(b'stsd').raw(),
                 box(b'stts', pack('IIII', 0, 1, count, step)),
                 box(b'stsc', pack('IIIII', 0, 1, 1, count, 1)),
                 box(b'stsz', pack('III', 0, 0, count), pack(f'{count}I', *(n for _, n in cut))),
                 box(b'stco', pack('III', 0, 1, 0)),  # placeholder fixed up in mux()
                 sgpd.raw(), changed(sbgp, 12, 'I', count))
    media = box(b'mdia', changed(mdhd, 16, 'I', count * step), mdia.path(b'hdlr').raw(),
                box(b'minf', minf.path(b'smhd').raw(), minf.path(b'dinf').raw(), tables))
    elst = box(b'elst', pack('IIIii', 0, 1, movie_duration, skip, 65536))
    trak = box(b'trak', changed(track.path(b'tkhd'), 20, 'I', movie_duration), box(b'edts', elst), media)
    receipt = (f'AAC: source packets [{first}, {stop}) (zero-based), {count} packets / {len(audio)} bytes; '
               f'preroll {-distance} AU, edit skips {skip}, trims {padding}; '
               f'{end - begin} presented samples/channel at {scale} Hz.')
    return trak, audio, receipt


def relocate(track, delta):
    table, fmt = offset_table(stbl_of(track))
    width = struct.calcsize('>' + fmt)
    for i, (old,) in enumerate(rows(table, fmt)):
        new = old + delta
        require(0 <= new < 1 << (8 * width), 'relocated chunk does not fit original offset table')
        struct.pack_into('>' + fmt, table.buf, table.body + 8 + i * width, new)


def mux(src, vid, output):
    _, sm, sdata = movie_parts(src)
    vtop, vm, vdata = movie_parts(vid)
    atrack = one([t for t in sm.children() if t.kind == b'trak' and
                  t.path(b'mdia', b'hdlr').get('4s', 8) == (b'soun',)], b'trak')
    vtrack = vm.path(b'trak')  # exactly one track, not a previously muxed movie
    require(vtrack.path(b'mdia', b'hdlr').get('4s', 8) == (b'vide',), 'expected a video-only MP4')
    one(check_entry(vtrack, b'avc1').children(78), b'avcC')
    vtable = stbl_of(vtrack)
    require(not any(b.kind in (b'saio', b'saiz', b'senc') for b in vtable.children()),
            'auxiliary/encrypted video data is not supported')
    require(len(packets(vtable, vdata)) == FRAMES, f'expected {FRAMES} video samples')
    mvhd = vm.path(b'mvhd')
    movie_scale, duration = clock(mvhd)
    vid_id, track_duration = clock(vtrack.path(b'tkhd'))
    aid, _ = clock(atrack.path(b'tkhd'))
    require(vid_id != aid, 'track ID conflict; cannot preserve both original track IDs')
    require(duration == track_duration == (END - START) * movie_scale,
            'video movie and track must already present exactly 16.000 seconds')
    source_scale, _ = clock(sm.path(b'mvhd'))
    audio_track, audio, receipt = audio_excerpt(atrack, sdata, source_scale, duration)

    ftyp = one(vtop, b'ftyp').raw()
    next_id = max(mvhd.get('I', mvhd.end - mvhd.body - 4)[0], max(vid_id, aid) + 1)
    movie = bytearray(box(b'moov', changed(mvhd, mvhd.end - mvhd.body - 4, 'I', next_id),
                          vtrack.raw(), audio_track))
    payload_size = len(audio) + vdata.end - vdata.body
    mdat_header = (pack('I4s', 8 + payload_size, b'mdat') if 8 + payload_size < 1 << 32
                   else pack('I4sQ', 1, b'mdat', 16 + payload_size))
    audio_pos = len(ftyp) + len(movie) + len(mdat_header)
    video_pos = audio_pos + len(audio)
    video_out, audio_out = [t for t in one(boxes(movie), b'moov').children() if t.kind == b'trak']
    relocate(video_out, video_pos - vdata.body)  # only change to the original video trak
    relocate(audio_out, audio_pos)

    # Never overwrite an input or an existing render (even via a hard link).
    dst = output.open('xb')
    try:
        with dst:
            dst.write(ftyp + movie + mdat_header)
            dst.write(audio)  # about 192 KiB before the first video chunk
            for pos in range(vdata.body, vdata.end, 1024 * 1024):
                dst.write(vid[pos:min(pos + 1024 * 1024, vdata.end)])
    except BaseException:
        output.unlink(missing_ok=True)
        raise
    print(receipt)
    print(f'{output}: {FRAMES} video samples copied; movie {duration}/{movie_scale} = 16.000 s; fast-start.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source_review', type=Path, help='original pitch-film.mp4')
    parser.add_argument('video_only', type=Path, help='finished 16 s MSMF avc1 MP4')
    parser.add_argument('output', type=Path, help='new MP4 path in an existing directory')
    args = parser.parse_args()
    try:
        with (args.source_review.open('rb') as sf, args.video_only.open('rb') as vf,
              mmap.mmap(sf.fileno(), 0, access=mmap.ACCESS_READ) as src,
              mmap.mmap(vf.fileno(), 0, access=mmap.ACCESS_READ) as vid):
            mux(src, vid, args.output)
    except (ValueError, OSError, struct.error) as error:
        parser.exit(1, f'{parser.prog}: {error}\n')


if __name__ == '__main__':
    main()
