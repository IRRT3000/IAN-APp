import {abrir,texto,ls,cola,clic,escribe,botones,SHOTS} from './lib-andres.mjs';
const {context,page,errs}=await abrir(new Date(2026,11,7,22,18));
for(let i=0;i<4;i++){ if(await page.getByText('Consejo del día con IA').count()) break; await clic(page,'Otra tarjeta',{w:1000}); }
const b=page.getByText('Consejo del día con IA'); 
console.log(await page.evaluate(()=>{const e=[...document.querySelectorAll('[role=button],button')].find(b=>/Consejo del día con IA/.test(b.innerText)); return e? [e.getAttribute('aria-disabled'), e.getAttribute('aria-label')]:null;}));
await b.scrollIntoViewIfNeeded(); await page.screenshot({path:SHOTS+'/03-consejo-dia-sin-ia.png'});
try{ await b.click({timeout:3000}); await page.waitForTimeout(2500);}catch(e){console.log('no clicable')}
let t=await texto(page); console.log(t.slice(t.indexOf('Resumen del día'), t.indexOf('Diciembre 2026')).replace(/\n+/g,' | '));
await context.close();
