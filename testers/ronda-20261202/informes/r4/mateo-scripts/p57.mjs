export default async (page,L)=>{
 await page.getByText('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(2000);
 let t=await L.texto(page); console.log(t.slice(t.indexOf('Ejercicios'), t.indexOf('Ejercicios')+1800));
 console.log(JSON.stringify(await L.botones(page,30)));
}
