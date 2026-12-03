export default async (page,L)=>{
 await L.clic(page,/Seguir donde lo dejé|Empezar/,{w:1200});
 await page.getByText('Ganar músculo',{exact:true}).last().click(); await page.waitForTimeout(400);
 await L.clic(page,'Guardar perfil',{w:1500});
 console.log(await L.modal(page)); console.log(JSON.stringify(await L.botones(page,20)));
 const s=await L.ls(page); for(const k in s) console.log(k, s[k].slice(0,400));
}
