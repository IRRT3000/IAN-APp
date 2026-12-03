// node agua.mjs D H M ml
import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const [D,H,M]=process.argv.slice(2,5).map(Number); const ml=process.argv[5];
const {ctx,page}=await open(D,H,M,{ai:false});
await c(page,'Registrar',{w:1000});
await c(page,ml+' ml',{w:1200});
let t=await text(page); console.log(t.slice(0,400).replace(/\n+/g,' | '));
const o=await ls(page); for(const k in o) if(/agua/i.test(k)) console.log(k,o[k].slice(-300));
await ctx.close();
