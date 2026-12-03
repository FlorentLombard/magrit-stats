import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,dirname,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
const root=resolve(process.argv[2]||dirname(fileURLToPath(import.meta.url))),port=Number(process.env.PORT||8765);
const types={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.mjson':'application/json','.geojson':'application/json','.svg':'image/svg+xml','.css':'text/css','.wasm':'application/wasm','.png':'image/png','.jpg':'image/jpeg','.woff':'font/woff','.woff2':'font/woff2'};
createServer(async(req,res)=>{try{const url=new URL(req.url,'http://127.0.0.1'),path=resolve(root,'.'+decodeURIComponent(url.pathname));if(path!==root&&!path.startsWith(root+sep)){res.writeHead(403);res.end();return;}const target=(await stat(path)).isDirectory()?resolve(path,'index.html'):path;const data=await readFile(target);res.writeHead(200,{'Content-Type':types[extname(target)]||'application/octet-stream','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp','Cache-Control':'no-cache'});res.end(req.method==='HEAD'?undefined:data);}catch{res.writeHead(404);res.end('Not found');}}).listen(port,'127.0.0.1',()=>{const url=`http://127.0.0.1:${port}/`;console.log('Magrit : '+url);if(process.platform==='win32')spawn('cmd',['/c','start','',url]);else spawn(process.platform==='darwin'?'open':'xdg-open',[url],{stdio:'ignore'}).on('error',()=>{});});
