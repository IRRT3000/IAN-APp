const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,22,30);
 await page.getByText('Anotar',{exact:true}).first().click(); await page.waitForTimeout(900);
 const mas=page.getByLabel('Dormir media hora más');
 await mas.click(); await page.waitForTimeout(300);
 await shot(page,'33-sueno-1click');
 const read=async()=>await page.evaluate(()=>{const e=[...document.querySelectorAll('*')].find(x=>x.innerText&&x.innerText.startsWith('Dormiste')&&x.innerText.length<40);return e&&e.innerText.replace(/\n/g,' ')});
 console.log('1 click:',await read());
 for(let i=0;i<14;i++){await mas.click(); await page.waitForTimeout(80);}
 console.log('15 clicks:',await read());
 await shot(page,'33-sueno-15');
 await context.close();
})();
