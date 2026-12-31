"""Build-time quality guard. Never recompress or alter supplied artwork/media."""
import argparse,hashlib,json
from pathlib import Path
from collections import Counter

def verify(root,manifest):
    assets=json.loads(manifest.read_text(encoding='utf-8'))
    for relative,entry in assets.items():
        p=root/relative
        if not p.is_file():
            raise ValueError('Native asset missing: '+relative)
        data=p.read_bytes()
        if len(data)!=entry['bytes'] or hashlib.sha256(data).hexdigest()!=entry['sha256']:
            raise ValueError('Native asset changed: '+relative)
    masks=list((root/'assets/aura_text_masks').glob('*.png'))
    if len(masks)!=59:raise ValueError('Expected exactly the 59 approved AuraText display masks')
    actual={p.relative_to(root).as_posix() for p in (root/'assets').rglob('*') if p.is_file()}
    extra=actual-set(assets)-{p.relative_to(root).as_posix() for p in masks}
    if extra:raise ValueError('Untracked source asset(s): '+', '.join(sorted(extra)))
    data=json.loads((root/'data.js').read_text(encoding='utf-8').strip().removeprefix('globalThis.HOTLIS_DATA=').rstrip(';'))
    active=[a for a in data['auras'] if a.get('art')]
    if len(active)!=320 or len(data['auras'])!=361:raise ValueError('Unexpected Aura catalogue size (361 including winter event; 320 native AuraText)')
    if any(a['art'] not in assets for a in active):raise ValueError('Unverified active AuraText')
    size=sum(p.stat().st_size for p in root.rglob('*') if p.is_file())
    if size>1_000_000_000:raise ValueError(f'GitHub Pages 1 GB maximum exceeded: {size} bytes')
    print(f'Native quality verified: {len(assets)} unmodified files, {len(active)} active AuraText, {len(masks)} approved masks; published site {size:,} bytes (<1 GB).')
    print('Original assets by category:',dict(Counter(p.split('/')[1] for p in assets)))
    return size
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path,required=True)
    parser.add_argument('--manifest',type=Path,default=Path('native_assets.json'))
    args=parser.parse_args()
    verify(args.root,args.manifest)
