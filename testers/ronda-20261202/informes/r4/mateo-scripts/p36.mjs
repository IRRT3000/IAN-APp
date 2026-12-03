export default async (page,L)=>{
 await page.getByText('Nutrición',{exact:true}).last().click(); await page.waitForTimeout(1500);
 await page.locator('[role=button]',{hasText:'Torta de milanesa'}).last().click(); await page.waitForTimeout(1500);
 let t=await L.texto(page); const i=t.lastIndexOf('\nEstudio\n'); console.log(t.slice(i, i+1500));
 console.log(JSON.stringify(await L.botones(page,30)));
}
