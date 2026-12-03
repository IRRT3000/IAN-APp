export default async (page,L)=>{
 await page.getByText('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(2000);
 await page.getByText('Empezar ejercicio').last().click(); await page.waitForTimeout(2000);
 const t=await L.texto(page); const i=t.lastIndexOf('\nEstudio\n'); console.log(t.slice(i, i+2500)); console.log(JSON.stringify(await L.botones(page,40)));
 await page.screenshot({path:L.SHOTS+'/tmp-empezar.png'});
}
