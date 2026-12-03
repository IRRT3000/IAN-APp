// uso: node run.mjs D H M '[steps]' [ai] [full]
import {open,text,btns,inputs,shot,c,lab,typ,typp,ls} from './h.mjs';
const [d,h,m]=process.argv.slice(2,5).map(Number);
const steps=JSON.parse(process.argv[5]||'[]'); const ai=process.argv[6]==='ai'; const full=process.argv[7];
const {ctx,page}=await open(d,h,m,{ai});
try{
for(const s of steps){
  const [k,a,b]=s;
  if(k==='t') await typ(page,a,b); else if(k==='tp') await typp(page,a,b);
  else if(k==='c') await c(page,a,{w:b??900}); else if(k==='cr') await c(page,new RegExp(a),{w:b??900});
  else if(k==='l') await lab(page,a,{w:b??900});
  else if(k==='lr') {await page.getByLabel(new RegExp(a)).last().click(); await page.waitForTimeout(b??900);}
  else if(k==='w') await page.waitForTimeout(a);
  else if(k==='ff') {await page.clock.fastForward(a); await page.waitForTimeout(800);}
  else if(k==='shot') await shot(page,a);
  else if(k==='scroll') {await page.mouse.wheel(0,a); await page.waitForTimeout(600);}
  else if(k==='key') {await page.keyboard.press(a); await page.waitForTimeout(500);}
  else if(k==='ls') {const o=await ls(page); for(const [kk,v] of Object.entries(o)) if(!a||new RegExp(a).test(kk)) console.log('LS',kk,v.slice(0,b??1500));}
  else if(k==='txt') {const t=await text(page); console.log('---TXT---\n'+t.slice(-(a??4000)));}
  else if(k==='fill') {const e=page.getByLabel(a,{exact:true}).last(); await e.click(); await e.fill(process.env[b]); await page.waitForTimeout(400);}
}
}catch(e){console.log('ERROR PASO',e.message.split('\n')[0]);}
const t=await text(page); {const i=t.lastIndexOf('\nEstudio\n'); console.log('-----\n'+(full?t:(i>0?t.slice(i+9):t.slice(-3500))));}
console.log('INPUTS',JSON.stringify(await inputs(page)));
{const b=(await btns(page)).filter(x=>!/diciembre|^(Inicio|Entrenos|Nutrición|Físico|Estudio)$/.test(x)); console.log('BTNS',b.slice(-40).join(' || '));}
await ctx.close();
