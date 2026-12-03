import {abrir,texto,ls} from './lib-andres.mjs';
const {context,page,errs}=await abrir(new Date(2026,11,8,19,6));
const L=await ls(page); const E=JSON.parse(L['@fitness_tracker_entrenamientos_v1']); console.log(JSON.stringify(E.filter(e=>e.fecha==='2026-12-08')));
for(const k in L) if(/live|vivo|curso|sesion/i.test(k)) console.log(k,L[k].slice(0,1500));
console.log(Object.keys(L));
await context.close();
