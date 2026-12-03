import {open,ls} from './h.mjs';
const {ctx,page}=await open(...process.argv.slice(2,7).map(Number));
const s=await ls(page); const f=process.argv[7]; for(const k in s){ if(!f||new RegExp(f,'i').test(k)) console.log(k,'=>',s[k].slice(0,+process.argv[8]||1500));}
await ctx.close();
