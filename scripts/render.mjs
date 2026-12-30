#!/usr/bin/env node
// 用法：node render.mjs <report.html> [-o 输出目录] [--serve]
// 依赖：Node 22+ 与任一 Chromium 内核浏览器。首次运行会下载两款开源字体（约 75 MB）到缓存目录。
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import os from 'node:os'
import {createHash} from 'node:crypto';import {spawn} from 'node:child_process';import {fileURLToPath} from 'node:url'
const SKILL=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const CACHE=process.env.LNR_FONT_DIR||path.join(os.homedir(),'.cache/lecture-note-report/fonts')
const GH='https://github.com/',WK=GH+'lxgw/LxgwWenKai/releases/download/v1.530/'
const FONTS={
  'Huiwenmincho-improved.ttf':[GH+'bosswnx/huiwenmincho-improved/releases/download/20241203/Huiwenmincho-improved.ttf','90bb5b835fd5841a46fa8fca4fe1c82aeb4b9c02be15eadc3effc60dad4fef58'],
  'LXGWWenKai-Regular.ttf':[WK+'LXGWWenKai-Regular.ttf','2d73eea94ad808999d90c0000c239a84a33b09d4bc6ab6c5b8bbf1eda8a7fc8b'],
  'LXGWWenKai-Medium.ttf':[WK+'LXGWWenKai-Medium.ttf','f4b8a34d1f838fe411540cb7c97b1c384ac9738a876c4104500bc42508b2312a']}
const die=m=>{console.error('错误：'+m);process.exit(1)}
const args=process.argv.slice(2),serve=args.includes('--serve'),oi=args.findIndex(a=>a==='-o'),out0=oi>=0?args[oi+1]:null
const input=args.find((a,i)=>!a.startsWith('-')&&(oi<0||i!==oi+1));if(!input||(oi>=0&&!out0))die('用法：node render.mjs <report.html> [-o 输出目录] [--serve]')
const file=path.resolve(input);if(!fs.existsSync(file))die('找不到 '+file)
const root=path.dirname(file),out=path.resolve(out0||path.join(root,'out')),sha=b=>createHash('sha256').update(b).digest('hex')

fs.mkdirSync(CACHE,{recursive:true})
await Promise.all(Object.entries(FONTS).map(async([n,[url,h]])=>{const p=path.join(CACHE,n)
  if(fs.existsSync(p)&&sha(fs.readFileSync(p))===h)return
  console.log('下载字体 '+n);const r=await fetch(url).catch(e=>die(`${n} 下载失败（${e.message}），可手动放到 ${CACHE}`));if(!r.ok)die(`${n} 下载失败 HTTP ${r.status}`)
  const b=Buffer.from(await r.arrayBuffer());if(sha(b)!==h)die(n+' 校验和不符，已丢弃')
  fs.writeFileSync(p+'.part',b);fs.renameSync(p+'.part',p)}))

const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ttf':'font/ttf'}
const srv=http.createServer((q,s)=>{let u;try{u=decodeURIComponent(q.url.split('?')[0])}catch{s.writeHead(400).end();return}
  const [b,r]=u.startsWith('/_lnr/')?[path.join(SKILL,'template'),u.slice(6)]:u.startsWith('/_fonts/')?[CACHE,u.slice(8)]:[root,u.slice(1)]
  const p=path.resolve(b,r);if(!p.startsWith(b+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){s.writeHead(404).end();return}
  s.writeHead(200,{'content-type':mime[path.extname(p).toLowerCase()]||'application/octet-stream'});fs.createReadStream(p).pipe(s)})
await new Promise(r=>srv.listen(0,'127.0.0.1',r))
const url=`http://127.0.0.1:${srv.address().port}/${encodeURIComponent(path.basename(file))}`
if(serve)console.log('预览：'+url+'  （Ctrl+C 结束）');else process.exit(await shoot())

async function shoot(){
  const A='/Applications/',c=[process.env.CHROME_PATH,A+'Google Chrome.app/Contents/MacOS/Google Chrome',A+'Chromium.app/Contents/MacOS/Chromium',A+'Microsoft Edge.app/Contents/MacOS/Microsoft Edge',A+'Brave Browser.app/Contents/MacOS/Brave Browser',A+'ego lite.app/Contents/MacOS/ego lite','/usr/bin/google-chrome','/usr/bin/chromium','C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>p&&fs.existsSync(p))
  if(!c)die('没找到 Chromium 内核浏览器，用 CHROME_PATH 指定')
  const prof=fs.mkdtempSync(path.join(os.tmpdir(),'lnr-')),br=spawn(c,['--headless=new','--remote-debugging-port=0','--user-data-dir='+prof,'--no-first-run','--no-default-browser-check','--hide-scrollbars','--force-device-scale-factor=2','about:blank'],{stdio:'ignore'})
  let ws;try{
    const pf=path.join(prof,'DevToolsActivePort'),until=async(f,ms,m)=>{const t=Date.now();for(;;){const v=await f();if(v)return v;if(Date.now()-t>ms)throw Error(m);await new Promise(r=>setTimeout(r,100))}}
    const port=await until(()=>fs.existsSync(pf)&&fs.readFileSync(pf,'utf8').split('\n')[0],20000,'浏览器没有启动')
    const tab=await until(async()=>(await(await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t=>t.type==='page'),10000,'浏览器没有打开页面')
    ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=()=>j(Error('连不上浏览器'))})
    let id=0;const wait=new Map,errs=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.exception?.description||'脚本错误');const w=wait.get(m.id);if(w){wait.delete(m.id);m.error?w[1](Error(m.error.message)):w[0](m.result)}}
    const send=(method,params={})=>new Promise((r,j)=>{wait.set(++id,[r,j]);ws.send(JSON.stringify({id,method,params}))})
    const ev=async x=>(await send('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true})).result.value
    await send('Runtime.enable');await send('Page.enable')
    await send('Emulation.setDeviceMetricsOverride',{width:900,height:1200,deviceScaleFactor:0,mobile:false})
    await send('Page.navigate',{url})
    await until(async()=>{if(errs.length)throw Error(errs[0]);return ev('document.readyState==="complete"&&window.__lnrReady===true')},30000,'页面没有加载完，检查是否引用了 /_lnr/report.js')
    const bad=await ev(`(async()=>{await document.fonts.ready;return [...document.fonts].filter(f=>f.status==='error').map(f=>f.family).concat([...document.images].filter(i=>!i.naturalWidth).map(i=>i.src))})()`)
    if(bad.length)throw Error('字体或图片没加载：'+bad.join('、'))
    const n=await ev('document.querySelectorAll(".page").length'),warn=await ev('window.__lnrCheck()')
    fs.mkdirSync(out,{recursive:true})
    for(let i=0;i<n;i++){const {data}=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:i*1200,width:900,height:1200,scale:1}})
      const b=Buffer.from(data,'base64'),w=b.readUInt32BE(16),h=b.readUInt32BE(20),p=path.join(out,`page-${String(i+1).padStart(2,'0')}.png`);if(w!==1800||h!==2400)throw Error(`尺寸不对 ${w}×${h}`)
      fs.writeFileSync(p,b);console.log(`${p}  ${w}×${h}`)}
    // 分享页：各页压成 WebP 嵌进一个 HTML，alt 带全文，供 foldrender publish 使用（单页上限 5 MB）
    const meta=await ev(`({title:document.title,lang:document.documentElement.lang||'zh-CN',text:[...document.querySelectorAll('.page')].map(p=>p.innerText.replace(/\\s+/g,' ').trim())})`)
    const esc=t=>t.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));let html
    for(const quality of [92,82,70,55]){const im=[]
      for(let i=0;i<n;i++)im.push((await send('Page.captureScreenshot',{format:'webp',quality,captureBeyondViewport:true,clip:{x:0,y:i*1200,width:900,height:1200,scale:1}})).data)
      html=`<!doctype html><html lang="${esc(meta.lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(meta.title)}</title><style>body{margin:0;background:#e9e9e7}main{max-width:900px;margin:0 auto;padding:16px 0;display:grid;gap:16px}img{display:block;width:100%;height:auto;aspect-ratio:3/4}@media(max-width:900px){main{padding:0;gap:8px}}</style></head><body><main>${im.map((d,i)=>`<img id="page-${i+1}" width="1800" height="2400" src="data:image/webp;base64,${d}" alt="${esc(meta.text[i])}">`).join('\n')}</main></body></html>`
      if(Buffer.byteLength(html)<4.8e6)break}
    const share=path.join(out,'share.html');fs.writeFileSync(share,html);const mb=Buffer.byteLength(html)/1e6;console.log(`${share}  ${mb.toFixed(1)} MB`)
    if(mb>=4.8)warn.push('share.html 接近或超过 FoldRender 的 5 MB 上限，请拆成两份报告')
    warn.forEach(m=>console.error('排版警告 '+m));return warn.length?2:0
  }catch(e){console.error('错误：'+e.message);return 1}
  finally{ws?.close();const gone=new Promise(r=>br.once('exit',r));br.kill();await Promise.race([gone,new Promise(r=>setTimeout(r,5000))]);fs.rmSync(prof,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
}
