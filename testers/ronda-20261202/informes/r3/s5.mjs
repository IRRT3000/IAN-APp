import {abrir,texto,ls,cola,clic,escribe,botones,hacerEjercicio,SHOTS} from './lib-andres.mjs';
const {context,page,errs}=await abrir(new Date(2026,11,7,20,5));
await clic(page,'Entrenos',{w:1500});
await page.getByLabel(/Semana anterior/i).click(); await page.waitForTimeout(800);
const reg=async(dia,ej,series)=>{
  await clic(page,dia);
  await page.getByText('Añadir ejercicio',{exact:true}).first().click(); await page.waitForTimeout(1000);
  await page.getByText(ej,{exact:true}).first().click(); await page.waitForTimeout(1000);
  await hacerEjercicio(page,series,{descanso:1000});
  await clic(page,/Terminar y guardar ejercicio/,{w:1200});
};
await reg(/^L\s*30$/,'Press de banca plano con barra',[[67.5,8],[67.5,8],[67.5,8]]);
await reg(/^L\s*30$/,'Press militar de pie con barra',[[40,8],[40,8],[40,8]]);
await reg(/^J\s*3$/,'Press de banca plano con barra',[[70,8],[70,7],[70,7]]);
await reg(/^J\s*3$/,'Press militar de pie con barra',[[42.5,7],[42.5,7],[42.5,6]]);
let t=await texto(page); console.log(t.slice(t.lastIndexOf('Viendo el')).slice(0,900));
await page.screenshot({path:'/tmp/claude-0/a5.png'});
console.log(errs);
await context.close();
