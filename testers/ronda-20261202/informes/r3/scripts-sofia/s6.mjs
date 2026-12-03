import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const {ctx,page}=await open(2026,11,7,17,8);
// resume? 
let t=await text(page); console.log(t.slice(0,300));
await c(page,'Seguir');
await page.waitForTimeout(1500);
for(let ex=0;ex<6;ex++){
  const labels=await page.evaluate(()=>[...document.querySelectorAll('[aria-label]')].filter(e=>e.offsetParent).map(e=>e.getAttribute('aria-label')));
  const g=labels.find(l=>l.startsWith('Guardar y'))||labels.find(l=>/Terminar|Finalizar/i.test(l));
  console.log('EX',ex, labels.filter(l=>/Cómo se hace:|serie \d|Guardar|Terminar|Finalizar/.test(l)).join(' / '));
  await inputs(page);
  const hechos=labels.filter(l=>/^Serie \d+ hecha$/.test(l));
  for(const h of hechos){await page.getByLabel(h,{exact:true}).click();await page.waitForTimeout(500);}
  await page.waitForTimeout(500);
  if(ex==3) await page.screenshot({path:'/tmp/claude-0/s6b.png'});
  if(!g){console.log('no guardar');break;}
  await page.getByLabel(g,{exact:true}).click(); await page.waitForTimeout(1500);
  if(g.includes('Terminar')||!g.includes('pasar a')) break;
}
t=await text(page); console.log('=====\n'+t.slice(-1500));
await page.screenshot({path:'/tmp/claude-0/s6.png'});
await ctx.close();
