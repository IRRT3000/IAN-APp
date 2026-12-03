import {abrir,texto,ls,peso,SHOTS} from './lib-andres.mjs';
const {context,page,errs}=await abrir(new Date(2026,11,8,7,15));
await peso(page,'72,8');
let t=await texto(page); console.log(t.split('\n').filter(Boolean).slice(-8).join(' | '));
const L=await ls(page); console.log(L['@fitness_tracker_cambios_fisicos_v1'].slice(-500)); console.log(L['@fitness_tracker_perfil_v1'].slice(0,200));
console.log(errs);
await context.close();
