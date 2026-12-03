import {abrir,texto,ls,cola,clic,escribe,botones,SHOTS} from './lib-andres.mjs';
const {context,page,errs}=await abrir(new Date(2026,11,7,22,25));
await clic(page,'Nutrición',{w:1200});
await clic(page,'Ir a Configuración',{w:1500});
let t=await texto(page); const i=t.indexOf('IA'); console.log(t.slice(t.lastIndexOf('Estudio')+8).replace(/\n+/g,' | ').slice(0,2500));
await context.close();
