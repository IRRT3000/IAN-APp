// AI meal then edits: correct kcal, change ingredient grams, check warnings
import {open,text,inputs,shot,c,typ,ls,gate} from './h.mjs';
const {ctx,page}=await open(15,8,10,{ai:'gated'});
const dump=async(l)=>{let t=await text(page); console.log('== '+l+'\n'+t.slice(t.lastIndexOf('Físico\n')+7).replace(/\n+/g,' | ').slice(0,1800)); await inputs(page);};
await c(page,'Registrar',{w:1000}); await c(page,'Comida',{w:1500});
await typ(page,'Nombre del plato, obligatorio','Molletes');
await typ(page,'Qué comiste, para calcular con IA','2 molletes de bolillo con frijoles refritos y queso oaxaca, con pico de gallo, y un café americano');
gate.open=true; await page.getByLabel('Calcular calorías y macros con IA').last().click(); await page.waitForTimeout(15000); gate.open=false;
await c(page,'Desayuno',{w:500});
await dump('IA');
const b=await page.evaluate(()=>[...document.querySelectorAll('[role=button],button')].filter(e=>e.offsetParent).map(b=>((b.getAttribute('aria-label')||b.innerText||'').trim().replace(/\n/g,' ')).slice(0,70)).filter(Boolean)); console.log(b.slice(-25).join(' || '));
await shot(page,'tmp-molletes');
await ctx.close();
