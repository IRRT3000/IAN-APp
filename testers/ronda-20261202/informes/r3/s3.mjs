import {abrir,texto,ls,cola,clic,escribe,botones,hacerEjercicio} from './lib-andres.mjs';
const {context,page,errs}=await abrir(new Date(2026,11,7,18,33));
await clic(page,'Seguir',{w:1500});
await clic(page,/Guardar y seguir/,{w:1500});
let t=await texto(page); console.log(t.slice(t.lastIndexOf('En curso')).slice(0,500));
const plan=[[[26,10],[26,10],[26,9]],[[42.5,8],[42.5,7],[42.5,7]],[[10,15],[10,14],[10,12]],[[25,12],[25,12],[25,11]]];
for(const s of plan){ await hacerEjercicio(page,s); await clic(page,/Guardar y seguir|Terminar|Finalizar/,{w:1500}); t=await texto(page); console.log('----\n'+t.slice(t.lastIndexOf('En curso')).slice(0,250)); }
await page.screenshot({path:'/tmp/claude-0/a3.png'});
t=await texto(page); console.log(t.split('\n').filter(Boolean).slice(-60).join('\n'));
console.log(await botones(page,20));
console.log(errs);
await context.close();
