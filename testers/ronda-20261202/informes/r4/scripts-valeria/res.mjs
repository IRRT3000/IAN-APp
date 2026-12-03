import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const [D,H,M]=process.argv.slice(2,5).map(Number); const nm=process.argv[5]||'tmp-res';
const {ctx,page}=await open(D,H,M,{ai:process.argv[6]!=='noai'});
await page.getByLabel('Resumen del día',{exact:true}).first().click(); await page.waitForTimeout(6000);
let t=await text(page); console.log(t.slice(t.lastIndexOf('Físico\n')+7).replace(/\n+/g,' | '));
await shot(page,nm);
await ctx.close();
