"""Convert pre-existing Bot display masks into isolated Web CSS mask assets.

Only the exact source bytes to which the old Bot mask applies are eligible.
All original assets remain byte-identical. No colors are inferred or erased.
"""
import argparse
import base64
import hashlib
import json
import re
import struct
import zlib
from pathlib import Path

MARKER = '/* HOTLIS AURATEXT GENERATED MASKS */'
PATH_RE = re.compile(r'assets/titles/[a-z0-9_]+\.png\Z')

def chunk(kind, data):
    return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data) & 0xffffffff)

def mask_png(w, h, alpha):
    # RGB channels are opaque white. Only the previously defined alpha layer varies.
    payload = b''.join(b'\0' + b''.join(bytes((255, 255, 255, a)) for a in alpha[y*w:(y+1)*w]) for y in range(h))
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR',struct.pack('>2I5B',w,h,8,6,0,0,0)) + chunk(b'IDAT',zlib.compress(payload,9)) + chunk(b'IEND',b'')

def prepare(root, manifest):
    rules = json.loads(manifest.read_text(encoding='utf-8'))
    css_path = root/'style.css'
    css = css_path.read_text(encoding='utf-8').split(MARKER,1)[0].rstrip()
    ready = []
    for src, info in sorted(rules.items()):
        if not PATH_RE.fullmatch(src):
            raise ValueError('Only exact AuraText paths permitted: '+src)
        p = root/src
        data = p.read_bytes()
        if hashlib.sha256(data).hexdigest() != info['sha256']:
            raise ValueError('AuraText source changed; old mask refused: '+src)
        w,h = info['width'],info['height']
        if data[:8] != b'\x89PNG\r\n\x1a\n' or struct.unpack('>2I',data[16:24]) != (w,h):
            raise ValueError('Unexpected source size: '+src)
        alpha = zlib.decompress(base64.b64decode(info['alpha'],validate=True))
        if len(alpha) != w*h or not any(alpha):
            raise ValueError('Invalid original alpha mask: '+src)
        target = 'assets/aura_text_masks/'+p.stem+'.png'
        ready.append((src,target,mask_png(w,h,alpha)))
    # No output is written until every rule has passed the source hash gate.
    css += '\n\n'+MARKER+'\n'
    selectors = []
    for src,target,png in ready:
        out=root/target
        out.parent.mkdir(parents=True,exist_ok=True)
        out.write_bytes(png)
        selector='img[src="'+src+'"]'
        selectors.append(selector)
        css += selector+'{-webkit-mask-image:url("'+target+'");mask-image:url("'+target+'");-webkit-mask-size:contain;mask-size:contain;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:center;mask-position:center;mask-mode:alpha;}\n'
    # The compact roll result uses existing left-aligned object content.
    if selectors:
        css += ',\n'.join('.roll-result-small .result-title '+s for s in selectors)+'{-webkit-mask-position:left center;mask-position:left center;}\n'
    css_path.write_text(css, encoding='utf-8')
    print(f'AuraText: {len(ready)} hash-pinned legacy display masks; original assets unchanged.')
    return len(ready)

if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path,required=True)
    parser.add_argument('--manifest',type=Path,default=Path('aura_text_masks.json'))
    args=parser.parse_args()
    prepare(args.root,args.manifest)
