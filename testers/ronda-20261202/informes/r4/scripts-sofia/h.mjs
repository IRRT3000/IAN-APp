import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
export const OUT='/home/user/IAN-APp/testers/ronda-20261202/informes/r4';
export const SHOT=OUT+'/Sofia-r4-capturas';
export let AICALLS=0;
export async function open(y,m,d,h,mi){
  const ctx=await chromium.launchPersistentContext('/tmp/ixn-perfiles/r4-sofia',{viewport:{width:412,height:915}});
  if(process.env.NOAI) await ctx.route('https://generativelanguage.googleapis.com/**', r=>{console.log('AIBLOCKED');r.abort();});
  if(process.env.BLOCKCONSEJO) await ctx.route('https://generativelanguage.googleapis.com/**', r=>{const b=(r.request().postData()||''); if(/consejo del d[ií]a|"accion"|consejo/i.test(b)&&/titulo/.test(b)){console.log('CONSEJOBLOCKED');return r.abort();} return r.continue();});
  const page=ctx.pages()[0]||await ctx.newPage();
  page.on('pageerror',e=>console.log('PAGEERROR',e.message));
  page.on('request',r=>{ if(r.url().includes('generativelanguage.googleapis.com')){AICALLS++; console.log('AICALL',new URL(r.url()).pathname);} });
  await page.clock.install({time:new Date(y,m,d,h,mi)});
  await page.goto('http://127.0.0.1:8099');
  await page.waitForTimeout(3000);
  return {ctx,page};
}
export async function text(page){ return (await page.locator('body').innerText()).replace(/\n{2,}/g,'\n'); }
export async function ls(page){ return await page.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i); if(/key|clave|api|gemini/i.test(k)) continue; o[k]=localStorage.getItem(k);}return o;}); }
export async function tail(page,n=60){const t=await text(page);const i=t.lastIndexOf('Estudio\n');console.log('-----\n'+t.slice(i+8).split('\n').slice(0,n).join('\n'));}
export async function inputs(page){console.log(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].filter(e=>e.offsetParent).map(e=>e.placeholder+'|'+e.getAttribute('aria-label')+'|'+((/AIza/.test(e.value)||/clave/i.test(e.getAttribute('aria-label')||''))?'***':e.value))));}
export async function labels(page){return await page.evaluate(()=>[...document.querySelectorAll('[aria-label]')].filter(e=>e.offsetParent).map(e=>e.getAttribute('aria-label')));}
export async function c(page,t,opt={}){await page.getByText(t,{exact:true,...opt}).last().click({timeout:6000,...(opt.force?{force:true}:{})});await page.waitForTimeout(800);}
export async function typ(page,label,v){const e=page.getByLabel(label,{exact:true}).last();await e.click();await page.waitForTimeout(400);await e.press('Control+a');await e.press('Backspace');await e.type(v,{delay:40});await page.waitForTimeout(300);}
