export default async (page,L,context)=>{
  await context.setOffline(true);
  await page.getByText('Muy mal',{exact:true}).last().click(); await page.waitForTimeout(400);
  await page.getByText('Muy bien',{exact:true}).last().click(); await page.waitForTimeout(400);
  const mas=page.getByLabel('Dormir media hora más',{exact:true}).last(); await mas.click(); await page.waitForTimeout(500);
  let t=await L.texto(page); let i=t.indexOf('Dormiste'); console.log('primer + desde vacío:',t.slice(i,i+30).replace(/\n+/g,' '));
  console.log(await page.evaluate(()=>localStorage.getItem('@fitness_tracker_checkin_v1')));
  await L.clic(page,'Registrar',{w:900}); const b=page.getByText('500 ml',{exact:true}).last(); await b.click(); await b.click(); await page.waitForTimeout(500);
  console.log(await page.evaluate(()=>localStorage.getItem('@fitness_tracker_agua_v1')));
};
