import {texto} from './lib.mjs';
// pasos desde env PASOS: JSON array of ["click",txt] | ["fill",label,val] | ["ph",placeholder,val] | ["dump"]
export const dump=async(page,marca='Paso')=>{ const t=await texto(page); const i=t.lastIndexOf(marca); console.log('-----\n'+(i>=0?t.slice(Math.max(0,i-200),i+1800):t.slice(-1800))); console.log(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(i=>i.getAttribute('aria-label')))));};
export default async (page)=>{
 const pasos=JSON.parse(process.env.PASOS);
 for(const p of pasos){
  if(p[0]==='click'){ const l=page.getByText(p[1],{exact:p[2]!==false}); const n=await l.count(); if(!n) throw new Error('no encontrado '+p[1]); await l.nth(n-1).click(); await page.waitForTimeout(900);}
  else if(p[0]==='re'){ const l=page.getByText(new RegExp(p[1])); await l.last().click(); await page.waitForTimeout(900);}
  else if(p[0]==='fill'){ const f=page.getByLabel(p[1],{exact:true}).last(); await f.click(); await f.fill(String(p[2])); }
  else if(p[0]==='ph'){ const f=page.getByPlaceholder(p[1]).last(); await f.click(); await f.fill(String(p[2])); }
  else if(p[0]==='fwd'){ await page.clock.fastForward(p[1]); await page.waitForTimeout(500);}
  else if(p[0]==='wait'){ await page.waitForTimeout(p[1]);}
  else if(p[0]==='shot'){ await page.screenshot({path:'../Diego-r3-capturas/'+p[1]+'.png'});}
  else if(p[0]==='dump'){ await dump(page,p[1]||'Paso'); }
  else if(p[0]==='all'){ console.log(await texto(page)); }
  else if(p[0]==='ls'){ const o=await page.evaluate((re)=>{const o={}; for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i); if(/key|clave|api|gemini/i.test(k)) continue; if(re && !new RegExp(re,'i').test(k)) continue; o[k]=localStorage.getItem(k).slice(0,1500);} return o;}, p[1]||null); console.log(JSON.stringify(o,null,1)); }
  else if(p[0]==='keys'){ console.log(await page.evaluate(()=>Object.keys(localStorage).filter(k=>!/key|clave|api|gemini/i.test(k)).map(k=>k+':'+localStorage.getItem(k).length).join('\n'))); }
 }
};
