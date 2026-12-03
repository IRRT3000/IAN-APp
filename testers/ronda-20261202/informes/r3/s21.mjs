import {abrir,texto,ls,cola,clic,escribe,botones,hacerEjercicio,peso,SHOTS} from './lib-andres.mjs';
let {context,page,errs}=await abrir(new Date(2026,11,11,7,0));

await clic(page,'Físico',{w:1500});
let t=await texto(page); console.log(t.replace(/\n+/g,' | ').slice(0,2500));
await page.screenshot({path:'/tmp/claude-0/a21.png'});
console.log(errs);
await context.close();
