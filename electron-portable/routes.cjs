'use strict';
const path = require('node:path');
const fs = require('node:fs');
const SCHEME = 'magrit';
const ORIGIN = 'magrit://app';
const CONTENT_TYPES = {
  '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.json':'application/json','.mjson':'application/json','.geojson':'application/geo+json',
  '.wasm':'application/wasm','.data':'application/octet-stream','.svg':'image/svg+xml',
  '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.ico':'image/x-icon',
  '.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8',
};
function resolveRequest(root, request) {
  const method=request.method || 'GET';
  if(method!=='GET' && method!=='HEAD')return {status:405};
  let url, pathname;
  try {url=new URL(request.url);pathname=decodeURIComponent(url.pathname);}catch{return {status:400};}
  if(url.protocol!==SCHEME+':' || url.hostname!=='app' || url.username || url.password || url.port)return {status:403};
  if(pathname.includes('\0') || pathname.includes('\\'))return {status:403};
  // Decode before testing traversal; do not allow alternate NTFS data streams.
  const parts=pathname.split('/');
  if(parts.some(p=>p==='..'||p.includes(':')))return {status:403};
  const absoluteRoot=path.resolve(root);
  let candidate=path.resolve(absoluteRoot,'.'+pathname);
  const inside=p=>{const relative=path.relative(absoluteRoot,p);return !relative.startsWith('..')&&!path.isAbsolute(relative);};
  if(!inside(candidate))return {status:403};
  try {
    if(fs.statSync(candidate).isDirectory())candidate=path.join(candidate,'index.html');
    const real=fs.realpathSync(candidate);
    if(!inside(real))return {status:403};
    const info=fs.statSync(real);
    if(!info.isFile())return {status:404};
    return {status:200,file:real,size:info.size,contentType:CONTENT_TYPES[path.extname(real).toLowerCase()]||'application/octet-stream',method};
  }catch{return {status:404};}
}
function pickProfile(appPath, fallbackPath) {
  for(const candidate of [path.join(appPath,'Donnees_utilisateur'),fallbackPath]) {
    try {
      fs.mkdirSync(candidate,{recursive:true});
      const marker=path.join(candidate,`.magrit-write-test-${process.pid}`);
      fs.writeFileSync(marker,'',{flag:'wx'});fs.unlinkSync(marker);
      fs.mkdirSync(path.join(candidate,'session'),{recursive:true});return candidate;
    }catch{/* Try the ordinary per-user data folder, never request elevation. */}
  }
  throw new Error('Aucun dossier utilisateur accessible en écriture.');
}
module.exports={SCHEME,ORIGIN,CONTENT_TYPES,resolveRequest,pickProfile};
