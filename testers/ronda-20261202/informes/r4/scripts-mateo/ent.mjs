import {open,text,btns,inputs,shot,c,lab,typ,ls} from './h.mjs';
// node ent.mjs D H M '{"dom":[7,6,5],"fon":[10,9,8],"pla":["60","50","45"]}' prefix
const [d,h,m]=process.argv.slice(2,5).map(Number); const plan=JSON.parse(process.argv[5]); const pre=process.argv[6]||'x';
const {ctx,page}=await open(d,h,m);
const dump=async(tag,n=1500)=>{const t=await text(page); const i=t.lastIndexOf('En curso'); console.log('=== '+tag+'\n'+(i>0?t.slice(i,i+n):t.slice(-n))); console.log('INPUTS',JSON.stringify(await inputs(page)));};
try{
await c(page,'Entrenos',{w:1500}); if(!(await page.getByText('En curso').count())){ await c(page,'Rutinas',{w:1500}); await lab(page,'Empezar rutina Calistenia',{w:2500}); }
await dump('dominadas');
for(const [key,vals,lbl] of [['dom',plan.dom,'Repeticiones'],['fon',plan.fon,'Repeticiones'],['pla',plan.pla,null]]){
  if(key!=='dom'){ await dump(key+' antes'); }
  const ins=await inputs(page);
  for(let i=0;i<vals.length;i++){
    const n=i+1;
    const lab2 = lbl? `${lbl}, serie ${n}` : (ins.find(x=>x.includes('serie '+n)&&!/Peso/.test(x))||'').split('|')[1];
    if(!lab2){console.log('sin campo serie',n); break;}
    await typ(page,lab2,vals[i]);
    await lab(page,'Serie '+n+' hecha',{w:700});
    if(n===1 && key==='dom') { await shot(page,pre+'-serie1'); await dump('tras serie 1',900); }
    await page.clock.fastForward(95000); await page.waitForTimeout(600);
  }
  await dump(key+' terminado',900);
  const b=(await btns(page)).find(x=>/^Guardar y seguir|^Terminar|^Guardar y terminar/.test(x));
  console.log('BOTON SIGUIENTE',b);
  if(b) { await lab(page,b,{w:2000}); }
}
await dump('final',3000); await shot(page,pre+'-final');
}catch(e){console.log('ERROR',e.message.split('\n')[0]); await dump('err',2500); console.log((await btns(page)).slice(-25).join(' || '));}
await ctx.close();
