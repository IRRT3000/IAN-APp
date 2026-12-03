// node run.mjs D H M '[["c","texto"],["t","label","valor"],["l","aria"],["w",ms],["shot","nombre"],["dump"],["ls","clave"],["key","selectorLabel"]]'
import {open,text,inputs,labels,c,typ,ls,SHOT} from './h.mjs';
const [D,H,M]=process.argv.slice(2,5).map(Number); const acts=JSON.parse(process.argv[5]||'[]');
const {ctx,page}=await open(2026,11,D,H,M);
async function dump(n=3500){let t=await text(page);const i=t.lastIndexOf('Estudio\n');console.log('-----\n'+t.slice(i>0&&i<t.length-50?i+8:0).slice(0,n).replace(/\n/g,' | ')); await inputs(page); console.log((await labels(page)).filter(l=>!/de diciembre|Leyenda del mapa|^Mapa de/.test(l)).slice(-40).join(' ; '));}
try{
for(const a of acts){
  const [k,x,y]=a;
  if(k==='c') await c(page,x);
  else if(k==='cf') await page.getByText(x,{exact:false}).last().click({timeout:6000}).then(()=>page.waitForTimeout(800));
  else if(k==='c0') await page.getByText(x,{exact:true}).first().click({timeout:6000}).then(()=>page.waitForTimeout(800));
  else if(k==='t') await typ(page,x,y);
  else if(k==='l') {await page.getByLabel(x,{exact:true}).last().click({timeout:6000}); await page.waitForTimeout(900);}
  else if(k==='lr') {await page.getByLabel(new RegExp(x)).first().click({timeout:6000}); await page.waitForTimeout(900);}
  else if(k==='w') await page.waitForTimeout(x);
  else if(k==='shot') await page.screenshot({path:SHOT+'/'+x+'.png'});
  else if(k==='tmp') await page.screenshot({path:'/tmp/claude-0/'+x+'.png'});
  else if(k==='dump') await dump(x||3500);
  else if(k==='full') console.log((await text(page)).replace(/\n/g,' | ').slice(0,x||6000));
  else if(k==='ls'){const s=await ls(page); if(x) {for(const kk in s) if(kk.includes(x)) console.log(kk,'=',s[kk].slice(0,y||1500));} else console.log(Object.keys(s).join(', '));}
  else if(k==='key'){const e=page.getByLabel(x).last(); await e.click(); await page.waitForTimeout(300); await e.fill(process.env.GEMINI_KEY||''); await page.waitForTimeout(500);}
  else if(k==='scroll'){await page.mouse.wheel(0,x); await page.waitForTimeout(600);}
}
}catch(e){console.log('ERR',e.message.split('\n')[0]); await dump();}
await ctx.close();
