#!/usr/bin/env python3
"""Developer packaging only. End users need none of Python/Node/R installed."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import argparse,urllib.request,hashlib,json,shutil,struct
p=argparse.ArgumentParser();p.add_argument('--runtime-cache',required=True);p.add_argument('--output',required=True);p.add_argument('--version',default='45.6.0');a=p.parse_args()
root=Path(__file__).resolve().parents[1];cache=Path(a.runtime_cache).resolve();out=Path(a.output).resolve();cache.mkdir(exist_ok=True,parents=True);out.mkdir(exist_ok=True,parents=True)
name=f'electron-v{a.version}-win32-x64.zip';url=f'https://github.com/electron/electron/releases/download/v{a.version}/'
for filename in [name,'SHASUMS256.txt']:
 dest=cache/filename
 if not dest.exists():urllib.request.urlretrieve(url+filename,dest)
checks={line.split()[-1].lstrip('*'):line.split()[0] for line in (cache/'SHASUMS256.txt').read_text().splitlines() if line.strip()};digest=hashlib.sha256((cache/name).read_bytes()).hexdigest();assert digest==checks[name],'Electron checksum mismatch'
web=root/'dist/app';assert (web/'index.html').is_file(),'Build the web app first'
stage=out/'Magrit_Stats_Portable_Windows_x64'
if stage.exists():raise SystemExit('Output directory already exists; choose a fresh output directory.')
stage.mkdir()
with ZipFile(cache/name) as z:
 for info in z.infolist():
  target=(stage/info.filename).resolve();assert target.is_relative_to(stage)
  z.extract(info,stage)
(stage/'electron.exe').rename(stage/'Magrit_Stats.exe')
if (stage/'electron_wer.dll').exists():(stage/'electron_wer.dll').rename(stage/'Magrit_Stats_wer.dll')
if (stage/'resources/default_app.asar').exists():(stage/'resources/default_app.asar').unlink()
app=stage/'resources/app';app.mkdir(parents=True,exist_ok=True)
for filename in ['main.cjs','routes.cjs','package.json','probe.html','probe-geoimport.js','LICENSE_geoimport.txt']:shutil.copy2(root/'electron-portable'/filename,app/filename)
# Compressed HTTP alternatives and developer launchers are unused by the internal protocol.
def ignore(folder,names):return [n for n in names if n.endswith(('.gz','.br','.pyc')) or n in {'serve.py','serve.mjs','Lancer_Magrit.bat','lancer-magrit.sh','__pycache__'}]
shutil.copytree(web,app/'web',ignore=ignore)
shutil.copytree(root/'stats-docs',app/'web/extension-documentation',dirs_exist_ok=True)
# Re-add the original manual after a fresh web compilation.
manual=root/'docs/.vitepress/dist'
if manual.is_dir():shutil.copytree(manual,app/'web/manual',dirs_exist_ok=True,ignore=ignore)
for filename in ['LICENSE','CITATION.cff','UPSTREAM_STATS.json']:shutil.copy2(root/filename,app/filename)
shutil.copy2(root/'electron-portable/LIRE_MOI_WINDOWS.txt',stage/'LIRE_MOI_WINDOWS.txt')
shutil.copy2(root/'electron-portable/RAPPORT_PORTABLE.md',stage/'RAPPORT_PORTABLE.md')
shutil.copy2(root/'electron-portable/README_PORTABLE.md',app/'README_PORTABLE.md')
shutil.copytree(root/'electron-portable/validation',stage/'validation')
shutil.copy2(root/'src/public/stats-demo.mjson',stage/'Projet_Demonstration.mjson')
exe=(stage/'Magrit_Stats.exe').read_bytes();assert exe[:2]==b'MZ';offset=int.from_bytes(exe[60:64],'little');assert exe[offset:offset+4]==b'PE\x00\x00';assert int.from_bytes(exe[offset+4:offset+6],'little')==0x8664
assert b'asInvoker' in exe and b'requireAdministrator' not in exe
record={'electron':a.version,'target':'win32-x64','runtime_source':url+name,'runtime_zip_sha256':digest,'executable_sha256':hashlib.sha256(exe).hexdigest(),'machine':'AMD64','requested_execution_level':'asInvoker','external_installation_required':False,'frontend_reused':'Magrit 2.4.2 + multivariate extension','native_windows_execution_tested':False,'packaged_bytes':sum(f.stat().st_size for f in stage.rglob('*') if f.is_file())}
(stage/'VALIDATION_PORTABLE.json').write_text(json.dumps(record,indent=2));(out/'portable-provenance.json').write_text(json.dumps(record,indent=2))
archive=out/'Magrit_Stats_Portable_Windows_x64.zip'
with ZipFile(archive,'w',ZIP_DEFLATED,compresslevel=6) as z:
 for f in sorted(stage.rglob('*')):
  if f.is_file():z.write(f,str(f.relative_to(out)))
with ZipFile(archive) as z:assert z.testzip() is None
print('ARCHIVE='+str(archive),flush=True);print('BYTES='+str(archive.stat().st_size),flush=True)
