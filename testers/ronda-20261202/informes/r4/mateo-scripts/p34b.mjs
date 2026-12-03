export default async (page,L)=>{
 await page.waitForTimeout(2500);
 await page.getByText('Registrar comida').last().click(); await page.waitForTimeout(1500);
 await L.escribe(page,'Ej. Pollo con arroz','Torta de milanesa');
 await L.escribe(page,'Ej. 150 g de pollo, una taza de arroz y ensalada con aceite','Torta de milanesa de res con frijoles, aguacate y un refresco de cola de 600 ml');
 await L.clic(page,'Comida',{w:300});
 const b=page.getByRole('button',{name:/Calcular con IA/}); console.log('n',await b.count(), await b.first().getAttribute('aria-disabled'), await b.first().getAttribute('aria-label'));
 await b.first().click(); await page.waitForTimeout(15000);
 const t=await L.texto(page); console.log(t.slice(t.lastIndexOf('Registrar comida')));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(e=>e.placeholder+'|'+e.value)));
 await page.screenshot({path:L.SHOTS+'/tmp-comida-ia.png'});
}
