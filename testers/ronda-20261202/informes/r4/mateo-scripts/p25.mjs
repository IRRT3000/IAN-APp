export default async (page,L)=>{
 await page.getByText('Estudio',{exact:true}).last().click(); await page.waitForTimeout(1500);
 await page.getByText('Materias',{exact:true}).last().click(); await page.waitForTimeout(1200);
 for(const m of ['Cálculo II','Física I','Programación']){
  if(!(await page.getByPlaceholder('Nombre de la materia (ej. Álgebra)').count())) { await page.getByText(/Crear nueva materia/).last().click(); await page.waitForTimeout(800); }
  await L.escribe(page,'Nombre de la materia (ej. Álgebra)',m); await L.clic(page,'Escuela',{w:300}); await L.clic(page,'Guardar materia',{w:1200});
 }
 const t=await L.texto(page); console.log(t.slice(t.lastIndexOf('Gestión de Materias')));
 const s=await L.ls(page); for(const k in s) if(/materia|estudio/i.test(k)) console.log(k,s[k].slice(0,500));
 await page.screenshot({path:L.SHOTS+'/tmp-materias.png'});
}
