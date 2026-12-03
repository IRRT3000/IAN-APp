import {open,text,btns,inputs,shot,c,typ} from './h.mjs';
const {ctx,page}=await open(14,7,30,{ai:false});
const dump=async()=>{const t=await text(page); console.log('-----\n'+t.slice(t.lastIndexOf('Estudio\n')+8)); await inputs(page); const b=await page.evaluate(()=>[...document.querySelectorAll('[role=button],button,[role=radio],[role=switch]')].filter(e=>e.offsetParent).map(b=>((b.getAttribute('aria-label')||b.innerText||'').trim().replace(/\n/g,' ')).slice(0,60)).filter(Boolean)); console.log(b.slice(b.indexOf('Registrar algo')+1).join(' || '));};
for(const x of ['Empezar','Seguir donde lo dejé']) if(await page.getByText(x,{exact:true}).count()) await c(page,x,{w:1500});
const steps=JSON.parse(process.argv[2]||'[]');
for(const s of steps){ if(s[0]==='t') await typ(page,s[1],s[2]); else if(s[0]==='c') await c(page,s[1],{w:1000}); else if(s[0]==='l') {await page.getByLabel(s[1],{exact:true}).last().click(); await page.waitForTimeout(800);} else if(s[0]==='shot') await shot(page,s[1]); }
await dump();
await ctx.close();
