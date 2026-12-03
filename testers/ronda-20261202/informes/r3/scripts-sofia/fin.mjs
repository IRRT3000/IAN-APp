import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const {ctx,page}=await open(2026,11,11,21,30);
let t=await text(page); 
for(let k=0;k<4;k++){ const a=await text(page); const i=a.indexOf('Resumen del día'); console.log('CARD',k, a.slice(i,a.indexOf('Diciembre 2026')).replace(/\n/g,' | ')); await c(page,'Otra tarjeta').catch(()=>console.log('no otra tarjeta')); await page.waitForTimeout(800);}
await page.screenshot({path:'/tmp/claude-0/fin.png'});
await c(page,'Resumen del día'); await page.waitForTimeout(1500);
t=await text(page); console.log('RESUMEN\n'+t.slice(t.lastIndexOf('Estudio\n')+8).slice(0,1500));
await page.screenshot({path:'/tmp/claude-0/fin2.png'});
await ctx.close();
