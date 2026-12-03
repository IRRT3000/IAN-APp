import {abrir,texto,ls,cola,clic,escribe,botones} from './lib-andres.mjs';
const {context,page,errs}=await abrir(new Date(2026,11,7,7,37));
await clic(page,'Terminar mis metas',{w:1200});
await clic(page,/^Continuar/);
await clic(page,/^Ligera/); await clic(page,/^Continuar/);
await clic(page,'5'); await clic(page,/^Continuar/);
await clic(page,/^Ganar 0,25 kg/); 
for(let i=0;i<6;i++){
  const k=page.getByText(/^(Continuar|Guardar|Ver mis metas|Calcular|Listo)/); if(!(await k.count())) break; await k.last().click(); await page.waitForTimeout(900);
  const c=await cola(page,'Tus metas'); console.log('=====\n'+c.slice(0,1500));
  console.log(await botones(page,10));
}
console.log(await texto(page).then(t=>t.split('\n').filter(Boolean).slice(-40).join('\n')));
await page.screenshot({path:'/tmp/claude-0/a1.png'});
console.log(errs);
await context.close();
