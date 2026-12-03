export default async (page,L)=>{
 await page.getByText('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(2000);
 await page.getByText(/Terminar y guardar ejercicio/).last().click(); await page.waitForTimeout(2000);
 let t=await L.texto(page); console.log(t.slice(t.indexOf('Hoy ·')));
 const s=await L.ls(page); for(const k in s) if(/entren|ejerc/i.test(k)) console.log(k, s[k].slice(0,1200));
}
