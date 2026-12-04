const { chromium } = require('playwright');
const CAP='/home/user/IAN-APp/testers/ronda-20261203/informes/r1/Lucía-capturas/';
async function open(D,H,M){
  const context = await chromium.launchPersistentContext('/tmp/ixn-perfiles/r1-Lucía',{viewport:{width:360,height:740},colorScheme:'dark'});
  const fs=require('fs');const SF=__dirname+'/state.json';
  let st={};try{st=JSON.parse(fs.readFileSync(SF,'utf8'))}catch(e){}
  await context.addInitScript(s=>{try{for(const k in s)if(localStorage.getItem(k)===null)localStorage.setItem(k,s[k])}catch(e){}},st);
  const oc=context.close.bind(context);
  context.close=async()=>{try{const p=context.pages()[0];const d=await p.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o});fs.writeFileSync(SF,JSON.stringify(d))}catch(e){console.log('save fail',e.message)}await oc()};
  await context.route('https://generativelanguage.googleapis.com/**', r=>r.abort());
  const page = context.pages()[0]||await context.newPage();
  page.setDefaultTimeout(6000);
  await page.clock.install({time:new Date(2026,11,D,H,M)});
  await page.goto('http://127.0.0.1:8099');
  await page.waitForTimeout(2500);
  return {context,page};
}
async function shot(page,n){ await page.screenshot({path:CAP+n+'.png'}); }
async function dump(page){ return (await page.evaluate(()=>document.body.innerText)).slice(0,1500); }
module.exports={open,shot,dump,CAP};
module.exports.tick=async(page,ms=1500)=>{await page.clock.runFor(ms);await page.waitForTimeout(300);};
module.exports.ctl=async(page)=>page.evaluate(()=>{const o=[];document.querySelectorAll('[role=button],button,input,textarea,[role=radio],[role=tab],[role=switch],[role=checkbox],[role=slider]').forEach(e=>{const r=e.getBoundingClientRect();if(r.width<2||r.height<2||r.bottom<0||r.top>740)return;o.push((e.getAttribute('role')||e.tagName)+'|'+(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').replace(/\n/g,' ').slice(0,50)+'|'+Math.round(r.width)+'x'+Math.round(r.height))});return o.join('\n')});
module.exports.scroll=async(page,y)=>{const r=await page.evaluate((y)=>{let best=null,bs=0;document.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+20&&['auto','scroll'].includes(getComputedStyle(e).overflowY)){const a=e.clientWidth*e.clientHeight;if(a>bs){bs=a;best=e}}});if(!best)return 'none';best.scrollTop=y;return best.scrollTop+'/'+best.scrollHeight},y);await page.waitForTimeout(400);return r;};
