import {open,labels,ls} from './h.mjs';
const [D,H,M]=process.argv.slice(2,5).map(Number);
const {ctx,page}=await open(2026,11,D,H,M);
console.log(Object.keys(await ls(page)).join(', '));
console.log(await page.evaluate(()=>[...document.querySelectorAll('[aria-label],[role=button]')].map(e=>(e.getAttribute('aria-label')||e.innerText||'').slice(0,80)).filter(t=>/IA|consejo|Consejo|Explicar/i.test(t))));
await ctx.close();
