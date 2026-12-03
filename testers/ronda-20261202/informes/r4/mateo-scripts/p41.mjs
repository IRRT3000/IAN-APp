export default async (page,L)=>{
 await page.getByText('Estudio',{exact:true}).last().click(); await page.waitForTimeout(1500);
 await page.getByText('Analizar mi día de estudio').last().click(); await page.waitForTimeout(20000);
 const t=await L.texto(page); const i=t.indexOf('Resumen de estudio de hoy'); console.log(t.slice(i, i+3000));
 await page.locator('text=Resumen de estudio de hoy').last().scrollIntoViewIfNeeded();
 await page.screenshot({path:L.SHOTS+'/05-analisis-estudio.png'});
 const s=await L.ls(page); for(const k in s) if(/analisis|resumen_estudio|estudio_ia/i.test(k)) console.log(k,s[k].slice(0,300));
}
