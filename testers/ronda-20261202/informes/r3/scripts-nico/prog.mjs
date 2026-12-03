export default async (page,L)=>{
  await L.clic(page,'Entrenos',{w:1500});
  await page.getByText('8',{exact:true}).first().click(); await page.waitForTimeout(1000);
  let t=await L.texto(page); let i=t.lastIndexOf('Ejercicios\n'); console.log(t.slice(i,i+500).replace(/\n+/g,' '));
  await page.getByText('Ver progreso',{exact:true}).first().click(); await page.waitForTimeout(1500);
  t=await L.texto(page); i=t.lastIndexOf('Estudio\n'); console.log(t.slice(i+8,i+3000));
  await L.shot(page,'tmp');
};
