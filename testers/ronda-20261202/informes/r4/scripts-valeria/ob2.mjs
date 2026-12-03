import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const {ctx,page}=await open(14,7,45,{ai:false});
const dump=async()=>{const t=await text(page); console.log('-----\n'+t.slice(t.lastIndexOf('Estudio\n')+8)); await inputs(page); const b=await page.evaluate(()=>[...document.querySelectorAll('[role=button],button,[role=radio],[role=switch]')].filter(e=>e.offsetParent).map(b=>((b.getAttribute('aria-label')||b.innerText||'').trim().replace(/\n/g,' ')).slice(0,60)).filter(Boolean)); console.log(b.slice(b.indexOf('Registrar algo')+1).join(' || '));};
const steps=JSON.parse(process.argv[2]||'[]');
for(const s of steps){ if(s[0]==='t') await typ(page,s[1],s[2]); else if(s[0]==='c') await c(page,s[1],{w:1000}); else if(s[0]==='l') {await page.getByLabel(s[1],{exact:true}).last().click(); await page.waitForTimeout(800);} else if(s[0]==='shot') await shot(page,s[1]); else if(s[0]==='ls'){const o=await ls(page); for(const k in o) if(k.includes(s[1])) console.log(k,o[k].slice(0,800));} }
await dump();
await ctx.close();
