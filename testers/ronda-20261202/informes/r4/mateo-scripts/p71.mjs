export default async (page,L)=>{
 await page.getByText('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(1500);
 await page.getByText('Ver progreso').first().click(); await page.waitForTimeout(2500);
 await page.locator('[role=button]',{hasText:'Usar en mi próxima sesión'}).last().click(); await page.waitForTimeout(1500);
 let t=await L.texto(page); let i=t.indexOf('Mi próxima sesión'); console.log(t.slice(i, i+400)); console.log(t.slice(-200));
 const s=await L.ls(page); for(const k in s) if(/sugeren|objetivo|proxima/i.test(k)) console.log(k, s[k].slice(0,500));
}
