export default async (page,L)=>{
 await page.getByText('Estudio',{exact:true}).last().click(); await page.waitForTimeout(1500);
 let t=await L.texto(page); let i=t.indexOf('Plan de repaso\nQué'); console.log('ANTES:', t.slice(i, i+600));
 await page.getByText('Volver a armar el plan').last().click(); await page.waitForTimeout(6000);
 t=await L.texto(page); i=t.indexOf('Plan de repaso\nQué'); console.log('DESPUÉS:', t.slice(i, i+700));
 await page.getByText(/Plan de repaso/).last().scrollIntoViewIfNeeded().catch(()=>{});
 await page.screenshot({path:L.SHOTS+'/tmp-plan-offline.png'});
}
