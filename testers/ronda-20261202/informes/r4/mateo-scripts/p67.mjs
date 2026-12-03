export default async (page,L)=>{
 await page.getByText('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(1500);
 await page.getByText('Ver progreso').first().click(); await page.waitForTimeout(2500);
 let t=await L.texto(page); let i=t.indexOf('Mi próxima sesión'); console.log(t.slice(i, i+900));
 console.log(JSON.stringify(await L.botones(page,25)));
 await page.getByText('Mi próxima sesión').last().scrollIntoViewIfNeeded(); await L.shot(page,'09-mi-proxima-sesion');
}
