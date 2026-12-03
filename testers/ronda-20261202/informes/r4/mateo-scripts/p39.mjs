export default async (page,L)=>{
 await page.getByText('Nutrición',{exact:true}).last().click(); await page.waitForTimeout(1500);
 await page.locator('[role=button]',{hasText:'Torta de milanesa'}).last().click(); await page.waitForTimeout(1500);
 console.log('desc:', await page.getByPlaceholder('Ej. 150 g de pollo, una taza de arroz y ensalada con aceite').last().inputValue());
 await L.escribe(page,'Ej. 25','60'); await L.escribe(page,'Ej. 450','1350');
 await page.locator('[role=button]',{hasText:'Guardar cambios'}).last().click(); await page.waitForTimeout(1500);
 const t=await L.texto(page); console.log(t.slice(t.indexOf('Hoy ·'), t.indexOf('Hoy ·')+200));
 const s=await L.ls(page); const c=JSON.parse(s['@fitness_tracker_comidas_v1']); console.log(c.map(x=>[x.nombre,x.calorias,x.proteinas,x.carbohidratos,x.grasas,x.porcion,x.descripcion]));
}
