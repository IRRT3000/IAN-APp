import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
export const URL='http://127.0.0.1:8099';
export const SHOTS='/home/user/IAN-APp/testers/ronda-20261202/informes/r3/Nico-r3-capturas';
export async function abrir(fecha,{offline=false}={}){
  const context = await chromium.launchPersistentContext('/tmp/ixn-perfiles/r3-nico', { viewport:{width:412,height:915} });
  await context.route('https://generativelanguage.googleapis.com/**', r=>r.abort());
  const page = context.pages()[0] || await context.newPage(); page.setDefaultTimeout(6000);
  const errs=[];
  page.on('pageerror', e=>errs.push('pageerror: '+e.message));
  page.on('console', m=>{ if(m.type()==='error') errs.push('console: '+m.text().slice(0,200)); });
  await page.clock.install({ time: fecha });
  await page.goto(URL);
  await page.waitForTimeout(2500);
  if(offline) await context.setOffline(true);
  return {context,page,errs};
}
export async function texto(page){ return (await page.evaluate(()=>document.body.innerText)); }
export async function ls(page){ return await page.evaluate(()=>{const o={}; for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i); if(/key|clave|api|gemini/i.test(k)) continue; o[k]=localStorage.getItem(k);} return o;}); }
export async function clic(page, txt, opts={}){ const l = typeof txt==='string'? page.getByText(txt,{exact:true}) : page.getByText(txt); const n=await l.count(); if(!n) throw new Error('no encontrado: '+txt); await l.nth(opts.nth ?? n-1).click(); await page.waitForTimeout(opts.w ?? 700); }
export async function botones(page,n=40){ return await page.evaluate((n)=>[...document.querySelectorAll('[role=button],button,[role=switch],[role=radio],[role=checkbox],[role=tab],input,textarea')].map(b=>(b.innerText||b.placeholder||b.getAttribute('aria-label')||'').trim().replace(/\n/g,' ').slice(0,60)).filter(Boolean).slice(-n),n); }
export async function setVal(page,label,v){ const f=page.getByLabel(label,{exact:true}).last(); await f.click(); await f.fill(String(v)); }
export async function shot(page,name){ await page.screenshot({path:SHOTS+'/'+name+'.png'}); }
