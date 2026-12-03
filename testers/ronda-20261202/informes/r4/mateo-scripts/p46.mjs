export default async (page,L)=>{
 await page.getByText('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(2000);
 const t=await L.texto(page); console.log(t.slice(0,2500)); console.log(JSON.stringify(await L.botones(page,40)));
 await page.screenshot({path:L.SHOTS+'/tmp-entrenos.png'});
}
