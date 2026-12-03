export default async (page,L)=>{
 await page.waitForTimeout(2500);
 await page.getByText('Registrar comida').last().click(); await page.waitForTimeout(1500);
 await L.escribe(page,'Ej. Pollo con arroz','Torta de milanesa');
 await L.escribe(page,'Ej. 150 g de pollo, una taza de arroz y ensalada con aceite','Torta de milanesa de res con frijoles, aguacate y un refresco de cola de 600 ml');
 await L.clic(page,'Comida',{w:300});
 console.log(await page.evaluate(()=>{ const els=[...document.querySelectorAll('[role=button]')].filter(e=>/Calcular con IA/.test(e.innerText)); return els.map(e=>e.outerHTML.slice(0,300)); }));
 const el=page.locator('[role=button]',{hasText:'Calcular con IA'}).last(); await el.click(); await page.waitForTimeout(15000);
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(e=>e.placeholder+'|'+e.value)));
 const t=await L.texto(page); console.log(t.slice(t.lastIndexOf('Registrar comida')).slice(0,900));
 await page.screenshot({path:L.SHOTS+'/tmp-comida-ia.png'});
}
