export default async (page,L)=>{
 await page.waitForTimeout(3000);
 const g=async()=>{const t=await L.texto(page); return t.slice(t.indexOf('Resumen del día'), t.indexOf('Diciembre 2026'));};
 await page.screenshot({path:L.SHOTS+'/03-consejo-tarde.png'});
 await page.getByText('+ 250 ml').last().click(); await page.waitForTimeout(6000);
 console.log('TRAS AGUA:', await g());
 const t=await L.texto(page); console.log(t.slice(0,200));
 const s=await L.ls(page); console.log(s['@fitness_tracker_consejo_diario_v1']?.slice(0,600)); for(const k in s) if(/agua/i.test(k)) console.log(k,s[k].slice(0,200));
}
