const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,0);
 await page.getByText('Seguir donde lo dejé').click();
 await page.waitForTimeout(700);
 await shot(page,'08-obj');
 await page.getByText('Ganar músculo',{exact:true}).click();
 await shot(page,'08-obj-sel');
 await page.getByText('Guardar perfil').click();
 await page.waitForTimeout(1500);
 await shot(page,'08-tras-alta');
 console.log((await page.innerText('body')).slice(0,1500).replace(/\n+/g,' / '));
 await context.close();
})();
