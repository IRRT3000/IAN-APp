// uso: node run.mjs "2026,11,7,8,0" paso.mjs [offline]
import * as L from './lib.mjs';
const [y,m,d,h,mi]=process.argv[2].split(',').map(Number);
const mod=await import('./'+process.argv[3]);
const {context,page,errs}=await L.abrir(new Date(y,m,d,h,mi),{offline:process.argv[4]==='offline'});
try{ await mod.default(page,L,context); }catch(e){ console.log('ERROR PASO:',e.message.split('\n')[0]); console.log((await L.texto(page)).slice(-1500)); }
console.log('ERRS:',JSON.stringify(errs.slice(0,8)));
await context.close();
