export default async (page,L)=>{
 const g=async()=>{const t=await L.texto(page); const i=t.indexOf('Resumen del día'); return t.slice(i,i+600).split('Diciembre 2026')[0];};
 console.log('A:',await g());
 await page.getByLabel('Resumen del día').click(); await page.waitForTimeout(4000); console.log('B:',await g());
 for(let k=0;k<3;k++){ const o=page.getByLabel('Ver otra tarjeta del día'); if(!(await o.count())) break; await o.click(); await page.waitForTimeout(5000); console.log('C'+k+':',await g()); }
 await L.shot(page,'tmp-consejo');
}
