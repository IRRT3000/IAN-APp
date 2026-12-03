// node sesion.mjs D H M '{"Sentadilla con peso corporal":[12,12]}' shotprefix
import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const [D,H,M]=process.argv.slice(2,5).map(Number); const map=JSON.parse(process.argv[5]||'{}'); const shot=process.argv[6];
const {ctx,page}=await open(2026,11,D,H,M);
await c(page,'Entrenos'); await page.waitForTimeout(800);
let t=await text(page); console.log(t.slice(0,700).split('D\n13')[1]?.replace(/\n/g,' | '));
await page.getByLabel(/^Empezar sesión/).first().click(); await page.waitForTimeout(2000);
for(let ex=0;ex<8;ex++){
  const labels=await page.evaluate(()=>[...document.querySelectorAll('[aria-label]')].filter(e=>e.offsetParent).map(e=>e.getAttribute('aria-label')));
  const nombre=(labels.find(l=>l.startsWith('Cómo se hace: '))||'').replace('Cómo se hace: ','');
  const g=labels.find(l=>l.startsWith('Guardar y'))||labels.find(l=>/^Terminar/.test(l));
  const body=await text(page); const ctxt=body.slice(body.lastIndexOf('En curso')).slice(0,700).replace(/\n/g,' | ');
  console.log('EX',ex,nombre,'::',ctxt);
  await inputs(page);
  if(map[nombre]){ const vals=map[nombre]; const fields=labels.filter(l=>/^(Repeticiones|Segundos), serie \d+$/.test(l));
    for(let i=0;i<fields.length&&i<vals.length;i++){ await typ(page,fields[i],String(vals[i])); } }
  if(shot&&ex==0) await page.screenshot({path:shot+'-ex0.png'});
  const hechos=labels.filter(l=>/^Serie \d+ hecha$/.test(l));
  for(const h of hechos){await page.getByLabel(h,{exact:true}).click();await page.waitForTimeout(400);}
  await page.waitForTimeout(400);
  if(!g){console.log('no guardar');break;}
  await page.getByLabel(g,{exact:true}).click(); await page.waitForTimeout(1500);
  if(!g.includes('pasar a')) break;
}
t=await text(page); console.log('=====\n'+t.slice(0,900).replace(/\n/g,' | '));
if(shot) await page.screenshot({path:shot+'-fin.png'});
const s=await ls(page); const e=JSON.parse(s['@fitness_tracker_entrenamientos_v1']); console.log(JSON.stringify(e.filter(x=>x.fecha==`2026-12-${String(D).padStart(2,'0')}`).map(x=>[x.ejercicio,x.seriesDetalle.map(s=>s.repeticiones+(s.peso?'@'+s.peso:''))])));
await ctx.close();
