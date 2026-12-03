export default async (page,L)=>{
 await page.getByText('Estudio',{exact:true}).last().click(); await page.waitForTimeout(1500);
 const t=await L.texto(page); console.log(t.slice(t.indexOf('Resumen de estudio'), t.indexOf('Resumen de estudio')+300)); let i=t.indexOf('Plan de repaso\nQué'); console.log(t.slice(i,i+300));
 await page.getByText('Plan de repaso').last().scrollIntoViewIfNeeded(); await L.shot(page,'07-plan-repaso-viejo');
}
