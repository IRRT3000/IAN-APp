// pasos via env ACC (JSON): ["c",txt|"/re/"] ["cx",txt,nth] ["dbl",txt] ["f",label,val] ["fp",placeholder,val] ["k",key] ["p",marca?] ["s",nombre] ["w",ms] ["ls",filtro?] ["ff",ms] ["b"] ["off"] ["on"] ["reload"]
const tx=s=> (typeof s==='string' && s.startsWith('/') && s.endsWith('/')) ? new RegExp(s.slice(1,-1)) : s;
export default async (page,L,context)=>{
  const pasos=JSON.parse(process.env.ACC);
  for(const a of pasos){
    const [op,x,y]=a; console.log('# '+JSON.stringify(a));
    if(op==='c') await L.clic(page,tx(x),{w:y??800});
    else if(op==='cx'){ await page.getByText(tx(x),{exact:true}).nth(y).click(); await page.waitForTimeout(800);} 
    else if(op==='cf'){ await page.getByText(tx(x),{exact:true}).first().click(); await page.waitForTimeout(800);} 
    else if(op==='dbl'){ await page.getByText(tx(x),{exact:true}).last().dblclick(); await page.waitForTimeout(1500);} 
    else if(op==='lab'){ await page.getByLabel(tx(x),{exact:true}).last().click(); await page.waitForTimeout(y??800);} 
    else if(op==='f') await L.setVal(page,tx(x),y);
    else if(op==='fp'){ const f=page.getByPlaceholder(x).last(); await f.click(); await f.fill(y);} 
    else if(op==='type'){ const f=page.getByLabel(x,{exact:true}).last(); await f.click(); await f.pressSequentially(y,{delay:10});} 
    else if(op==='k') await page.keyboard.press(x);
    else if(op==='p'){ const t=await L.texto(page); const i=x? t.lastIndexOf(x):-1; console.log(i>=0? t.slice(i, i+(y||2500)) : t.slice(t.lastIndexOf('Estudio\n')+8).slice(0,y||3000)); }
    else if(op==='all'){ console.log(await L.texto(page)); }
    else if(op==='s') await L.shot(page,x);
    else if(op==='w') await page.waitForTimeout(x);
    else if(op==='ff'){ await page.clock.fastForward(x); await page.waitForTimeout(500);} 
    else if(op==='ls'){ const s=await L.ls(page); for(const k in s) if(!x || k.includes(x)) console.log('LS',k, s[k].slice(0,y||600)); }
    else if(op==='b') console.log(await L.botones(page,x||30));
    else if(op==='in') console.log(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(i=>i.getAttribute('aria-label')+'|'+i.value)));
    else if(op==='off') await context.setOffline(true);
    else if(op==='on') await context.setOffline(false);
    else if(op==='reload'){ await page.reload(); await page.waitForTimeout(2500);} 
    else if(op==='scroll'){ await page.getByText(tx(x),{exact:true}).last().scrollIntoViewIfNeeded(); }
  }
};
