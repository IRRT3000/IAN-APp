import {open} from './h.mjs';
const {ctx,page}=await open(2026,11,14,17,1);
console.log(await page.evaluate(()=>{const o=[];for(let i=0;i<localStorage.length;i++){o.push(localStorage.key(i)+' len='+localStorage.getItem(localStorage.key(i)).length)}return o;}));
await ctx.close();
