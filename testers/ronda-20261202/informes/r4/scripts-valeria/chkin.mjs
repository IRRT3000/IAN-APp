// node chkin.mjs D H M animo clicksSueno
import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const [D,H,M,A,S]=process.argv.slice(2,7).map(Number);
const {ctx,page}=await open(D,H,M,{ai:process.argv[7]==='ai'});
await page.getByLabel(new RegExp('^Ánimo: '+A+' de 5')).first().click(); await page.waitForTimeout(800);
let t=await text(page); let i=t.indexOf('Tu constancia'); console.log(t.slice(i,i+500).replace(/\n+/g,' | '));
for(let k=0;k<S;k++){ await page.getByLabel('Dormir media hora más').first().click(); await page.waitForTimeout(250);} 
await page.waitForTimeout(1500);
t=await text(page); i=t.indexOf('Tu constancia'); console.log(t.slice(i,i+700).replace(/\n+/g,' | '));
await inputs(page);
const o=await ls(page); for(const k in o) if(/check/i.test(k)) console.log(k,o[k].slice(-400));
await ctx.close();
