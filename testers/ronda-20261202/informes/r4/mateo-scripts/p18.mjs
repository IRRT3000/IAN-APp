export default async (page,L)=>{
 for(let i=0;i<3;i++){ await page.getByLabel('Dormir media hora menos').click(); await page.waitForTimeout(500);} 
 await page.getByLabel('Ánimo: 3 de 5, Normal').click(); await page.waitForTimeout(1500);
 const t=await L.texto(page); const i=t.indexOf('Resumen del día'); console.log(t.slice(i,i+700));
 const s=await L.ls(page); for(const k in s) if(/sue|animo|ánimo|bienestar|consejo/i.test(k)) console.log(k, s[k].slice(0,300));
 console.log(Object.keys(s));
}
