export default async (page,L)=>{
  await L.clic(page,'Entrenos',{w:1500});
  await page.getByText('7',{exact:true}).first().click(); await page.waitForTimeout(1000);
  await page.getByText('Ver progreso',{exact:true}).last().click(); await page.waitForTimeout(1500);
  const t=await L.texto(page); const i=t.lastIndexOf('Progreso\n'); console.log(t.slice(i,i+1400));
  await L.shot(page,'tmp');
};
