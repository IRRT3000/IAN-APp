import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
const K=process.env.GEMINI_KEY||'@@nokey@@'; const mask=t=>t.split(K).join('***');
export const SHOT='/home/user/IAN-APp/testers/ronda-20261202/informes/r4/Raul-r4-capturas';
const CNT=new URL('./aicount.txt',import.meta.url).pathname;
export const gate={open:false, mode:'pass'}; // mode: pass | abortAfter(ms) | hang
function bump(u){ let n=0; try{n=+fs.readFileSync(CNT,'utf8')||0;}catch{} n++; fs.writeFileSync(CNT,String(n)); console.log('>>> LLAMADA IA REAL #'+n, u.split('?')[0].split('/').pop()); }
export async function open(d,h,mi,{ai='gated',mes=11,anio=2026}={}){
  const ctx=await chromium.launchPersistentContext('/tmp/ixn-perfiles/r4-raul',{viewport:{width:412,height:915}});
  const page=ctx.pages()[0]||await ctx.newPage();
  page.on('pageerror',e=>console.log('PAGEERROR',e.message));
  page.on('console',m=>{ if(m.type()==='error') console.log('CONSOLE.ERR',mask(m.text()).replace(/AIza\S*/g,'***').slice(0,200)); });
  await ctx.route('https://generativelanguage.googleapis.com/**', async r=>{
    if(ai===false || !gate.open){ console.log('>>> IA bloqueada'); return r.abort(); }
    if(gate.mode==='hang'){ console.log('>>> IA colgada (sin conexión a mitad)'); await new Promise(z=>setTimeout(z,gate.ms||4000)); return r.abort('internetdisconnected'); }
    bump(r.request().url()); return r.continue();
  });
  await page.clock.install({time:new Date(anio,mes,d,h,mi)});
  await page.goto('http://127.0.0.1:8099');
  await page.waitForTimeout(3000);
  return {ctx,page};
}
export async function text(page){ return mask(await page.locator('body').innerText()).replace(/\n{2,}/g,'\n').replace(/AIza\S*/g,'***'); }
export async function ls(page){ return await page.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i); if(/key|clave|api|gemini/i.test(k)) continue; o[k]=localStorage.getItem(k);}return o;}); }
export async function inputs(page){console.log(mask(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].filter(e=>e.offsetParent).map(e=>e.placeholder+'|'+e.getAttribute('aria-label')+'|'+(/AIza|clave|Clave/.test(e.value+e.getAttribute('aria-label'))?'***':e.value))))));}
export async function btns(page,from){const b=await page.evaluate(()=>[...document.querySelectorAll('[role=button],button,[role=switch],[role=radio],[role=tab],[role=checkbox]')].filter(e=>e.offsetParent).map(b=>((b.getAttribute('aria-label')||b.innerText||'').trim().replace(/\n/g,' ')).slice(0,60)).filter(Boolean)); const i=b.lastIndexOf(from||'Estudio'); console.log('BTNS:',b.slice(i+1).join(' || '));}
export async function c(page,t,opt={}){await page.getByText(t,{exact:true}).last().click({timeout:6000});await page.waitForTimeout(opt.w??800);}
export async function l(page,t,opt={}){await page.getByLabel(t,{exact:true}).last().click({timeout:6000});await page.waitForTimeout(opt.w??800);}
export async function typ(page,label,v){const e=page.getByLabel(label,{exact:true}).last();await e.click();await page.waitForTimeout(300);await e.press('Control+a');await e.press('Backspace');await e.type(v,{delay:20});await page.waitForTimeout(300);}
export async function shot(page,n){await page.screenshot({path:SHOT+'/'+n+'.png'});}
