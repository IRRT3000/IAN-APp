import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
export const URL='http://127.0.0.1:8099';
export const SHOTS='/home/user/IAN-APp/testers/ronda-20261202/informes/r4/Mateo-r4-capturas';
const CNT='/home/user/IAN-APp/testers/ronda-20261202/informes/r4/mateo-scripts/ia-llamadas.txt';
export async function abrir(fecha){
  const context = await chromium.launchPersistentContext('/tmp/ixn-perfiles/r4-mateo', { viewport:{width:412,height:915} });
  if(process.env.IA!=='1') await context.route('https://generativelanguage.googleapis.com/**', r=>r.abort());
  const page = context.pages()[0] || await context.newPage(); page.setDefaultTimeout(8000);
  const errs=[];
  page.on('pageerror', e=>errs.push('pageerror: '+e.message));
  page.on('console', m=>{ if(m.type()==='error') errs.push('console: '+m.text().slice(0,200).replace(/key=[^&\s]+/g,'key=***')); });
  page.on('request', r=>{ if(r.url().includes('generativelanguage')) fs.appendFileSync(process.env.IA==='1'?CNT:CNT.replace('llamadas','bloqueadas'), new Date().toISOString()+' '+r.url().split('?')[0].split('/').pop()+'\n'); });
  await page.clock.install({ time: fecha });
  await page.goto(URL);
  await page.waitForTimeout(2500);
  return {context,page,errs};
}
export async function texto(page){ return (await page.evaluate(()=>document.body.innerText)); }
export async function ls(page){ return await page.evaluate(()=>{const o={}; for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i); if(/key|clave|api|gemini/i.test(k)) continue; o[k]=localStorage.getItem(k);} return o;}); }
export async function clic(page, txt, opts={}){ const l = typeof txt==='string'? page.getByText(txt,{exact:true}) : page.getByText(txt); const n=await l.count(); if(!n) throw new Error('no encontrado: '+txt); await l.nth(opts.nth ?? n-1).click(); await page.waitForTimeout(opts.w ?? 700); }
export async function botones(page,n=40){ return await page.evaluate((n)=>[...document.querySelectorAll('[role=button],button,[role=switch],[role=radio],[role=checkbox],[role=tab],input,textarea')].map(b=>(b.innerText||b.placeholder||b.getAttribute('aria-label')||'').trim().replace(/\n/g,' ')).filter(Boolean).slice(-n),n); }
export async function setVal(page,label,v){ const f=page.getByLabel(label,{exact:true}); await f.click(); await f.fill(String(v)); }
export async function shot(page,name){ await page.screenshot({path: SHOTS+'/'+name+'.png'}); }
export async function modal(page){ const t=await texto(page); const i=t.indexOf('\nEstudio\n', t.indexOf('Registrar')); return i>=0? t.slice(i+9):t.slice(-1500); }
export async function escribe(page, ph, val){ const f=page.getByPlaceholder(ph).last(); await f.click(); await f.fill(val); }
export async function series(page, lista, {campo='Repeticiones', descanso=120000}={}){
  for(let i=0;i<lista.length;i++){ const n=i+1;
    if(!(await page.getByLabel((campo.endsWith('serie')? campo+' '+n : campo+', serie '+n),{exact:true}).count())) { await page.getByText(/Agregar serie/).last().click(); await page.waitForTimeout(400); }
    await setVal(page, (campo.endsWith('serie')? campo+' '+n : campo+', serie '+n), lista[i]);
    await page.getByText(String(n),{exact:true}).last().click(); await page.waitForTimeout(400);
    await page.clock.fastForward(descanso); await page.waitForTimeout(400);
  }
}
export async function abrirEjercicio(page, busca, nombre){
  await page.getByText('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(1500);
  await page.getByText('Empezar ejercicio').last().click(); await page.waitForTimeout(1500);
  const f=page.getByPlaceholder('Buscar por ejercicio o implemento...'); await f.click(); await f.fill(busca); await page.waitForTimeout(800);
  await page.getByText(nombre,{exact:true}).last().click(); await page.waitForTimeout(2000);
}
