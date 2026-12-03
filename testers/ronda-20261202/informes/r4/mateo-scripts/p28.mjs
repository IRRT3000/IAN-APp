export default async (page,L)=>{
 const s=await L.ls(page); for(const k in s) if(/crono|sesion|estudio/i.test(k)) console.log(k,s[k].slice(0,300));
 await page.getByText('Estudio',{exact:true}).last().click(); await page.waitForTimeout(1500);
 const t=await L.texto(page); console.log(t.slice(t.indexOf('Materias'), t.indexOf('Materias')+600));
 await page.screenshot({path:L.SHOTS+'/tmp-crono3.png'});
}
