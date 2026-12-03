export default async (page,L)=>{
 await page.getByText('Estudio',{exact:true}).last().click(); await page.waitForTimeout(1500);
 const b=page.locator('[role=button]',{hasText:'Plan de repaso'}).last(); await b.click(); await page.waitForTimeout(2500);
 let t=await L.texto(page); let i=t.lastIndexOf('Plan de repaso'); console.log(t.slice(i-200, i+1500));
 console.log(JSON.stringify(await L.botones(page,15)));
}
