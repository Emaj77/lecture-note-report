// 自动部分：页码、页眉页脚、章节/图/表编号、目录页码、图表、插画。内容只写在 HTML 里。
(() => {
const $=(s,r=document)=>[...r.querySelectorAll(s)], el=(t,c,h)=>{const e=document.createElement(t);e.className=c;e.innerHTML=h;return e}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
const d=document.body.dataset, pages=$('.page'), N=pages.length
let ch=0
pages.forEach((p,i)=>{
  const cover=p.classList.contains('cover'); if(!cover)ch++
  const num=`${i+1} / ${N}`, c=cover?0:ch
  if(!cover){
    p.prepend(el('div','head',`<span>${esc(d.report||'')}</span><span>${num}</span>`))
    const h=p.querySelector('h1'); h.innerHTML=`<span class="no">${c}</span><span>${h.innerHTML}</span>`
    p.dataset.label=c
    $('h2',p).forEach((x,k)=>{x.dataset.label=`${c}.${k+1}`;x.innerHTML=`<span class="no">${c}.${k+1}</span>${x.innerHTML}`})
  }
  p.append(el('div','foot',`<span>${esc(d.author||'')}</span><span>${cover?num:`第 ${c} 章 · ${esc(p.dataset.short||'')}`}</span>`))
  let f=0,t=0
  $('.cap',p).forEach(x=>{const tb=x.dataset.kind==='table';x.innerHTML=`<b>${tb?'表':'图'} ${c}.${tb?++t:++f}</b>${x.innerHTML}`})
})
$('.toc a').forEach(a=>{
  const t=document.querySelector(a.getAttribute('href')); if(!t)throw Error('目录指向不存在的锚点 '+a.getAttribute('href'))
  a.prepend(el('span','n',t.dataset.label)); a.querySelector('b').after(el('span','p',pages.indexOf(t.closest('.page'))+1))
})

// ---- 图表 ----
const K='#141414',Y='#ffe45c',tones={ink:K,dark:'#4a4a4a',mid:'#5e5e5e',light:'#a8a8a8',hl:Y,white:'#fff'}
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.s||10.8}" text-anchor="${o.a||'start'}" ${o.halo?'stroke="#fff" stroke-width="4" paint-order="stroke"':''} ${o.b?'font-weight="700"':''} style="fill:${o.c||K}">${esc(s)}</text>`
const L=(a,b,c,e,o='')=>`<line x1="${a}" y1="${b}" x2="${c}" y2="${e}" stroke="${K}" ${o}/>`
const R=(x,y,w,h,t)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${tones[t]||t}" ${t==='hl'||t==='white'?`stroke="${K}"`:''}/>`
const grid='style="stroke:#ddd" stroke-dasharray="3 3"'
const svg=(w,h,b)=>`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${b}</svg>`
const C={
  // 散点 + 前沿虚线。points:[{x,y,name,sub,main,dx,dy,a}]；zones:[{x0,x1,y0,y1,label,tone}]；log 控制横轴
  scatter(o,w){
    const h=o.height||300,l=57,r=w-27,t=25,b=h-35,f=o.log?Math.log:v=>v,[x0,x1]=o.xDomain.map(f)
    const X=v=>l+(f(v)-x0)/(x1-x0)*(r-l),Yy=v=>b-v/o.yMax*(b-t);let s=''
    for(const z of o.zones||[]){const a=X(z.x0),c=X(z.x1),u=Yy(z.y1),v=Yy(z.y0||0),hl=z.tone==='hl'
      s+=`<rect x="${a}" y="${u}" width="${c-a}" height="${v-u}" fill="${hl?'#ffed8f':'#f4f4f2'}"/>`+T(hl?c-18:a+14,u+18,z.label,{a:hl?'end':'start',b:hl,c:hl?K:'#555',s:10.5})}
    for(let v=0;v<=o.yMax;v+=o.yStep){if(v)s+=L(l,Yy(v),r,Yy(v),grid);s+=T(l-9,Yy(v)+3.5,v+(o.unit||''),{a:'end',s:10,c:'#444'})}
    s+=L(l,t-7,l,b,'stroke-width="1.2"')+L(l,b,r,b,'stroke-width="1.2"')
    s+=T(l+9,t-15,'↑ '+o.yLabel,{b:1,s:10.8})+T(r,h-1,o.xLabel+' →',{b:1,a:'end',s:10.5})
    const m=o.points.filter(p=>p.main).sort((a,b)=>a.x-b.x)
    s+=`<polyline points="${m.map(p=>X(p.x)+','+Yy(p.y))}" fill="none" stroke="${K}" stroke-width="1.1" stroke-dasharray="4 3"/>`
    for(const p of o.points){const x=X(p.x),y=Yy(p.y),A=p.a||'start',tx=x+(p.dx??0),ty=y+(p.dy??-27)
      s+=`<circle cx="${x}" cy="${y}" r="${p.main?6.5:5}" fill="${p.main?K:'#fff'}" stroke="${K}" stroke-width="1.6"/>`
      s+=T(tx,ty,p.name,{b:p.main,a:A,s:11,c:p.main?K:'#444'})+(p.sub?T(tx,ty+15,p.sub,{a:A,s:9.8,c:'#555'}):'')}
    for(const v of o.xTicks)s+=T(X(v.at),b+18,v.label,{a:'middle',s:10,c:'#444'})
    return svg(w,h,s)},
  // 横向条形。rows:[{name,value,label,tone,bold}]
  hbar(o,w){
    const l=o.labelWidth||141,r=w-21,n=o.rows.length,ph=31.5,b=8+n*ph,X=v=>l+v/o.max*(r-l);let s=''
    for(let v=0;v<=o.max;v+=o.step){if(v)s+=L(X(v),0,X(v),b,grid);s+=T(X(v),b+17,v+(o.unit||''),{a:'middle',s:9.5,c:'#555'})}
    o.rows.forEach((q,i)=>{const y=9+i*ph,W=X(q.value)-l;s+=R(l,y,W,19.5,q.tone||'mid')+T(l-8,y+13.5,q.name,{a:'end',b:q.bold})+T(l+W+7,y+13.5,q.label,{halo:1,b:!q.muted,c:q.muted?'#666':K})})
    return svg(w,b+22,s+L(l,0,l,b)+L(l,b,r,b))},
  // 分组柱。series:[{name,tone}]；groups:[{name,values}]；每组最低值自动加粗
  gbar(o,w){
    const l=43,r=w-21,t=30,b=t+(o.plot||146),Yy=v=>b-v/o.yMax*(b-t),gw=(r-l)/o.groups.length,bw=20.5;let s='',x=l-25
    for(const q of o.series){s+=R(x,1,10,9,q.tone)+T(x+15,9.5,q.name,{s:10,b:q.tone==='hl',c:q.tone==='hl'?K:'#444'});x+=o.legendGap||114}
    for(let v=0;v<=o.yMax;v+=o.yStep){if(v)s+=L(l,Yy(v),r,Yy(v),grid);s+=T(l-6,Yy(v)+3.5,v+(o.unit||''),{a:'end',s:9.5,c:'#555'})}
    o.groups.forEach((g,i)=>{const W=o.series.length*bw+(o.series.length-1)*2.7,x0=l+gw*i+(gw-W)/2,min=Math.min(...g.values);let bars=''
      g.values.forEach((v,k)=>{const xx=x0+k*(bw+2.7);bars+=R(xx,Yy(v),bw,b-Yy(v),o.series[k].tone);s+=T(xx+bw/2,Yy(v)-5,v.toFixed(1),{halo:1,a:'middle',s:9.5,b:v===min,c:v===min?K:'#555'})})
      s+=bars+T(x0+W/2,b+18,g.name,{a:'middle',b:1,s:10.5})})
    return svg(w,b+22,s+L(l,t-4,l,b)+L(l,b,r,b))},
  // 能力剖面。cols:[]；rows:[{name,values:[0..1]}]；每列最高自动标黄
  profile(o,w){
    const l=78,cw=(w-l)/o.cols.length,bar=84,ph=40.5,mx=o.cols.map((_,k)=>Math.max(...o.rows.map(r=>r.values[k])));let s=L(0,20,w,20,'stroke-width="1.2"')
    o.cols.forEach((c,k)=>s+=T(l+k*cw+bar/2,13,c,{a:'middle',b:1,s:10.5}))
    o.rows.forEach((q,i)=>{const y=35+i*ph;s+=T(0,y+12,q.name,{b:1,s:11});q.values.forEach((v,k)=>{const x=l+k*cw;s+=`<rect x="${x}" y="${y}" width="${bar}" height="15" fill="#eee"/>`+R(x,y,bar*v,15,v===mx[k]?'hl':v>.8?'ink':v>.55?'dark':v>.4?'mid':'light')});if(i<o.rows.length-1)s+=L(0,y+27,w,y+27,'style="stroke:#ddd"')})
    const b=35+o.rows.length*ph-13;return svg(w,b+2,s+L(0,b,w,b,'stroke-width="1.2"'))},
  // 决策树。root:{title,sub}；branches:[{when,pick,best}]
  tree(o,w){
    const n=o.branches.length,ph=46.5,bh=36,H=n*ph-10,m=H/2,bx=202,bw2=245,px=481,pw=w-px-9
    let s=`<rect x="9" y="${m-26}" width="132" height="52" fill="${K}"/>`+T(75,m-5,o.root.title,{a:'middle',b:1,s:11.5,c:'#fff'})+T(75,m+14,o.root.sub,{a:'middle',s:10.5,c:'#ccc'})+L(141,m,175,m)+L(175,bh/2,175,(n-1)*ph+bh/2)
    o.branches.forEach((q,i)=>{const y=i*ph,c=y+bh/2,bg=q.best?Y:'#f4f4f2';s+=L(175,c,bx,c)+L(bx+bw2,c,px,c)
      s+=`<rect x="${bx}" y="${y}" width="${bw2}" height="${bh}" fill="${bg}" stroke="${K}"/><rect x="${px}" y="${y}" width="${pw}" height="${bh}" fill="${q.best?Y:'#fff'}" stroke="${K}"/>`+T(bx+11,c+4,q.when,{b:q.best,s:11})+T(px+11,c+4,q.pick,{b:1,s:11})})
    return svg(w,H,s)}
}
$('.chart').forEach(c=>{const s=c.querySelector('script');c.innerHTML=C[c.dataset.type](JSON.parse(s.textContent),+c.dataset.width||c.clientWidth)})

// ---- 自带插画「Emaj7 小人」：身体是吉他 Emaj7 和弦图（按法 0-2-1-1-0-0），可用 <img> 换成自己的角色 ----
const P={ // 左臂、右臂、左腿、右腿
  point:['M30 60 Q14 56 7 38','M90 60 Q105 58 111 42 M111 42 l-1 -9 M111 42 l8 -4','M49 117 L38 151 l-9 3','M71 117 L83 150 l9 2'],
  think:['M30 66 Q13 77 29 89','M90 74 Q111 74 98 57 L83 50','M50 117 L49 152 l-9 2','M70 117 L71 152 l9 2'],
  look:['M30 64 Q15 72 7 60','M90 74 Q102 80 105 68','M50 117 L43 151 l-9 3','M70 117 L78 150 l9 2']
}
const chord=(()=>{const sx=i=>35.5+i*9.8,top=65,f=16.3,frets=[0,2,1,1,0,0];let g=''
  for(let i=0;i<6;i++)g+=`<line x1="${sx(i)}" y1="${top}" x2="${sx(i)}" y2="115" stroke="${K}" stroke-width="1.1"/>`
  for(let k=1;k<3;k++)g+=`<line x1="30.500" y1="${top+k*f}" x2="89.500" y2="${top+k*f+.4}" stroke="${K}" stroke-width="1.500"/>`
  frets.forEach((n,i)=>g+=n?`<circle cx="${sx(i)}" cy="${top+(n-.5)*f}" r="4.300" fill="${K}"/>`:`<circle cx="${sx(i)}" cy="59.500" r="2.300" fill="#fff" stroke="${K}" stroke-width="1.300"/>`)
  return g})()
$('[data-doodle]').forEach(e=>{const k=e.dataset.doodle,a=P[k];if(!a)throw Error('未知插画 '+k)
  const st=`fill="none" stroke="${K}" stroke-linecap="round" stroke-linejoin="round"`,think=k==='think'
  e.innerHTML=`<svg class="figure" role="img" aria-label="Emaj7 和弦小人" viewBox="0 0 120 158" width="120" height="158"><g ${st} stroke-width="5"><path d="${a[2]}"/><path d="${a[3]}"/></g>
  <path d="M30.500 65 L89.500 65 L90 114 Q60 119 30 115Z" fill="${Y}"/><path d="M33 21 Q60 18.500 87 20.500 Q90 21 90 25 L89.500 65 L30.500 65 L30 25 Q30 21 33 21Z" fill="#fff"/>${chord}
  <g ${st} stroke-width="2.600"><path d="M33 21 Q60 18.500 87 20.500 Q90 21 90 25 L90 114 Q60 119 30 115 L30 25 Q30 21 33 21Z"/><path d="M30 65.500 Q60 64 90 65.500" stroke-width="4"/><path d="${a[0]}"/><path d="${a[1]}"/></g>
  <text x="60" y="14" text-anchor="middle" font-size="16.500" font-weight="700">Emaj7</text>
  <circle cx="51" cy="37" r="2.500"/><circle cx="69" cy="37" r="2.500"/><path d="M54 47 q6 ${think?-3:5} 12 0" ${st} stroke-width="2"/><path d="M46 30.500 l7 ${think?-1:1.500} M66 32 l7 -2" ${st} stroke-width="1.800"/>
  ${k==='look'?`<circle cx="105" cy="51" r="11" fill="#fff" fill-opacity=".7" stroke="${K}" stroke-width="3"/><path d="M105 62 L105 78" ${st} stroke-width="4"/>`:''}</svg>`+(e.classList.contains('doodle')&&!('noarrow' in e.dataset)?`<svg class="arrow" width="38" height="16" viewBox="0 0 38 16"><path d="M37 9 Q20 1 3 8" ${st} stroke-width="1.500" stroke-dasharray="4 3"/><path d="M9 2 L2 8 L10 13" ${st} stroke-width="1.500"/></svg>`:'')})

// ---- 排版自检，render.mjs 读取 ----
window.__lnrCheck=()=>pages.flatMap((p,i)=>{
  const out=[],k=p.getBoundingClientRect().width/900,say=m=>out.push(`第 ${i+1} 页：${m}`)
  for(const f of $('.flow',p)){const used=[...f.children].reduce((a,c)=>a+c.offsetHeight,0),free=f.clientHeight-used,gaps=f.children.length-1
    if(free<gaps*8)say(`正文太满，超出 ${Math.ceil(gaps*8-free)}px（设计坐标），请删字或挪到下一页`)
    else if(free>gaps*48+20)say(`正文偏空，多出约 ${Math.floor(free-gaps*30)}px，请补内容或放大图表`)}
  for(const c of $('.cols>*',p))if(c.scrollHeight>c.parentElement.clientHeight+1||c.getBoundingClientRect().bottom>c.parentElement.getBoundingClientRect().bottom+1)say('封面下半栏文字溢出')
  const cap=p.querySelector('.lead'),cols=p.querySelector('.cols');if(cap&&cols&&cap.getBoundingClientRect().bottom>cols.getBoundingClientRect().top)say('封面主图压到下方正文')
  const tk=p.querySelector('.takeaway'),ft=p.querySelector('.foot');if(tk&&tk.getBoundingClientRect().bottom>ft.getBoundingClientRect().top)say('划重点超过两行，压到页脚')
  const right=p.getBoundingClientRect().right-57*k+2
  for(const e of $('h1 span,.sub span,td,svg text',p)){const b=e.getBoundingClientRect();if(b.right>right+(e.closest('.hero')?99:0))say(`「${e.textContent.slice(0,14)}」超出右边距`)}
  return out})
window.__lnrReady=true
})()
