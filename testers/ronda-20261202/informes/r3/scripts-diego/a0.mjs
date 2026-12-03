import {texto,botones} from './lib.mjs';
export default async (page)=>{ console.log(await texto(page)); console.log(await botones(page,40)); await page.screenshot({path:'../Diego-r3-capturas/01-inicio.png'}); }
