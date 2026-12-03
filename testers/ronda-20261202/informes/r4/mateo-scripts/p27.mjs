export default async (page,L)=>{
 await page.getByText('Estudio',{exact:true}).last().click(); await page.waitForTimeout(1500);
 await page.getByText('Cronómetro',{exact:true}).last().click(); await page.waitForTimeout(1200);
 await L.clic(page,'Cálculo II',{w:300}); await L.clic(page,'Empezar',{w:1500});
 await page.clock.fastForward('10:00'); await page.waitForTimeout(800);
 let t=await L.texto(page); console.log('10min:', t.slice(-900)); console.log(JSON.stringify(await L.botones(page,15)));
 await page.screenshot({path:L.SHOTS+'/tmp-crono2.png'});
}
