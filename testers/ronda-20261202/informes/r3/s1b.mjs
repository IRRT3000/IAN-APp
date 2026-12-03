import {abrir,texto,ls,cola,clic,escribe,botones} from './lib-andres.mjs';
const {context,page,errs}=await abrir(new Date(2026,11,7,7,30));
await clic(page,/Seguir donde lo dej/);
console.log(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(i=>[i.placeholder,i.getAttribute('aria-label'),i.type])));
await context.close();
