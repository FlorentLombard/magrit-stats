#!/usr/bin/env python3
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import shutil,hashlib,json
root=Path(__file__).resolve().parents[1];out=root.parent/'livrables';out.mkdir(exist_ok=True);web=root/'dist/app'
assert (web/'index.html').is_file(), 'Compile first'
shutil.copytree(root/'stats-docs',web/'extension-documentation',dirs_exist_ok=True)
shutil.copytree(root/'docs/.vitepress/dist',web/'manual',dirs_exist_ok=True)
for p in (root/'release-tools').iterdir():
 if p.is_file():shutil.copy2(p,web/p.name)
shutil.copy2(root/'LICENSE',web/'LICENSE.txt');shutil.copy2(root/'README_STATS.md',web/'LIRE_AVANT_UTILISATION.md');(web/'.nojekyll').touch()
(web/'demonstration.html').write_text('''<!doctype html><meta charset="utf-8"><title>Magrit · démonstration</title><p>Chargement du projet pédagogique…</p><script>location.replace('./?reload='+encodeURIComponent(new URL('stats-demo.mjson',location.href).href));</script>''')
def archive(target,base,paths):
 with ZipFile(target,'w',ZIP_DEFLATED,compresslevel=6) as z:
  for p in paths:
   if p.is_file() and not p.is_symlink():z.write(p,str(p.relative_to(base)))
 with ZipFile(target) as z:assert z.testzip() is None
 print(target.name,target.stat().st_size,flush=True)
source=[]
for p in root.rglob('*'):
 rel=p.relative_to(root)
 if any(x in rel.parts for x in ['node_modules','.git','dist','.cache','cache','coverage','__pycache__']):continue
 if p.is_file() and not p.is_symlink():source.append(p)
archive(out/'Magrit_Stats_Code_Source.zip',root,source)
archive(out/'Magrit_Stats_Application_Web.zip',web,web.rglob('*'))
archive(out/'Magrit_Stats_Documentation_Validation.zip',root,[* (root/'stats-docs').rglob('*'),*(root/'validation').rglob('*'),*(root/'scripts').rglob('*'),root/'README_STATS.md',root/'UPSTREAM_STATS.json'])
shutil.copy2(root/'src/public/stats-demo.mjson',out/'Magrit_Stats_Demonstration.mjson')
archive(out/'Magrit_Stats_Captures_Reelles.zip',root/'stats-captures',(root/'stats-captures').glob('*.jpg'))
shutil.copy2(root/'stats-captures/cercle-correlations.jpg',out/'Magrit_Stats_Capture_ACP.jpg')
checks={p.name:{'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in out.iterdir() if p.is_file() and p.name!='SHA256_Livraison.json'}
(out/'SHA256_Livraison.json').write_text(json.dumps(checks,indent=2))
