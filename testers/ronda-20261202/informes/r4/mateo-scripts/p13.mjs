export default async (page,L)=>{
 await L.clic(page,'Terminar mis metas',{w:1200});
 for(let i=0;i<8;i++){ const m=await L.modal(page); if(/Tu meta diaria/.test(m)) break;
   if(/Actividad diaria/.test(m)) await page.getByText(/^Ligera/).last().click();
   if(/días entrenas/.test(m)) await L.clic(page,'2',{w:300});
   if(/ritmo/.test(m)) await page.getByText(/^Ganar 0,25/).last().click();
   if(/Proteína/.test(m)) await page.getByText(/^Normal/).last().click();
   await page.getByText(/^Continuar/).last().click(); await page.waitForTimeout(1000); }
 await L.shot(page,'02-meta-diaria');
 const b=page.getByText(/Guardar metas/); console.log('n', await b.count());
 await b.last().scrollIntoViewIfNeeded(); await b.last().click({force:true}); await page.waitForTimeout(1500);
 console.log((await L.texto(page)).slice(0,500));
 const s=await L.ls(page); console.log(s['@fitness_tracker_perfil_v1']);
}
