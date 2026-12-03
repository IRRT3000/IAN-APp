export default async (page,L)=>{
  await L.clic(page,'Registrar',{w:1000});
  await page.getByText('Otra cantidad',{exact:true}).last().click(); await page.waitForTimeout(500);
  const f=page.getByLabel('Otra cantidad de agua, en mililitros, de 50 a 2000'); await f.click(); await f.fill('300');
  await page.getByText('Sumar',{exact:true}).last().click(); await page.waitForTimeout(600);
  await page.getByText('Deshacer',{exact:true}).last().dblclick(); await page.waitForTimeout(1200);
  const t=await L.texto(page); const i=t.lastIndexOf('Agua\n'); console.log(t.slice(i,i+200).replace(/\n+/g,' '));
  const s=await L.ls(page); console.log(s['@fitness_tracker_agua_v1']);
};
