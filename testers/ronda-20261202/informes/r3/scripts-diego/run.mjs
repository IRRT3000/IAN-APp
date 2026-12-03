// uso: node run.mjs Y M D H Mi archivo-acciones.mjs
import {abrir,texto,ls} from './lib.mjs';
const [Y,M,D,H,Mi,acc]=process.argv.slice(2);
const {context,page,errs}=await abrir(new Date(+Y,+M,+D,+H,+Mi));
try{ const mod=await import('./'+acc); await mod.default(page,context); }
catch(e){ console.log('ERROR ACCION:', e.message.split('\n')[0]); console.log((await texto(page)).slice(0,2500)); }
if(errs.length) console.log('ERRS:', errs.slice(0,8).join('\n'));
await context.close();
