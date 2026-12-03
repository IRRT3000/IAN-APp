export default async (page,L)=>{
  await L.clic(page,'Entrenos',{w:1500});
  await page.getByText('8',{exact:true}).first().click(); await page.waitForTimeout(1000);
  await page.getByText('Ver progreso',{exact:true}).first().click(); await page.waitForTimeout(1500);
  const t=await L.texto(page); const i=t.lastIndexOf('INICIO → AHORA'); console.log(t.slice(i,i+1600));
  const b=page.getByText('Mi próxima sesión',{exact:true}).last(); await b.scrollIntoViewIfNeeded(); await page.mouse.wheel(0,250); await page.waitForTimeout(500); await L.shot(page,'08-mi-proxima-sesion');
  console.log(await L.botones(page,12));
};
