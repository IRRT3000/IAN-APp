import {abrir,texto,ls,cola,clic,escribe,botones,hacerEjercicio,SHOTS} from './lib-andres.mjs';
const {context,page,errs}=await abrir(new Date(2026,11,8,19,5));
let t=await texto(page); console.log(t.split('\n').filter(Boolean).slice(20,40).join(' | '));
if(await page.getByText('Seguir',{exact:true}).count()) await clic(page,'Seguir',{w:1500});
t=await texto(page); console.log(t.slice(t.lastIndexOf('En curso')).replace(/\n+/g,' | ').slice(0,900));
console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(i=>[i.placeholder,i.getAttribute('aria-label'),i.value])));
await page.screenshot({path:'/tmp/claude-0/a12.png'});
await context.close();
