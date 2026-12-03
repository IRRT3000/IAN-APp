export default async (page,L)=>{
 await page.getByText('Nutrición',{exact:true}).last().click(); await page.waitForTimeout(1500);
 await page.locator('[role=button]',{hasText:'Torta de milanesa'}).last().click(); await page.waitForTimeout(1500);
 await L.escribe(page,'Ej. 25','60'); await L.escribe(page,'Ej. 450','500');
 await page.waitForTimeout(600);
 let t=await L.texto(page); let i=t.lastIndexOf('Calorías y macros'); console.log('A:',t.slice(i, i+400));
 await page.locator('[role=button]',{hasText:'Guardar cambios'}).last().click(); await page.waitForTimeout(1200);
 t=await L.texto(page); i=t.lastIndexOf('Calorías y macros'); console.log('B:',t.slice(i, i+900));
 await page.screenshot({path:L.SHOTS+'/04-aviso-kcal-no-cuadran.png'});
 console.log(JSON.stringify(await L.botones(page,8)));
 const s=await L.ls(page); for(const k in s) if(/comida/i.test(k)) console.log(k,s[k].slice(0,300));
}
