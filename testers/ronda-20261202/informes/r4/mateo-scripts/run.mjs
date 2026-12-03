// uso: node run.mjs "2026,11,14,8,0" pasos.mjs
import * as L from './lib.mjs';
const [f, file] = process.argv.slice(2);
const p = f.split(',').map(Number);
const {context,page,errs} = await L.abrir(new Date(p[0],p[1],p[2],p[3]||0,p[4]||0));
try { const m = await import('./'+file+'?'+Date.now()); await m.default(page, L); }
catch(e){ console.log('ERROR PASO:', e.message.split('\n')[0]); try{ console.log((await L.texto(page)).slice(-2500)); console.log('BOTONES', JSON.stringify(await L.botones(page))); }catch{} }
if(errs.length) console.log('ERRS', errs.slice(0,8));
await context.close();
