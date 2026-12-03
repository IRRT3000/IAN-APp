import {abrir,texto,ls,cola,clic,escribe,botones,comidaManual,SHOTS} from './lib-andres.mjs';
const {context,page,errs}=await abrir(new Date(2026,11,7,21,10));
await clic(page,'Nutrición',{w:1500});
await comidaManual(page,'Avena con whey y plátano','Desayuno',[650,45,90,12]);
await comidaManual(page,'Arroz con carne molida','Comida',[800,45,100,22]);
let t=await texto(page); console.log(t.split('\n').filter(Boolean).join('\n').slice(0,2200));
const L=await ls(page); for(const k in L) if(/comida|agua|nutri/i.test(k)) console.log(k,L[k].slice(0,600));
console.log(errs);
await context.close();
