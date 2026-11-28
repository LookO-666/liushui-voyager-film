"""Exercise the same preflight and assembly pipeline on a 3-second generated fixture."""
from pathlib import Path
import subprocess
import tempfile

import project


def main():
    config, _, _ = project.load_project()
    config["delivery"].update(width=128, height=72)
    config["duration_s"] = 3
    scenes = []
    scratch = project.ROOT / "local"
    scratch.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="test-", dir=scratch) as tmp:
        project.ROOT = Path(tmp)
        (project.ROOT / config["render_dir"]).mkdir(parents=True)
        for name, start, end, color, pitch in (("one", 0, 1, "navy", 440), ("two", 1, 3, "teal", 660)):
            scene = dict(id=name, start_s=start, end_s=end, status="approved")
            scenes.append(scene)
            subprocess.run([project.tool("ffmpeg"), "-hide_banner", "-loglevel", "error", "-nostdin",
                            "-f", "lavfi", "-i", f"color=c={color}:size=128x72:rate=24",
                            "-f", "lavfi", "-i", f"sine=frequency={pitch}:sample_rate=48000",
                            "-t", str(end-start), "-pix_fmt", "yuv420p", "-c:v", "libx264",
                            "-c:a", "aac", "-ac", "2", str(project.clip_path(config, scene))], check=True)
        project.assemble(config, scenes)
        try:
            project.probe_file(project.ROOT/config["final"], 4, config["delivery"])
        except ValueError as exc:
            assert "frames" in str(exc), exc
        else:
            raise AssertionError("Preflight accepted an incorrectly timed cut")
    print("Media smoke test passed")


if __name__ == "__main__":
    main()
