import {open,ls} from './h.mjs';
const {ctx,page}=await open(Number(process.argv[2]||14),9,0,{ai:false});
const o=await ls(page); const re=new RegExp(process.argv[3]||'.'); for(const k in o) if(re.test(k)) console.log(k,o[k].slice(-(Number(process.argv[4])||800)));
await ctx.close();
