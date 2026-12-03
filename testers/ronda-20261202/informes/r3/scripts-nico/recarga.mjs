export default async (page,L,context)=>{
  await L.clic(page,'Registrar',{w:1000}); await L.clic(page,/^ ?Comida/,{w:1200});
  await L.setVal(page,'Nombre del plato, obligatorio','Huevos con jamón'); await L.clic(page,'Desayuno',{w:200});
  await L.setVal(page,'Calorías en kilocalorías','420'); await L.setVal(page,'Proteínas en gramos','28'); await L.setVal(page,'Carbohidratos en gramos','5'); await L.setVal(page,'Grasas en gramos','30');
  await page.getByText('Guardar',{exact:true}).last().click({noWaitAfter:true});
  await page.reload(); await page.waitForTimeout(2500);
  const s=await L.ls(page); console.log('tras recarga:', s['@fitness_tracker_comidas_v1']);
  await L.clic(page,'Nutrición',{w:1200}); const t=await L.texto(page); const i=t.lastIndexOf('Hoy ·'); console.log(t.slice(i,i+200));
};
