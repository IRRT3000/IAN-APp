import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
export const URL='http://127.0.0.1:8099';
export const SHOTS='/home/user/IAN-APp/testers/ronda-20261202/informes/r3/Andres-r3-capturas';
export async function abrir(fecha){
  const context = await chromium.launchPersistentContext('/tmp/ixn-perfiles/r3-andres', { viewport:{width:412,height:915} });
  await context.route('https://generativelanguage.googleapis.com/**', r=>r.abort());
  const page = context.pages()[0] || await context.newPage(); page.setDefaultTimeout(8000);
  const errs=[];
  page.on('pageerror', e=>errs.push('pageerror: '+e.message));
  page.on('console', m=>{ if(m.type()==='error') errs.push('console: '+m.text().slice(0,200)); });
  await page.clock.install({ time: fecha });
  await page.goto(URL);
  await page.waitForTimeout(2500);
  return {context,page,errs};
}
export async function texto(page){ return (await page.evaluate(()=>document.body.innerText)); }
export async function ls(page){ return await page.evaluate(()=>{const o={}; for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i); if(/key|clave|api/i.test(k)) continue; o[k]=localStorage.getItem(k);} return o;}); }
export async function cola(page, marca, n=60){ const t=await texto(page); const i=t.lastIndexOf(marca); return i>=0? t.slice(i, i+3000) : t.split('\n').slice(-n).join('\n'); }
export async function clic(page, txt, opts={}){ const l = typeof txt==='string'? page.getByText(txt,{exact:true}) : page.getByText(txt); const n=await l.count(); if(!n) throw new Error('no encontrado: '+txt); await l.nth(opts.nth ?? n-1).click(); await page.waitForTimeout(opts.w ?? 700); }
export async function escribe(page, ph, val){ const f=page.getByPlaceholder(ph).last(); await f.click(); await f.fill(val); }
export async function botones(page,n=25){ return await page.evaluate((n)=>[...document.querySelectorAll('[role=button],button,[role=switch],[role=radio],[role=checkbox],input,textarea')].map(b=>(b.innerText||b.placeholder||b.getAttribute('aria-label')||'').trim().replace(/\n/g,' ')).filter(Boolean).slice(-n),n); }
export async function setVal(page,label,v){ const f=page.getByLabel(label,{exact:true}); await f.click(); await f.fill(String(v)); }
// series: [[kg,reps],...]
export async function hacerEjercicio(page, series, {log=true, descanso=90000}={}){
  for(let i=0;i<series.length;i++){
    const n=i+1;
    if(!(await page.getByLabel('Repeticiones, serie '+n,{exact:true}).count())) { await page.getByText(/Agregar serie/).last().click(); await page.waitForTimeout(400); }
    if(series[i][0]!==null) await setVal(page,'Peso en kilogramos, serie '+n,series[i][0]);
    await setVal(page,'Repeticiones, serie '+n,series[i][1]);
    await page.getByText(String(n),{exact:true}).last().click(); await page.waitForTimeout(400);
    await page.clock.fastForward(descanso); await page.waitForTimeout(400);
  }
}
export async function comidaManual(page,nombre,momento,[k,p,c,g]){
  await page.getByText('Manual',{exact:true}).first().click(); await page.waitForTimeout(1000);
  await setVal(page,'Nombre del plato, obligatorio',nombre);
  await page.getByText(momento,{exact:true}).last().click();
  if(k!=null) await setVal(page,'Calorías en kilocalorías',k);
  if(p!=null) await setVal(page,'Proteínas en gramos',p);
  if(c!=null) await setVal(page,'Carbohidratos en gramos',c);
  if(g!=null) await setVal(page,'Grasas en gramos',g);
  await page.getByText('Guardar',{exact:true}).last().click(); await page.waitForTimeout(1000);
}
export async function peso(page,kg){
  await page.getByText('Registrar',{exact:true}).last().click(); await page.waitForTimeout(1000);
  await page.getByText(/^Peso/).last().click(); await page.waitForTimeout(1000);
  await setVal(page,'Peso en kilogramos',kg);
  await page.getByText('En ayunas',{exact:true}).last().click();
  await page.getByText('Guardar',{exact:true}).last().click(); await page.waitForTimeout(1200);
}
