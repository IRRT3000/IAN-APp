export default async (page,L)=>{
  await L.clic(page,'Entrenos',{w:1500}); 
  await page.getByText('31',{exact:true}).first().click(); await page.waitForTimeout(1000);
  await page.getByText('Ver progreso',{exact:true}).first().click(); await page.waitForTimeout(1500);
  let t=await L.texto(page); let i=t.lastIndexOf('Mi próxima sesión'); console.log(t.slice(i,i+300));
  await page.getByText('Usar en mi próxima sesión',{exact:true}).last().click(); await page.waitForTimeout(800);
  await page.getByText('Quitar',{exact:true}).last().click(); await page.waitForTimeout(800);
  t=await L.texto(page); i=t.lastIndexOf('Mi próxima sesión'); console.log('tras quitar:',t.slice(i,i+300).replace(/\n+/g,' '));
};
