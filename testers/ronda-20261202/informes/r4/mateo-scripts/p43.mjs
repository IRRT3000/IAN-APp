export default async (page,L)=>{
 await page.getByText('Estudio',{exact:true}).last().click(); await page.waitForTimeout(2000);
 let t=await L.texto(page); let i=t.indexOf('Plan de repaso', t.indexOf('Generado')); console.log(t.slice(i, i+1500));
 await page.getByText('Volver a armar el plan').last().scrollIntoViewIfNeeded(); await page.screenshot({path:L.SHOTS+'/06-plan-repaso.png'});
 const s=await L.ls(page); for(const k in s) if(/repaso/i.test(k)) console.log(k,s[k].slice(0,1200));
}
