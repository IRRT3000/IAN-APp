// node ses.mjs D H M '[["Prensa de piernas 45°",[[40,12],[40,12],[40,10]]],...]' shotprefix [ai]
import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const [D,H,M]=process.argv.slice(2,5).map(Number); const ej=JSON.parse(process.argv[5]); const sp=process.argv[6]||''; const ai=process.argv[7]==='ai';
const {ctx,page}=await open(D,H,M,{ai});
const setVal=async(l,v)=>{const f=page.getByLabel(l,{exact:true}).last(); await f.click(); await f.fill(String(v)); await page.waitForTimeout(150);};
await page.getByLabel('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(2000);
let n=0;
for(const [nombre,series] of ej){
  n++;
  await c(page,'Empezar ejercicio',{w:1200});
  const rec=page.getByLabel('Ejercicio reciente: '+nombre,{exact:true});
  if(await rec.count()) await rec.first().click(); else { await page.getByLabel('Elegir '+nombre,{exact:true}).last().click(); }
  await page.waitForTimeout(2000);
  let t=await text(page); let i=t.indexOf('En curso'); console.log('=== '+nombre+'\n'+t.slice(i,i+900).replace(/\n+/g,' | '));
  await inputs(page);
  if(sp && n===1) await shot(page,sp+'-inicio');
  for(let s=0;s<series.length;s++){
    const k=s+1;
    if(!(await page.getByLabel('Repeticiones, serie '+k,{exact:true}).count())){ await page.getByText(/Agregar serie/).last().click(); await page.waitForTimeout(500);} 
    if(series[s][0]!==null) await setVal('Peso en kilogramos, serie '+k,series[s][0]);
    await setVal('Repeticiones, serie '+k,series[s][1]);
    await page.getByText(String(k),{exact:true}).last().click(); await page.waitForTimeout(500);
    await page.clock.fastForward(95000); await page.waitForTimeout(400);
  }
  t=await text(page); i=t.indexOf('En curso'); console.log('--- antes de guardar\n'+t.slice(i,i+900).replace(/\n+/g,' | '));
  if(sp && n===1) await shot(page,sp+'-series');
  await page.getByLabel('Terminar y guardar ejercicio').last().click(); await page.waitForTimeout(2000);
  t=await text(page); i=t.indexOf('Hoy ·'); console.log('--- guardado\n'+t.slice(i-200,i+900).replace(/\n+/g,' | '));
}
const o=await ls(page); for(const k in o) if(/entren/i.test(k)) console.log(k,o[k].slice(-1500));
if(sp) await shot(page,sp+'-fin');
await ctx.close();
