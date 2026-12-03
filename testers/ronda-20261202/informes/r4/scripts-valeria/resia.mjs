import {open,text,inputs,shot,c,typ,ls,gate} from './h.mjs';
const [D,H,M]=process.argv.slice(2,5).map(Number);
const {ctx,page}=await open(D,H,M,{ai:'gated'});
await page.getByLabel('Resumen del día',{exact:true}).first().click(); await page.waitForTimeout(2000);
let t=await text(page); console.log('ANTES:',t.slice(t.lastIndexOf('Físico\n')+7).replace(/\n+/g,' | '));
gate.open=true; await page.getByText('Resumen con IA',{exact:true}).last().click(); await page.waitForTimeout(18000); gate.open=false;
t=await text(page); console.log('IA:',t.slice(t.lastIndexOf('Físico\n')+7));
await shot(page,process.argv[5]);
await ctx.close();
