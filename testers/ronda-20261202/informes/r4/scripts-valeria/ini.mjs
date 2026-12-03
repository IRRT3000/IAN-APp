// node ini.mjs D H M shotname [noai]
import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const [D,H,M]=process.argv.slice(2,5).map(Number);
const {ctx,page}=await open(D,H,M,{ai:process.argv[6]!=='noai'});
await page.waitForTimeout(9000);
let t=await text(page); const i=t.indexOf('Tu constancia'); console.log(t.slice(0,i+900).replace(/\n+/g,' | '));
const el=page.getByTestId('consejo-del-dia'); if(await el.count()){ await el.scrollIntoViewIfNeeded(); console.log('CONSEJO:',await el.innerText()); }
if(process.argv[5]) await shot(page,process.argv[5]);
await ctx.close();
