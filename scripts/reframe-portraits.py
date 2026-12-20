# Reframes every public/portraits/*.webp whose photo ends above the bottom of the frame (see portrait_reframe.py).
# Safe to run again: portraits that already fill the frame are left alone. Prints the people whose photo is too short.
#   .local/pv/bin/python scripts/reframe-portraits.py            changes the files
#   .local/pv/bin/python scripts/reframe-portraits.py --dry-run  only reports
import glob, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from portrait_reframe import reframe

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
dry = '--dry-run' in sys.argv
zoomed, short = [], []
for f in sorted(glob.glob(os.path.join(ROOT, 'public', 'portraits', '*.webp'))):
    pid = os.path.basename(f)[:-5]
    img, z, status = reframe(Image.open(f))
    if status == 'zoomed':
        zoomed.append((pid, z))
        if not dry:
            img.save(f, 'WEBP', quality=82, method=6)
    elif status == 'too-short':
        short.append((pid, z))
print(f'{len(zoomed)} reframed' + (' (dry run)' if dry else '') + f', {len(short)} too short to fix by cropping.')
for pid, z in short:
    print(f'  needs a better photo: {pid} (would need {z:.2f}x)')
