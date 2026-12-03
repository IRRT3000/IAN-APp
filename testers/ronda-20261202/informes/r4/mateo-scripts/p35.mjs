export default async (page,L)=>{
 await page.waitForTimeout(2500);
 await page.getByText('Registrar comida').last().click(); await page.waitForTimeout(1500);
 await L.escribe(page,'Ej. Pollo con arroz','Torta de milanesa');
 await L.escribe(page,'Ej. 150 g de pollo, una taza de arroz y ensalada con aceite','Torta de milanesa de res con frijoles, aguacate y un refresco de cola de 600 ml');
 await L.clic(page,'Comida',{w:300});
 // sin IA esta vez: valores que ya me dio
 await L.escribe(page,'Ej. 450','1450'); await L.escribe(page,'Ej. 25','50'); await L.escribe(page,'Ej. 50','195'); await L.escribe(page,'Ej. 15','52');
 await page.locator('[role=button]',{hasText:'Guardar'}).last().click(); await page.waitForTimeout(1500);
 let t=await L.texto(page); console.log(t.slice(t.indexOf('Calorías'), t.indexOf('Calorías')+200)); console.log(t.slice(t.indexOf('Hoy ·'), t.indexOf('Hoy ·')+300));
 // abrir para editar
 await page.getByText('Torta de milanesa').last().click(); await page.waitForTimeout(1500);
 t=await L.texto(page); console.log('EDIT:', t.slice(t.lastIndexOf('Inicio\n\nEntrenos')+60));
 console.log(JSON.stringify(await L.botones(page,30)));
}
