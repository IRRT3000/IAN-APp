import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const {ctx,page}=await open(2026,11,7,17,2);
await c(page,'Empezar en casa'); await page.waitForTimeout(1000);
await page.getByText('Empezar plan',{exact:true}).first().click(); await page.waitForTimeout(800);
await c(page,'Entendido, empezar'); await page.waitForTimeout(2000);
const t=await text(page); console.log(t.slice(t.lastIndexOf('Estudio\n')).slice(0,3000)); await inputs(page);
await page.screenshot({path:'/tmp/claude-0/s5.png'});
await ctx.close();
