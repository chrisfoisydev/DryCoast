"""Turns a raw clip into a web clip: silent, short, small, with a still for people who turn motion off.
Run: python3 tools/film.py <slot> <file> [start seconds] [length seconds]     (needs ffmpeg)
Slots: see `films` in src/data.mjs. Then run the build; the clip replaces its placeholder by itself."""
import re, subprocess, sys
from pathlib import Path

R = Path(__file__).resolve().parent.parent
SLOTS = re.findall(r"id: '((?:phx|sc)-[a-z]+)'", (R / 'src/data.mjs').read_text())
if len(sys.argv) < 3 or sys.argv[1] not in SLOTS: sys.exit(f'Usage: film.py <slot> <file> [start] [length]\nSlots: {", ".join(SLOTS)}')
slot, src, start, length = sys.argv[1], sys.argv[2], *(sys.argv[3:] + ['0', '6'][len(sys.argv) - 3:])[:2]
size = 1080 if slot.endswith('hero') else 720
out = R / 'src/film'; out.mkdir(exist_ok=True)
fit = f"scale='if(gt(iw,ih),-2,{size})':'if(gt(iw,ih),{size},-2)',fps=30"
ff = ['ffmpeg', '-y', '-loglevel', 'error', '-ss', start]
subprocess.run([*ff, '-t', length, '-i', src, '-an', '-vf', fit, '-c:v', 'libx264', '-crf', '27', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-map_metadata', '-1', str(out / f'{slot}.mp4')], check=True)
subprocess.run([*ff, '-i', src, '-frames:v', '1', '-vf', fit, '-c:v', 'libwebp', '-quality', '80', '-map_metadata', '-1', str(out / f'{slot}.webp')], check=True)
mb = (out / f'{slot}.mp4').stat().st_size / 1e6
print(f'{slot}: {mb:.1f} MB' + ('. Heavy for a phone: try a shorter length' if mb > (4 if size == 1080 else 2) else ''))
