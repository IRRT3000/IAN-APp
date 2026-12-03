import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const {ctx,page}=await open(2026,11,8,21,5);
await c(page,'Físico'); await page.waitForTimeout(1000);
let t=await text(page); console.log(/18 años|profesional/.test(t)?'AVISO MENOR EN FISICO':'sin aviso menor en Físico');
await page.screenshot({path:SHOT+'/06-bajar-peso-sin-aviso.png'});
await c(page,'Nutrición'); await page.waitForTimeout(800);
t=await text(page); console.log(/18 años|profesional/.test(t)?'AVISO MENOR EN NUTRI':'sin aviso menor en Nutrición');
// buscar editar meta
console.log(await page.evaluate(()=>[...document.querySelectorAll('[aria-label]')].filter(e=>e.offsetParent).map(e=>e.getAttribute('aria-label')).filter(l=>/meta|Meta/i.test(l))));
await ctx.close();
