export default async (page,L)=>{
 const g=async()=>{const t=await L.texto(page); return t.slice(t.indexOf('Tu constancia'), t.indexOf('Diciembre 2026'));};
 console.log('A:',await g());
 for(let i=0;i<4;i++){ await page.getByLabel('Dormir media hora menos').click(); await page.waitForTimeout(400);} // desde 7 → 5
 await page.getByLabel('Ánimo: 2 de 5, Mal').click(); await page.waitForTimeout(6000);
 console.log('B:',await g());
 const s=await L.ls(page); console.log(s['@fitness_tracker_checkin_v1']);
}
