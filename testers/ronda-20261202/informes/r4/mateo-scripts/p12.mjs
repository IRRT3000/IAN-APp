export default async (page,L)=>{
 await L.clic(page,'Terminar mis metas',{w:1200});
 await L.clic(page,'Continuar',{w:1000});
 await page.getByText(/^Ligera/).last().click(); await page.waitForTimeout(300);
 await L.clic(page,'Continuar',{w:1000});
 await L.clic(page,'2',{w:300}); await L.clic(page,'Continuar',{w:1000});
 await page.getByText(/^Ganar 0,25/).last().click(); await page.waitForTimeout(300); await L.clic(page,'Continuar',{w:1000});
 for(let i=0;i<4;i++){ const m=await L.modal(page); console.log('=== PASO', i, m); const b=await L.botones(page,12); console.log(JSON.stringify(b));
   if(!/Continuar|Guardar|Listo|Terminar/.test(b.join('|'))) break;
   const last=b.filter(x=>/Continuar|Guardar|Listo|Terminar/.test(x)).pop().trim(); 
   if(/Proteína/.test(m)) await page.getByText(/^Normal/).last().click();
   await page.getByText(/^(Continuar|Guardar|Listo|Terminar)/).last().click(); await page.waitForTimeout(1200); }
 const s=await L.ls(page); console.log(s['@fitness_tracker_perfil_v1']);
}
