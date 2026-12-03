export default async (page,L)=>{
 await page.getByText('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(1500);
 await page.getByText('Ver progreso').first().click(); await page.waitForTimeout(2500);
 await page.locator('[role=button]',{hasText:'Explicar con IA'}).last().click(); await page.waitForTimeout(15000);
 let t=await L.texto(page); let i=t.indexOf('Mi próxima sesión'); console.log(t.slice(i, i+1500));
 await page.getByText('Mi próxima sesión').last().scrollIntoViewIfNeeded(); await L.shot(page,'10-explicar-con-ia');
}
