export default async (page,L)=>{
  await L.clic(page,'Entrenos',{w:1500});
  const b=page.getByText('Analizar mi sesión',{exact:true}).last(); await b.scrollIntoViewIfNeeded(); await L.shot(page,'tmp-a');
  const before=await L.texto(page); await b.click(); await page.waitForTimeout(2500);
  const after=await L.texto(page); console.log('cambió:',before!==after); console.log(after.slice(-600));
  await L.shot(page,'tmp-b');
};
