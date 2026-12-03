import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const {ctx,page}=await open(15,7,15,{ai:false});
await page.getByLabel('Físico',{exact:true}).last().click(); await page.waitForTimeout(2000);
await c(page,'Editar',{w:1500});
for(let k=0;k<3;k++){ await c(page,'Continuar',{w:1200}); }
let t=await text(page); console.log(t.slice(t.lastIndexOf('Físico\n')+7).replace(/\n+/g,' | ').slice(0,800)); await inputs(page);
await typ(page,'Estatura en centímetros','161,5'); await page.waitForTimeout(500);
await c(page,'Continuar',{w:1200});
t=await text(page); console.log(t.slice(t.lastIndexOf('Físico\n')+7).replace(/\n+/g,' | ').slice(0,800));
for(let k=0;k<8;k++){ if(await page.getByText(/^Guardar/).count()) break; await c(page,'Continuar',{w:1000}); const tt=await text(page); console.log('PASO:',tt.slice(tt.lastIndexOf('Físico\n')+7).replace(/\n+/g,' | ').slice(0,300)); }
const g=page.getByText(/^Guardar/).last(); console.log(await g.innerText()); await g.click(); await page.waitForTimeout(2500);
t=await text(page); console.log('TRAS:',t.slice(t.lastIndexOf('Físico\n')+7).replace(/\n+/g,' | ').slice(0,1200));
await shot(page,'tmp-fis');
const o=await ls(page); console.log(o['@fitness_tracker_perfil_v1'].slice(0,300));
await ctx.close();
