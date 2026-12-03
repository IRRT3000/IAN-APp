import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const {ctx,page}=await open(14,8,10,{ai:true});
await c(page,'Registrar',{w:1200});
let t=await text(page); console.log(t.slice(t.lastIndexOf('Físico\n')+7).replace(/\n+/g,' | '));
await shot(page,'tmp-registrar');
await ctx.close();
