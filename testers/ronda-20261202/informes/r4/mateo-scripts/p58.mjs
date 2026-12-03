export default async (page,L)=>{
 await page.getByText('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(1500);
 await page.getByText('Rutinas',{exact:true}).last().click(); await page.waitForTimeout(1500);
 const t=await L.texto(page); console.log(t.slice(t.lastIndexOf('\nEstudio\n')));
 console.log(JSON.stringify(await L.botones(page,20)));
}
