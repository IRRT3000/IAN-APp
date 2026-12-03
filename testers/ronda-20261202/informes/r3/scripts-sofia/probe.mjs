import {open,text,ls} from './h.mjs';
const {ctx,page}=await open(...process.argv.slice(2).map(Number));
const t=await text(page);console.log(t.slice(t.lastIndexOf('Estudio\n')).slice(0,1500));
console.log(await page.evaluate(()=>[...document.querySelectorAll('[aria-label]')].filter(e=>e.offsetParent).map(e=>e.getAttribute('aria-label')).filter(l=>/entreno|sesión|Sigue/i.test(l))));
await page.screenshot({path:'/tmp/claude-0/probe.png'});
await ctx.close();
