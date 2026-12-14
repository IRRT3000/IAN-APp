/**
 * Spec 296: un test que no deja volver las cajas decorativas.
 * Lectura estática (sin renders) de todos los `.js` y `.jsx` de `src/`.
 * Caja: bloque de estilo hoja con `backgroundColor` de superficie y `borderRadius` o `borderWidth` distinto de 0
 * (un `borderWidth: TOKENS.borders.width` cuenta como distinto de 0). Alias aceptados delante del color:
 * `TOKENS.colors.`, `colors.` y `C.`; un cuarto test avisa si aparece otro alias.
 * El fondo `maqueta.tarjeta` se comprueba aparte, también al aplicarlo en línea junto a un estilo con nombre.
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

// Recorre las llaves del código y conserva los nombres de estilos y de sus complementos en línea.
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
      const previo = codigo.slice(Math.max(0, i - 120), i);
      const nombre = previo.match(/([A-Za-z_$][\w$]*)\s*:\s*$/)?.[1];
      const estiloEnLinea = previo.match(/\bstyles\.([A-Za-z_$][\w$]*)\s*,\s*$/)?.[1];
      const variable = previo.match(/\bconst\s+([A-Za-z_][\w]*)\s*=\s*$/)?.[1];
      pila.push({ nombre, estiloEnLinea, variable, inicio: i + 1 });
    } else if (c === '}' && pila.length) {
      const abierto = pila.pop();
      bloques.push({ ...abierto, cuerpo: codigo.slice(abierto.inicio, i) });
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

const fondoMaqueta = (codigo) => {
  const alias = [...codigo.matchAll(/\bconst\s+(\w+)\s*=\s*(?:TOKENS\.colors|C|colors)\.maqueta(?=\s*;)/g)]
    .map((m) => m[1]);
  const colores = [...codigo.matchAll(/\bconst\s*\{([^{}]+)\}\s*=\s*(?:TOKENS\.colors|C|colors)\.maqueta(?=\s*;)/g)]
    .map((m) => m[1].match(/(?:^|,)\s*tarjeta\s*(?::\s*(\w+))?\s*(?=,|$)/))
    .filter(Boolean)
    .map((m) => m[1] ?? 'tarjeta');
  const paletas = ['(?:[\\w$.]+\\.)?maqueta', ...alias].join('|');
  const fondos = [`(?:${paletas})\\.tarjeta`, ...colores].join('|');
  return new RegExp(`\\bbackgroundColor:\\s*(?:${fondos})\\b(?!\\.)`);
};

const estilosDeMaqueta = (codigo, bloques) => {
  const reFondoMaqueta = fondoMaqueta(codigo);
  return bloques.filter((b) => reFondoMaqueta.test(b.cuerpo)).flatMap((b) => {
    if (!b.variable) return [b.estiloEnLinea ?? b.nombre ?? '(estilo sin nombre)'];

    // Un fondo reutilizado se autoriza por el estilo al que se aplica, como en la lista de comidas.
    const referencias = [...codigo.matchAll(new RegExp(`\\b${b.variable}\\b`, 'g'))].length - 1;
    const usos = [...codigo.matchAll(new RegExp(`\\[\\s*styles\\.(\\w+)\\b[^{}\\[\\]]*?,\\s*${b.variable}(?=\\s*[,\\]])`, 'g'))];
    const estilos = [...new Set(usos.map((m) => m[1]))];
    if (usos.length === 0 || usos.length !== referencias) estilos.push(`${b.variable} (uso sin estilo asociado)`);
    return estilos;
  });
};

const analizar = () => {
  const cajas = new Set();
  const agrupacionesMaqueta = new Set();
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
    const bloques = extraerBloques(codigo).filter((b) => esHoja(b.cuerpo));
    estilosDeMaqueta(codigo, bloques).forEach((estilo) => anadir(agrupacionesMaqueta, `${ruta}:${estilo}`));
    bloques.forEach((b) => {
      if (!b.nombre) return;
      if (RE_FONDO.test(b.cuerpo) && (RE_RADIO.test(b.cuerpo) || RE_ANCHO.test(b.cuerpo))) anadir(cajas, `${ruta}:${b.nombre}`);
      if (RE_DISCONTINUO.test(b.cuerpo)) anadir(discontinuos, `${ruta}:${b.nombre}`);
    });
  });
  return { cajas, agrupacionesMaqueta, discontinuos, tarjetas, aliasRaros };
};

const resultado = analizar();

const comparar = (encontradas, lista, { que, nueva, nombreLista, consejo, permiso = 'Si es un control o el contenedor de una hoja, añádelo con su motivo a __tests__/fixtures/cajasPermitidas.json (nunca con motivo «pendiente»: esas solo se quitan).' }) => {
  const nuevas = [...encontradas].filter((k) => !(k in lista));
  const sobrantes = Object.keys(lista).filter((k) => !encontradas.has(k));
  const mensajes = [
    ...nuevas.map(
      (k) =>
        `${que} ${nueva} en ${k}. ${consejo} ${permiso}`
    ),
    ...sobrantes.map(
      (k) => `${k} está en __tests__/fixtures/cajasPermitidas.json (${nombreLista}) pero ya no existe en el código: quita esa entrada.`
    ),
  ];
  const sinMotivo = Object.entries(lista).filter(([, motivo]) => !String(motivo).trim()).map(([k]) => `${k} no tiene motivo en __tests__/fixtures/cajasPermitidas.json.`);
  expect([...mensajes, ...sinMotivo]).toEqual([]);
};

describe('Spec 296: sin cajas nuevas', () => {
  it('CA-1 a CA-4: las cajas de src/ coinciden con la lista de permitidas', () => {
    comparar(resultado.cajas, permitidas.cajas, { que: 'Caja', nueva: 'nueva', nombreLista: 'cajas', consejo: 'Quítala: sin fondo de superficie con borde o esquinas (usa Seccion, FilaLista o una raya).' });
  });

  it('Spec 328: cada fondo de tarjeta de maqueta corresponde a una agrupación aprobada', () => {
    comparar(resultado.agrupacionesMaqueta, permitidas.agrupacionesMaqueta, {
      que: 'Agrupación de maqueta',
      nueva: 'nueva',
      nombreLista: 'agrupacionesMaqueta',
      consejo: 'Comprueba qué bloque autoriza la spec y registra su archivo y estilo exactos.',
      permiso: 'Si el bloque no está autorizado, quita el fondo de tarjeta.',
    });
  });

  it('Spec 328: identifica estilos directos, en línea y con el fondo reutilizado', () => {
    const codigo = `
      const paleta = C.maqueta;
      const { tarjeta: colorTarjeta } = C.maqueta;
      const fondo = { backgroundColor: colorTarjeta };
      const styles = StyleSheet.create({
        calorias: { backgroundColor: TOKENS.colors.maqueta.tarjeta },
        agua: { borderRadius: TOKENS.maqueta.tarjeta.radio },
        boton: { backgroundColor: paleta.botonSecundario },
      });
      <View style={[styles.agua, { backgroundColor: paleta.tarjeta }]} />;
      <View style={[styles.comidas, styles.cabecera, fondo]} />;
      <View style={[styles.comidas, fondo, ultima && styles.pie]} />;
      <View style={[styles.decoracion, fondo]} />;
      <View style={fondo} />;
    `;
    const bloques = extraerBloques(codigo).filter((b) => esHoja(b.cuerpo));
    expect(estilosDeMaqueta(codigo, bloques)).toEqual([
      'comidas', 'decoracion', 'fondo (uso sin estilo asociado)', 'calorias', 'agua',
    ]);
  });

  it('CA-5: los usos de <Tarjeta coinciden con la lista de permitidas', () => {
    comparar(resultado.tarjetas, permitidas.tarjetas, { que: 'Uso de <Tarjeta', nueva: 'nuevo', nombreLista: 'usos de Tarjeta', consejo: 'Usa Seccion o FilaLista en lugar de <Tarjeta.' });
  });

  it('CA-5: los bordes discontinuos coinciden con la lista de permitidas', () => {
    comparar(resultado.discontinuos, permitidas.discontinuos, { que: 'Borde discontinuo', nueva: 'nuevo', nombreLista: 'bordes discontinuos', consejo: "Quita borderStyle: 'dashed'." });
  });

  it('todo fondo de superficie usa un alias que el test reconoce', () => {
    expect(resultado.aliasRaros).toEqual([]);
  });
});
