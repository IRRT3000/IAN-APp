/**
 * Spec 296: un test que no deja volver las cajas decorativas.
 * Lectura estática (sin renders) de todos los `.js` y `.jsx` de `src/`.
 * Caja: bloque de estilo hoja con `backgroundColor` de superficie y `borderRadius` o `borderWidth` distinto de 0
 * (un `borderWidth: TOKENS.borders.width` cuenta como distinto de 0). Alias aceptados delante del color:
 * `TOKENS.colors.`, `colors.` y `C.`; un cuarto test avisa si aparece otro alias.
 * Límite conocido: solo se miran bloques hoja; la única llave interna que se ignora es `shadowOffset: {…}`.
 * La lista de permitidas está en `__tests__/fixtures/cajasPermitidas.json`.
 */
import fs from 'fs';
import path from 'path';
import permitidas from './fixtures/cajasPermitidas.json';

const RAIZ = path.resolve('.');
const SUPERFICIE = '(?:surface\\w*|accentSubtle|badgeBg|dangerBg|accentWhite)';
const RE_FONDO = new RegExp(`backgroundColor:\\s*(?:TOKENS\\.colors\\.|colors\\.|C\\.)${SUPERFICIE}\\b`);
const RE_FONDO_ALIAS = new RegExp(`backgroundColor:\\s*([A-Za-z_$][\\w$.]*)\\.${SUPERFICIE}\\b`, 'g');
const ALIAS_ACEPTADOS = ['TOKENS.colors', 'colors', 'C'];
const RE_RADIO = /\bborderRadius:\s*(?!0(?![.\d]))[^\s,]/;
const RE_ANCHO = /\bborderWidth:\s*(?!0(?![.\d]))[^\s,]/;
const RE_DISCONTINUO = /borderStyle:\s*['"]dashed['"]/;
const RE_TARJETA = /<Tarjeta[\s/>]/;
const RE_SOMBRA = /shadowOffset:\s*\{[^{}]*\}/g;

const listarArchivos = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === '__tests__' || e.name === '__snapshots__' ? [] : listarArchivos(ruta);
    return /\.jsx?$/.test(e.name) ? [ruta] : [];
  });

// Recorre las llaves del código (saltando cadenas y comentarios) y devuelve los bloques `nombre: { … }`.
const extraerBloques = (codigo) => {
  const bloques = [];
  const pila = [];
  let i = 0;
  while (i < codigo.length) {
    const c = codigo[i];
    const sig = codigo[i + 1];
    if (c === '/' && sig === '/') {
      const fin = codigo.indexOf('\n', i);
      i = fin === -1 ? codigo.length : fin;
      continue;
    }
    if (c === '/' && sig === '*') {
      const fin = codigo.indexOf('*/', i + 2);
      i = fin === -1 ? codigo.length : fin + 2;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      while (j < codigo.length && codigo[j] !== c) j += codigo[j] === '\\' ? 2 : 1;
      i = j + 1;
      continue;
    }
    if (c === '{') {
      const previo = codigo.slice(Math.max(0, i - 80), i).match(/([A-Za-z_$][\w$]*)\s*:\s*$/);
      pila.push({ nombre: previo ? previo[1] : null, inicio: i + 1 });
    } else if (c === '}' && pila.length) {
      const abierto = pila.pop();
      if (abierto.nombre) bloques.push({ nombre: abierto.nombre, cuerpo: codigo.slice(abierto.inicio, i) });
    }
    i += 1;
  }
  return bloques;
};

const esHoja = (cuerpo) => !/[{}]/.test(cuerpo.replace(RE_SOMBRA, ''));

// Añade la clave al resultado; si un archivo repite el nombre de estilo, la segunda lleva `#2`, la tercera `#3`…
const anadir = (conjunto, clave) => {
  let final = clave;
  for (let n = 2; conjunto.has(final); n += 1) final = `${clave}#${n}`;
  conjunto.add(final);
};

const analizar = () => {
  const cajas = new Set();
  const discontinuos = new Set();
  const tarjetas = new Set();
  const aliasRaros = [];
  listarArchivos(path.join(RAIZ, 'src')).forEach((archivo) => {
    const ruta = path.relative(RAIZ, archivo).split(path.sep).join('/');
    const codigo = fs.readFileSync(archivo, 'utf8');
    if (RE_TARJETA.test(codigo)) tarjetas.add(ruta);
    [...codigo.matchAll(RE_FONDO_ALIAS)].forEach((m) => {
      if (!ALIAS_ACEPTADOS.includes(m[1])) aliasRaros.push(`${ruta}: ${m[0]}`);
    });
    extraerBloques(codigo)
      .filter((b) => esHoja(b.cuerpo))
      .forEach((b) => {
        if (RE_FONDO.test(b.cuerpo) && (RE_RADIO.test(b.cuerpo) || RE_ANCHO.test(b.cuerpo))) anadir(cajas, `${ruta}:${b.nombre}`);
        if (RE_DISCONTINUO.test(b.cuerpo)) anadir(discontinuos, `${ruta}:${b.nombre}`);
      });
  });
  return { cajas, discontinuos, tarjetas, aliasRaros };
};

const resultado = analizar();

const comparar = (encontradas, lista, que) => {
  const nuevas = [...encontradas].filter((k) => !(k in lista));
  const sobrantes = Object.keys(lista).filter((k) => !encontradas.has(k));
  const mensajes = [
    ...nuevas.map(
      (k) =>
        `${que} nueva en ${k}. Quítala (sin fondo de superficie, borde ni esquinas) o, si es un control o el contenedor de una hoja, añádela con su motivo a __tests__/fixtures/cajasPermitidas.json.`
    ),
    ...sobrantes.map(
      (k) => `${k} está en la lista de ${que.toLowerCase()}s permitidas pero ya no existe en el código: bórrala de __tests__/fixtures/cajasPermitidas.json.`
    ),
  ];
  expect(mensajes).toEqual([]);
};

describe('Spec 296: sin cajas nuevas', () => {
  it('CA-1 a CA-4: las cajas de src/ coinciden con la lista de permitidas', () => {
    comparar(resultado.cajas, permitidas.cajas, 'Caja');
  });

  it('CA-5: los usos de <Tarjeta coinciden con la lista de permitidas', () => {
    comparar(resultado.tarjetas, permitidas.tarjetas, 'Tarjeta');
  });

  it('CA-5: los bordes discontinuos coinciden con la lista de permitidas', () => {
    comparar(resultado.discontinuos, permitidas.discontinuos, 'Discontinuo');
  });

  it('todo fondo de superficie usa un alias que el test reconoce', () => {
    expect(resultado.aliasRaros).toEqual([]);
  });
});
