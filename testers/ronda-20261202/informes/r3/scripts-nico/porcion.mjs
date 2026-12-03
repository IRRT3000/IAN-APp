const inp=async page=>console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].slice(-4).map(i=>i.getAttribute('aria-label')+'|'+i.value)));
export default async (page,L)=>{
  await L.clic(page,'Registrar',{w:1000}); await L.clic(page,/^ ?Comida/,{w:1200});
  await L.setVal(page,'Nombre del plato, obligatorio','Torta de milanesa'); await L.clic(page,'Comida',{w:200});
  await L.setVal(page,'Calorías en kilocalorías','650'); await L.setVal(page,'Proteínas en gramos','30'); await L.setVal(page,'Carbohidratos en gramos','70'); await L.setVal(page,'Grasas en gramos','28');
  await page.getByText('Guardar',{exact:true}).last().click(); await page.waitForTimeout(1500);
  await page.getByText('Torta de milanesa',{exact:true}).last().click(); await page.waitForTimeout(1200);
  await L.setVal(page,'Proteínas en gramos','45'); await L.setVal(page,'Calorías en kilocalorías','710'); console.log('editado:'); await inp(page);
  await page.getByText('1',{exact:true}).last().click(); await page.waitForTimeout(600); console.log('tras tocar 1:'); await inp(page);
  await L.shot(page,'11-porcion-borra-edicion');
  await L.clic(page,'Cancelar');
};
