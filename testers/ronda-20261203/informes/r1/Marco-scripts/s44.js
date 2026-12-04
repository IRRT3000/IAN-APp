const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(3,8,0);
 await page.waitForTimeout(800);
 await page.getByText('Terminar mis metas').click(); await page.waitForTimeout(1000);
 await page.getByPlaceholder('dd').click(); await page.waitForTimeout(400); await page.keyboard.type('10',{delay:80});
 await page.getByPlaceholder('mm').click(); await page.waitForTimeout(400); await page.keyboard.type('03',{delay:80});
 await page.getByPlaceholder('aaaa').click(); await page.waitForTimeout(400); await page.keyboard.type('2019',{delay:80});
 await shot(page,'44-fecha');
 for(let i=2;i<=8;i++){
  await page.getByText('Continuar',{exact:true}).click().catch(()=>{}); await page.waitForTimeout(700);
  const t=await page.innerText('body'); const k=t.lastIndexOf('Tus metas');
  console.log('--- paso',i,t.slice(k,k+650).replace(/\n+/g,' / '));
  await shot(page,'44-paso'+i);
  // pick first radio if any
  const radios=page.getByRole('radio'); const n=await radios.count();
  if(n){ await radios.nth(1).click().catch(()=>{}); await page.waitForTimeout(300);}
 }
 await context.close();
})();
