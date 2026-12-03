export default async (page,L)=>{
 const [taps, animo]=(process.env.CK||'3,3').split(',').map(Number);
 for(let i=0;i<taps;i++){ await page.getByLabel(taps>0?'Dormir media hora menos':'').click(); await page.waitForTimeout(350);} 
 await page.getByLabel(new RegExp('^Ánimo: '+animo+' de 5')).first().click(); await page.waitForTimeout(1500);
 const s=await L.ls(page); console.log(s['@fitness_tracker_checkin_v1']);
 const t=await L.texto(page); console.log(t.slice(t.indexOf('Tu constancia'), t.indexOf('Diciembre 2026')));
}
