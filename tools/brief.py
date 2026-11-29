"""Emit an archived scene brief as UTF-8 JSON. For current film revisions, see cuts/two-waters-full/en/README.md."""
import argparse
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]


def read(relative):
    return json.loads((ROOT / relative).read_text(encoding="utf-8"))


def main():
    project = read("project/project.json")
    ids = project["segments"]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scene", choices=ids)
    scene_id = parser.parse_args().scene
    print(__doc__, file=sys.stderr)
    def manifest(key):
        return read(f"scenes/{key}/scene.json")
    i = ids.index(scene_id)
    neighbors = [manifest(key) for key in ids[max(0, i-1):i+2] if key != scene_id]
    brief = {
        "interface_version": 1,
        "scene": manifest(scene_id),
        "neighbors": [{k: item[k] for k in ("id", "owner", "start_s", "end_s")} for item in neighbors],
        "delivery": project["delivery"],
        "style": read("project/style.json"),
        "sources": read("project/sources.json")["sources"],
        "pilot": read(project["reference"]),
        "working_directory": f"scenes/{scene_id}/",
        "target_render": f"{project['render_dir']}/{scene_id}.mp4",
        "review_command": f"python tools/project.py verify {scene_id}",
        "handoff": ["scene_id", "source_id_and_range", "film_range", "heard", "interpretation", "changed_files", "commands_and_results", "open_questions"],
    }
    sys.stdout.reconfigure(encoding="utf-8")
    print(json.dumps(brief, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
