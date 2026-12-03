// node run.mjs D H M '[steps]' [ai]  steps: ["c",txt] ["l",label] ["t",label,val] ["shot",n] ["dump"] ["ls",substr] ["w",ms] ["gate",1|0] ["eval",js] ["tab",label] ["dbl",label]
import {open,text,inputs,shot,c,l,typ,ls,btns,gate} from './h.mjs';
const [D,H,M]=process.argv.slice(2,5).map(Number); const steps=JSON.parse(process.argv[5]||'[]');
const mes=process.argv[7]?+process.argv[7]:11, anio=process.argv[8]?+process.argv[8]:2026;
const {ctx,page}=await open(D,H,M,{ai:process.argv[6]==='noai'?false:'gated',mes,anio});
const dump=async(n=4000)=>{let t=await text(page); const k=t.lastIndexOf('Estudio\n'); if(k>0&&n<0) t=t.slice(k+8); console.log('-----DUMP\n'+t.slice(-Math.abs(n)).replace(/\n/g,' | ')); await inputs(page); await btns(page);};
for(const s of steps){ try{
 if(s[0]==='t') await typ(page,s[1],s[2]);
 else if(s[0]==='c') await c(page,s[1],{w:s[2]??1000});
 else if(s[0]==='l') await l(page,s[1],{w:s[2]??1000});
 else if(s[0]==='dbl'){ const e=page.getByLabel(s[1],{exact:true}).last(); await e.click(); await e.click({force:true}); await page.waitForTimeout(s[2]??1000);}
 else if(s[0]==='dblt'){ const e=page.getByText(s[1],{exact:true}).last(); await e.click(); await e.click({force:true}); await page.waitForTimeout(s[2]??1000);}
 else if(s[0]==='shot') await shot(page,s[1]);
 else if(s[0]==='dump') await dump(s[1]);
 else if(s[0]==='key'){ const e=page.getByLabel(s[1],{exact:true}).last(); await e.click(); await e.fill(process.env.GEMINI_KEY||''); await page.waitForTimeout(500);}
 else if(s[0]==='fill'){ const e=page.getByLabel(s[1],{exact:true}).last(); await e.click(); await e.fill(s[2]); await page.waitForTimeout(300);}
 else if(s[0]==='ph'){ const e=page.getByPlaceholder(s[1]).last(); await e.click(); await e.fill(s[2]); await page.waitForTimeout(300);}
 else if(s[0]==='inputs') await inputs(page);
 else if(s[0]==='btns') await btns(page,s[1]);
 else if(s[0]==='w') await page.waitForTimeout(s[1]);
 else if(s[0]==='gate'){ gate.open=!!s[1]; gate.mode=s[2]||'pass'; gate.ms=s[3]; }
 else if(s[0]==='ls'){const o=await ls(page); for(const k in o) if(k.includes(s[1])) console.log('LS',k,o[k].slice(-(s[2]||1500)));}
 else if(s[0]==='lskeys'){const o=await ls(page); console.log(Object.keys(o).join(' '));}
 else if(s[0]==='eval') console.log('EVAL',JSON.stringify(await page.evaluate(s[1])).slice(0,2000));
 else if(s[0]==='tick') { await page.clock.fastForward(s[1]); await page.waitForTimeout(800);} 
 else if(s[0]==='reload'){ await page.reload(); await page.waitForTimeout(3000);} 
 else if(s[0]==='offline'){ await ctx.setOffline(!!s[1]); }
 else if(s[0]==='scroll'){ await page.getByText(s[1]).first().scrollIntoViewIfNeeded(); await page.waitForTimeout(500);} 
} catch(e){ console.log('STEP FAIL',JSON.stringify(s),e.message.split('\n')[0]); } }
await ctx.close();
