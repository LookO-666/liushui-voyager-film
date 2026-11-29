"""Check or rebuild the archived seven-segment plan. For current film revisions, see cuts/two-waters-full/en/README.md."""
import argparse
from fractions import Fraction
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile


ROOT = Path(__file__).resolve().parents[1]
STAGES = ["planned", "editing", "review", "approved"]
SLUG = re.compile(r"[a-z][a-z0-9-]*")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_json(path):
    with path.open(encoding="utf-8") as file:
        return json.load(file)


def load_project():
    project = read_json(ROOT / "project/project.json")
    require(project["schema_version"] == 1, "Unsupported project schema")
    roles = project["roles"]
    require(set(roles) == {"A", "B", "C"} and len(roles) == 3, "Expected student roles A, B, C")
    require(project["stage_order"] == STAGES, f"Expected stages {STAGES}")
    require(project["render_dir"] == "local/renders" and project["final"] == "local/renders/film.mp4",
            "Keep renders at local/renders and the final at local/renders/film.mp4")
    fmt = project["delivery"]
    for key in ("width", "height", "fps", "sample_rate", "channels"):
        require(type(fmt[key]) is int and fmt[key] > 0, f"Invalid delivery.{key}")
    require((fmt["video_codec"], fmt["pixel_format"], fmt["audio_codec"]) == ("h264", "yuv420p", "aac"),
            "Expected H.264 yuv420p video with AAC audio")
    require(fmt["channels"] == 2 and fmt["sample_rate"] % fmt["fps"] == 0,
            "Stereo required; each video frame must span an integral number of audio samples")
    names = project["segments"]
    require(names and len(set(names)) == len(names), "Segment IDs must be unique")
    require(all(SLUG.fullmatch(name) and name not in {"film", "pilot"} for name in names), "Invalid scene ID")
    declared = {path.parent.name for path in (ROOT / "scenes").glob("*/scene.json")}
    require(set(names) == declared, f"Scene directories and project order differ: {set(names) ^ declared}")
    cursor = 0
    scenes = []
    for name in names:
        scene = read_json(ROOT / "scenes" / name / "scene.json")
        require(scene["id"] == name and scene["title"].strip() and scene["brief"].strip(),
                f"{name}: expected matching ID, title and edit brief")
        start, end = scene["start_s"], scene["end_s"]
        require(type(start) is int and type(end) is int and start == cursor and end > start,
                f"{name}: expected a contiguous interval beginning at {cursor}s, got {start}..{end}")
        require(scene["owner"] in roles and scene["reviewer"] in roles and scene["owner"] != scene["reviewer"],
                f"{name}: choose two different student roles")
        require(scene["status"] in STAGES, f"{name}: invalid status")
        notes = scene["source_notes"]
        require(isinstance(notes, list) and all(isinstance(n, str) and n.strip() for n in notes),
                f"{name}: source_notes must be a list of non-empty evidence references")
        require(isinstance(scene["review_note"], str), f"{name}: review_note must be text")
        if scene["status"] == "approved":
            require(notes and scene["review_note"].strip(), f"{name}: approved requires evidence and review note")
        cursor = end
        scenes.append(scene)
    require(cursor == project["duration_s"] == 720, f"Expected the 12-minute cut, found {cursor}s")
    require(project["reference"] == "project/pilot.json", "Unknown reference location")
    pilot = read_json(ROOT / project["reference"])
    require(pilot["id"] == "pilot" and pilot["scope"] == "reference_only" and pilot["duration_s"] == 70
            and pilot["path"] == "local/renders/pilot-v2.mp4", "Unexpected reference scope, duration or filename")
    music = pilot["music"]
    c1, c2 = music["cues"]
    def ms(value):
        return round(value * 1000)
    for cue in (c1, c2):
        f0, f1, s0, s1 = [ms(cue[k]) for k in ("film_start_s", "film_end_s", "source_start_s", "source_end_s")]
        require(0 <= f0 < f1 <= 70000 and 0 <= s0 < s1 <= ms(music["source_duration_s"]) and f1-f0 == s1-s0,
                "Pilot source and film intervals must be valid and of equal duration")
    require(ms(c1["source_start_s"]) == ms(music["cut_s"]) and ms(c1["source_end_s"]) == ms(c2["source_end_s"])
            and ms(c1["source_end_s"]-c1["source_start_s"]) == 20000
            and ms(c1["source_start_s"]-c2["source_start_s"]) == 12000
            and ms(c2["film_start_s"]+12) == ms(music["reentry_s"]), "Pilot 20s/12s comparison changed")
    style = read_json(ROOT / "project/style.json")
    sources = read_json(ROOT / "project/sources.json")["sources"]
    require(style["frame_basis_px"] == [fmt["width"], fmt["height"]] and style["reference"] == project["reference"],
            "Style frame size and reference must match project output")
    require(all((ROOT / style[key]).is_file() for key in ("reference_frames", "guide")),
            "Missing style guide or reference frames")
    record = sources["group-recording"]
    require(record["path"] == music["path"] and record["performer"] == music["performer"]
            and abs(record["duration_s_approx"]-music["source_duration_s"]) < .1,
            "Pilot and source register disagree on the group recording")
    for source_id, source in sources.items():
        if "sha256" in source:
            require(re.fullmatch(r"[0-9a-f]{64}", source["sha256"]), f"{source_id}: invalid SHA-256")
    return project, scenes, pilot


def tool(name):
    value = os.environ.get("FILM_" + name.upper(), name)
    program = shutil.which(value)
    require(program, f"Install {name} or set FILM_{name.upper()} to its executable path")
    return program


def probe_file(path, seconds, fmt):
    require(path.is_file(), f"Missing media: {path}")
    data = subprocess.run([tool("ffprobe"), "-v", "error", "-count_frames", "-show_streams",
                           "-show_format", "-of", "json", str(path)], capture_output=True, text=True, check=True)
    meta = json.loads(data.stdout)
    streams = meta["streams"]
    require(len(streams) == 2 and sorted(s["codec_type"] for s in streams) == ["audio", "video"],
            f"{path.name}: expected exactly one video and one audio stream")
    video = next(s for s in streams if s["codec_type"] == "video")
    audio = next(s for s in streams if s["codec_type"] == "audio")
    for key, expected in {"codec_name": fmt["video_codec"], "pix_fmt": fmt["pixel_format"],
                          "width": fmt["width"], "height": fmt["height"]}.items():
        require(video.get(key) == expected, f"{path.name}: video {key} must be {expected}, got {video.get(key)}")
    fps = fmt["fps"]
    require(video.get("sample_aspect_ratio") in (None, "N/A", "1:1"), f"{path.name}: use square pixels")
    for key in ("avg_frame_rate", "r_frame_rate"):
        require(Fraction(video[key]) == fps, f"{path.name}: {key} must be {fps}")
    require(int(video["nb_read_frames"]) == seconds*fps, f"{path.name}: expected {seconds*fps} video frames")
    require(audio["codec_name"] == fmt["audio_codec"] and int(audio["sample_rate"]) == fmt["sample_rate"]
            and audio["channels"] == fmt["channels"], f"{path.name}: audio must be stereo AAC at {fmt['sample_rate']} Hz")
    for kind, stream in (("video", video), ("audio", audio)):
        require(abs(float(stream.get("start_time", 0))) <= 1/fps, f"{path.name}: unexpected {kind} start time")
        require(abs(float(stream["duration"])-seconds) <= 1/fps, f"{path.name}: {kind} duration must be {seconds}s")


def clip_path(project, scene):
    return ROOT / project["render_dir"] / (scene["id"] + ".mp4")


def assemble(project, scenes):
    pending = [s["id"] for s in scenes if s["status"] != "approved"]
    require(not pending, "Pending scene approvals: " + ", ".join(pending))
    clips = [clip_path(project, s) for s in scenes]
    fmt = project["delivery"]
    for scene, path in zip(scenes, clips):
        print("Checking", path.name, flush=True)
        probe_file(path, scene["end_s"]-scene["start_s"], fmt)
    # Decode each source before concatenation: individual AAC priming and slightly
    # different MP4 time bases must not accumulate into audible gaps or drift.
    cmd = [tool("ffmpeg"), "-hide_banner", "-v", "error", "-nostdin", "-y"]
    filters, labels = [], []
    for i, (scene, path) in enumerate(zip(scenes, clips)):
        cmd.extend(["-i", str(path)])
        samples = (scene["end_s"]-scene["start_s"])*fmt["sample_rate"]
        filters.extend([f"[{i}:v:0]setsar=1,setpts=PTS-STARTPTS[v{i}]",
                        f"[{i}:a:0]apad,atrim=end_sample={samples},asetpts=PTS-STARTPTS[a{i}]"])
        labels.append(f"[v{i}][a{i}]")
    filters.append("".join(labels)+f"concat=n={len(clips)}:v=1:a=1[v][a]")
    dest = ROOT / project["final"]
    dest.parent.mkdir(parents=True, exist_ok=True)
    handle, tmp_name = tempfile.mkstemp(prefix=".film-", suffix=".mp4", dir=dest.parent)
    os.close(handle)
    output = Path(tmp_name)
    try:
        cmd.extend(["-filter_complex", ";".join(filters), "-map", "[v]", "-map", "[a]",
                    "-c:v", "libx264", "-pix_fmt", fmt["pixel_format"], "-r", str(fmt["fps"]),
                    "-crf", "18", "-preset", "medium", "-c:a", "aac", "-b:a", "224k",
                    "-ar", str(fmt["sample_rate"]), "-ac", str(fmt["channels"]),
                    "-movflags", "+faststart", str(output)])
        subprocess.run(cmd, check=True)
        probe_file(output, project["duration_s"], fmt)
        os.replace(output, dest)
    finally:
        output.unlink(missing_ok=True)
    print("Created", dest)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    subs = parser.add_subparsers(dest="command", required=True)
    subs.add_parser("check", help="check scene metadata without requiring media")
    status = subs.add_parser("status", help="list coverage and local renders")
    status.add_argument("--json", action="store_true")
    verify = subs.add_parser("verify", help="check a rendered scene, pilot or full film")
    verify.add_argument("id", metavar="ID")
    subs.add_parser("assemble", help="preflight approved renders and create the film")
    args = parser.parse_args()
    project, scenes, pilot = load_project()
    print(__doc__, file=sys.stderr)
    if args.command == "check":
        print(f"OK: {len(scenes)} segments, {project['duration_s']} seconds, pilot excluded")
    elif args.command == "status":
        rows = [{key: s[key] for key in ("id","owner","reviewer","status","start_s","end_s")} |
                {"render": clip_path(project,s).relative_to(ROOT).as_posix(), "present": clip_path(project,s).is_file()}
                for s in scenes]
        if args.json:
            print(json.dumps(rows, ensure_ascii=True, indent=2))
        else:
            for row in rows:
                print("{id:10} {start_s:3}..{end_s:3}s  {owner}>{reviewer}  {status:9} {render}  present={present}".format(**row))
    elif args.command == "verify":
        items = {s["id"]:(clip_path(project,s), s["end_s"]-s["start_s"]) for s in scenes}
        items.update(pilot=(ROOT/pilot["path"],pilot["duration_s"]), film=(ROOT/project["final"],project["duration_s"]))
        require(args.id in items, "Known IDs: " + ", ".join(items))
        path, duration = items[args.id]
        probe_file(path, duration, project["delivery"])
        print(f"OK: {args.id}, {duration}s")
    else:
        assemble(project, scenes)


if __name__ == "__main__":
    try:
        main()
    except (OSError, KeyError, TypeError, ValueError, ZeroDivisionError, subprocess.CalledProcessError) as exc:
        print("ERROR:", exc, file=sys.stderr)
        if isinstance(exc, subprocess.CalledProcessError) and exc.stderr:
            print(exc.stderr.strip(), file=sys.stderr)
        sys.exit(1)
