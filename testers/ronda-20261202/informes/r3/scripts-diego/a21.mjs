import {irEntrenos,T} from './lib.mjs';
export default async (page)=>{ let t=await T(page); console.log('INICIO:', t.slice(0,600).replace(/\n+/g,' ')); await irEntrenos(page); t=await T(page); let i=t.indexOf('Ejercicios'); console.log('ENTRENOS:', t.slice(i,i+700).replace(/\n+/g,' ')); await page.screenshot({path:'../Diego-r3-capturas/tmp-reabrir.png'}); }
