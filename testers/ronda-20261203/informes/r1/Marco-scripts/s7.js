const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,0);
 await page.getByText('Seguir donde lo dejé').click();
 await page.waitForTimeout(700);
 const p=page.getByLabel('Peso en kilos',{exact:true});
 await p.click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete');
 for(const ch of '84,5'){ await page.keyboard.type(ch,{delay:300}); await page.waitForTimeout(300); console.log(ch,'->',await p.inputValue()); }
 await p.fill('84,5'); console.log('fill->',await p.inputValue());
 const o=page.getByLabel(/Peso objetivo/);
 await o.fill('88'); console.log('obj fill->',await o.inputValue());
 await shot(page,'07-estatura-fill');
 await page.getByText('Continuar',{exact:true}).click();
 await page.waitForTimeout(600);
 const t=await page.innerText('body');const k=t.indexOf('Primeros pasos');console.log(t.slice(k,k+900).replace(/\n+/g,' / '));
 await shot(page,'07-onb-p5');
 await context.close();
})();
