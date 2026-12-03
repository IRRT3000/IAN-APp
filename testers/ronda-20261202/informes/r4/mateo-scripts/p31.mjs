export default async (page,L)=>{
 await page.waitForTimeout(6000);
 const t=await L.texto(page); console.log(t.slice(t.indexOf('Tu constancia'), t.indexOf('Diciembre 2026')));
 const s=await L.ls(page); console.log(Object.keys(s).join(' '));
}
