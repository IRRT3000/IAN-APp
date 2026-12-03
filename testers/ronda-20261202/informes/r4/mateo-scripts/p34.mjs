export default async (page,L)=>{
 await page.waitForTimeout(2500);
 await page.getByText('Registrar comida').last().click(); await page.waitForTimeout(1500);
 await L.escribe(page,'Ej. Pollo con arroz','Torta de milanesa');
 await L.escribe(page,'Ej. 150 g de pollo, una taza de arroz y ensalada con aceite','Torta de milanesa de res con frijoles, aguacate y un refresco de cola de 600 ml');
 await L.clic(page,'Comida',{w:300});
 await page.getByText(/Calcular con IA/).last().click(); await page.waitForTimeout(12000);
 const t=await L.texto(page); console.log(t.slice(t.lastIndexOf('Registrar comida')));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(e=>e.placeholder+'|'+e.value)));
 await page.screenshot({path:L.SHOTS+'/tmp-comida-ia.png'});
}
