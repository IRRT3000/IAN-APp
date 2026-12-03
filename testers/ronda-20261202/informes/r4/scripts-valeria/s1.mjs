import {open,text,inputs,shot,c,ls} from './h.mjs';
const {ctx,page}=await open(14,7,40,{ai:false});
if(await page.getByText('Entrar a IXN',{exact:true}).count()) await c(page,'Entrar a IXN',{w:1500});
const t=await text(page); console.log(t.slice(0,1500));
await shot(page,'tmp-inicio');
const s=await ls(page); for(const k in s) console.log(k, s[k].slice(0,600));
await ctx.close();
