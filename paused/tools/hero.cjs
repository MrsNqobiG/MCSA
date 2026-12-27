const {chromium}=require('playwright');const N=+process.argv[2]||20,want=(process.argv[3]||'').split(',').filter(Boolean),rate=+process.argv[4]||1;
const img=(x)=>`try{var h=document.querySelector('meta[name="lk-hero"]');if(h&&!document.documentElement.hasAttribute('data-mode')){${x}}}catch(e){}`;
const V={base:null,
 keep:img(`var i=new Image();i.fetchPriority='high';i.decoding='sync';i.src=h.content;window.__hero=i;`),
 decode:img(`var i=new Image();i.fetchPriority='high';i.src=h.content;window.__hero=i;i.decode().catch(function(){});`),
};
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});const out={};
for(let i=0;i<N;i++)for(const v of (want.length?want:Object.keys(V))){const c=await b.newContext({viewport:{width:412,height:823},deviceScaleFactor:1.75,isMobile:true,hasTouch:true,serviceWorkers:'block'});const g=await c.newPage();if(rate>1){const s=await c.newCDPSession(g);await s.send('Emulation.setCPUThrottlingRate',{rate});}
if(V[v])await g.route('**/hero-boot.js',r=>r.fulfill({contentType:'text/javascript',body:V[v]}));
await g.addInitScript(()=>{window.__l=[];new PerformanceObserver(l=>{for(const e of l.getEntries())window.__l.push([Math.round(e.startTime),e.size])}).observe({type:'largest-contentful-paint',buffered:true})});
await g.goto(process.env.U||'http://localhost:3301/');await g.waitForTimeout(700*Math.sqrt(rate));const r=await g.evaluate(()=>({l:window.__l,f:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime)}));const p=r.l.find(x=>x[1]>2e5);(out[v]??=[]).push([r.f,p?p[0]:9999]);await c.close();}
for(const v in out){const m=out[v],late=m.filter(([f,p])=>p>f+1);console.log(v.padEnd(8),'missed first frame',late.length+'/'+m.length,'first',med(m.map(x=>x[0])),'photo middle',med(m.map(x=>x[1])),'worst wait',Math.max(...m.map(([f,p])=>p-f)));}
function med(a){return a.sort((x,y)=>x-y)[a.length>>1]}await b.close()})()
