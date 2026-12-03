export default async (page,L)=>{
 const g=async()=>{const t=await L.texto(page); return t.slice(t.indexOf('Resumen del día'), t.indexOf('Diciembre 2026'));};
 await page.getByLabel('Dormir media hora menos').click(); await page.waitForTimeout(800);
 console.log('A:',await g());
 const o=page.getByLabel('Ver otra tarjeta del día'); if(await o.count()){ await o.click(); await page.waitForTimeout(8000);} console.log('B:',await g());
 await page.screenshot({path:L.SHOTS+'/tmp-consejo-man.png'});
}
