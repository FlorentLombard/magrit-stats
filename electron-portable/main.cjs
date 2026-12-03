'use strict';
const {app,BrowserWindow,Menu,dialog,protocol,net,shell,session}=require('electron');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {SCHEME,ORIGIN,resolveRequest,pickProfile}=require('./routes.cjs');
const webRoot=path.join(__dirname,'web');
const renderTest=process.argv.includes('--portable-renderer-test');
const selfTest=renderTest || process.argv.includes('--portable-transport-test');
const testReport=process.env.MAGRIT_PORTABLE_TEST_REPORT;
app.setName('Magrit Stats Portable');
protocol.registerSchemesAsPrivileged([{scheme:SCHEME,privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true,allowServiceWorkers:true,codeCache:true}}]);
if(process.platform==='linux')app.commandLine.appendSwitch('gtk-version','3');
let profile;
try {
  const exeDir=app.isPackaged?path.dirname(process.execPath):path.resolve(__dirname,'../..');
  const fallback=path.join(app.getPath('appData'),'Magrit-Stats-Portable');
  profile=pickProfile(exeDir,fallback);
  app.setPath('userData',profile);app.setPath('sessionData',path.join(profile,'session'));
}catch(error){app.whenReady().then(()=>{dialog.showErrorBox('Magrit',String(error.message));app.exit(1);});}
const commonHeaders={
  'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp',
  'Cross-Origin-Resource-Policy':'same-origin','Cache-Control':'no-cache',
  // Magrit uses runtime-generated SQL and GDAL/WASM, hence eval/inline compatibility.
  'Content-Security-Policy':"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https: http:; font-src 'self' data:; connect-src 'self' data: blob: https: http:; worker-src 'self' blob: data:; object-src 'none'; base-uri 'self'; frame-src 'self' blob:;",
};
function localUrl(url){try{const u=new URL(url);return u.protocol===SCHEME+':'&&u.hostname==='app'&&!u.username&&!u.password&&!u.port;}catch{return false;}}
function windowOptions(){return {width:1400,height:950,minWidth:900,minHeight:650,show:false,backgroundColor:'#ffffff',autoHideMenuBar:false,title:'Magrit – Analyse multivariée',webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,webviewTag:false,spellcheck:false}};}
let mainWindow,closing=false;
function protectWindow(win){
  win.webContents.setWindowOpenHandler(({url})=>{
    if(localUrl(url)){const child=new BrowserWindow({...windowOptions(),parent:mainWindow});protectWindow(child);child.once('ready-to-show',()=>child.show());child.loadURL(url);}
    else if(/^https:\/\//i.test(url))shell.openExternal(url);
    return {action:'deny'};
  });
  win.webContents.on('will-navigate',(event,url)=>{if(!localUrl(url)){event.preventDefault();if(/^https:\/\//i.test(url))shell.openExternal(url);}});
}
async function openDemo(){
  const response=await dialog.showMessageBox(mainWindow,{type:'question',title:'Projet pédagogique',message:'Ouvrir le projet de démonstration ?',detail:'Enregistrez votre projet en cours avant de le remplacer.',buttons:['Annuler','Ouvrir'],defaultId:0,cancelId:0});
  if(response.response===1)await mainWindow.loadURL(`${ORIGIN}/?reload=${encodeURIComponent(ORIGIN+'/stats-demo.mjson')}`);
}
async function runTransportTest(){
  const files=['/index.html','/stats-demo.mjson','/dataset/stats_demo.geojson'];
  const assets=fs.readdirSync(path.join(webRoot,'assets'));
  files.push('/assets/'+assets.find(n=>n.endsWith('.wasm')),'/assets/'+assets.find(n=>/^worker-.*\.js$/.test(n)));
  const results=[];
  for(const name of files){const response=await net.fetch(ORIGIN+name);const bytes=await response.arrayBuffer();results.push({name,status:response.status,contentType:response.headers.get('content-type'),bytes:bytes.byteLength});if(response.status!==200||!bytes.byteLength)throw new Error('Ressource indisponible : '+name);}
  const absent=await net.fetch(ORIGIN+'/absent-file');if(absent.status!==404)throw new Error('Missing file was not rejected');
  const report={platform:process.platform,electron:process.versions.electron,profile,transport:results,missingStatus:absent.status};
  return report;
}
app.whenReady().then(async()=>{
  if(!profile)return;
  protocol.handle(SCHEME,async request=>{
    if(selfTest && request.url===ORIGIN+'/__portable_geoimport.js'){
      return new Response(fs.readFileSync(path.join(__dirname,'probe-geoimport.js')),{headers:{...commonHeaders,'Content-Type':'text/javascript; charset=utf-8'}});
    }
    if(selfTest && request.url===ORIGIN+'/__portable_probe.html'){
      const files=fs.readdirSync(path.join(webRoot,'assets'));
      const worker=files.find(n=>/^worker-.*\.js$/.test(n));
      const wasm=files.find(n=>/^gdal3WebAssembly-.*\.wasm$/.test(n));
      const html=fs.readFileSync(path.join(__dirname,'probe.html'),'utf8').replace('__WORKER_URL__',ORIGIN+'/assets/'+worker).replaceAll('__WASM_URL__','/assets/'+wasm).replace('__GDAL_JS__',ORIGIN+'/assets/'+files.find(n=>/^gdal3-.*\.js$/.test(n))).replace('__GDAL_DATA__','/assets/'+files.find(n=>/^gdal3WebAssembly-.*\.data$/.test(n)));
      return new Response(html,{headers:{...commonHeaders,'Content-Type':'text/html; charset=utf-8'}});
    }
    const found=resolveRequest(webRoot,request);
    if(found.status!==200)return new Response('Ressource indisponible',{status:found.status,headers:commonHeaders});
    const response=await net.fetch(pathToFileURL(found.file).toString());
    return new Response(found.method==='HEAD'?null:response.body,{status:200,headers:{...commonHeaders,'Content-Type':found.contentType,'Content-Length':String(found.size)}});
  });
  session.defaultSession.setPermissionRequestHandler((contents,permission,callback)=>{
    callback(permission==='clipboard-sanitized-write' && !!contents && localUrl(contents.getURL()));
  });
  if(selfTest){
    try{
      const report=await runTransportTest();
      if(renderTest){
        const probe=new BrowserWindow({...windowOptions(),show:false,webPreferences:{...windowOptions().webPreferences,offscreen:true}});
        probe.webContents.on('console-message',event=>process.stderr.write('RENDERER '+JSON.stringify({message:event.message,level:event.level,source:event.sourceId,line:event.lineNumber})+'\n'));
        await probe.loadURL(ORIGIN+'/__portable_probe.html');
        report.renderer=await Promise.race([probe.webContents.executeJavaScript('window.__portableTest'),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Renderer integration test timeout')),35000))]);
        probe.destroy();
        const application=new BrowserWindow({...windowOptions(),show:false,webPreferences:{...windowOptions().webPreferences,offscreen:true}});
        const errors=[];
        application.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
        application.webContents.on('render-process-gone',(_event,details)=>errors.push('Renderer stopped: '+details.reason));
        await application.loadURL(ORIGIN+'/?reload='+encodeURIComponent(ORIGIN+'/stats-demo.mjson'));
        await new Promise(resolve=>setTimeout(resolve,8000));
        report.applicationLoad={topLevelLoadCompleted:true,waitMilliseconds:8000,rendererErrors:errors};
        application.destroy();
        if(errors.length)throw new Error('Application startup errors: '+errors.join(' | '));
      }
      if(testReport)fs.writeFileSync(testReport,JSON.stringify(report,null,2));
      process.stdout.write(JSON.stringify(report)+'\n');app.exit(0);
    }catch(error){if(testReport)fs.writeFileSync(testReport,JSON.stringify({error:error.stack},null,2));process.stderr.write(String(error.stack)+'\n');app.exit(1);}
    return;
  }
  mainWindow=new BrowserWindow(windowOptions());protectWindow(mainWindow);
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {label:'Fichier',submenu:[{label:'Projet de démonstration',click:openDemo},{type:'separator'},{label:'Quitter',click:()=>mainWindow.close()}]},
    {label:'Édition',submenu:[{role:'undo',label:'Annuler'},{role:'redo',label:'Rétablir'},{type:'separator'},{role:'cut',label:'Couper'},{role:'copy',label:'Copier'},{role:'paste',label:'Coller'},{role:'selectAll',label:'Tout sélectionner'}]},
    {label:'Affichage',submenu:[{role:'resetZoom',label:'Taille normale'},{role:'zoomIn',label:'Agrandir l’interface'},{role:'zoomOut',label:'Réduire l’interface'},{role:'togglefullscreen',label:'Plein écran'}]},
    {label:'Aide',submenu:[{label:'Manuel de Magrit',click:()=>{const child=new BrowserWindow({...windowOptions(),parent:mainWindow});protectWindow(child);child.once('ready-to-show',()=>child.show());child.loadURL(ORIGIN+'/manual/documentation.html');}},{label:'À propos de la version portable',click:()=>dialog.showMessageBox(mainWindow,{title:'Magrit – Analyse multivariée',message:'Version dérivée de Magrit / CNRS – RIATE, GPL v3 ou ultérieure.',detail:'Version portable autonome. Aucun Python ni Node.js externe requis. Les composants nécessaires sont inclus.\n\nLes données et traitements restent sur cet ordinateur.'})}]},
  ]));
  mainWindow.once('ready-to-show',()=>{mainWindow.maximize();mainWindow.show();});
  mainWindow.on('close',async event=>{
    if(closing)return;event.preventDefault();
    const result=await dialog.showMessageBox(mainWindow,{type:'question',title:'Fermer Magrit',message:'Avez-vous enregistré votre projet ?',detail:'Utilisez le bouton d’enregistrement de Magrit pour conserver vos analyses.',buttons:['Annuler','Quitter'],defaultId:0,cancelId:0});
    if(result.response===1){closing=true;mainWindow.destroy();}
  });
  await mainWindow.loadURL(ORIGIN+'/');
}).catch(error=>{dialog.showErrorBox('Magrit – démarrage impossible',String(error.stack||error));app.exit(1);});
app.on('window-all-closed',()=>{if(!selfTest)app.quit();});
