export default async (page,L)=>{
 await page.getByText('Nutrición',{exact:true}).last().click(); await page.waitForTimeout(1500);
 await page.locator('[role=button]',{hasText:'Torta de milanesa'}).last().click(); await page.waitForTimeout(1500);
 const v=async(tag)=>console.log(tag, JSON.stringify(await page.evaluate(()=>['Ej. 450','Ej. 25','Ej. 50','Ej. 15'].map(p=>[...document.querySelectorAll(`input[placeholder="${p}"]`)].pop()?.value))));
 await v('inicio');
 await L.escribe(page,'Ej. 25','60'); await L.escribe(page,'Ej. 450','1350'); await v('editado');
 await L.clic(page,'1',{w:500}); await v('tras 1');
 await L.clic(page,'½',{w:500}); await v('tras ½');
 await L.clic(page,'1',{w:500}); await v('tras 1 otra vez');
 await L.escribe(page,'Ej. 450','500'); await page.waitForTimeout(600); await v('kcal 500');
 let t=await L.texto(page); const i=t.lastIndexOf('Editar comida'); console.log(t.slice(i+300, i+1100));
 await page.screenshot({path:L.SHOTS+'/04-aviso-kcal-no-cuadran.png'});
}
