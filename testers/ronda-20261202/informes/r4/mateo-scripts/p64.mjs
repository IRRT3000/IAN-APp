export default async (page,L)=>{
 await page.getByText('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(1500);
 await page.getByText('Ver progreso').first().click(); await page.waitForTimeout(2500);
 const t=await L.texto(page); const i=t.indexOf('Mi próxima sesión'); console.log(i, t.slice(Math.max(0,i-300), i+1500));
 console.log(JSON.stringify(await L.botones(page,25)));
}
