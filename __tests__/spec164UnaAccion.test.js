/**
 * Spec 164 (CA-3): como máximo un `Boton` primario visible a la vez en cada pestaña.
 * Test estático: cuenta en las vistas de cada pestaña (sin modales ni hojas, que tapan la pestaña)
 * los `<Boton` sin `variante` (primario por defecto) o con `variante="primario"`.
 * Cuenta también las acciones de la maqueta, con y sin guía de estado vacío.
 * Los primarios condicionales (`variante={c ? 'primario' : …}`) se listan aparte con su motivo.
 */
import fs from 'fs';
import path from 'path';

const C = path.resolve('src', 'components');
const listar = (dir) => fs.readdirSync(path.join(C, dir)).filter((n) => /\.jsx?$/.test(n)).map((n) => path.join(dir, n));
const sinModales = (archivos) => archivos.filter((f) => !/Modal|Hoja/.test(path.basename(f)));

// EscanerCodigo es una pantalla de cámara a pantalla completa; EditorRutina y TarjetaPlanCero viven en ModalRutinas.
const PESTANAS = {
  Inicio: ['MenuBienvenida.jsx', ...sinModales(listar('inicio'))],
  Entrenos: ['EntrenamientosView.jsx', ...sinModales(listar('entrenamientos'))].filter((f) => !f.includes('EditorRutina') && !f.includes('TarjetaPlanCero')),
  Nutricion: ['NutricionView.jsx', ...sinModales(listar('nutricion'))].filter((f) => !f.includes('EscanerCodigo')),
  Fisico: ['CambioFisicoView.jsx', ...sinModales(listar('cambioFisico'))],
  Estudio: ['EstudioView.jsx', ...sinModales(listar('estudio'))],
};

function botones(archivo) {
  const s = fs.readFileSync(path.join(C, archivo), 'utf8');
  const res = [];
  const re = /<(Boton|BotonNutricion|AccionEntrenos|BotonRegistrar|BarraAnotarPeso|BotonAccionEstudio|GuiaEstadoVacio)\b/g;
  const barraComida = archivo === path.join('nutricion', 'BarraAnotarComida.jsx')
    && /<BarraAnotarComida\s+maqueta=\{[^}]*\}\s+onAnotar=\{mostrarGuia \? undefined : abrirHojaAnotar\}/.test(
      fs.readFileSync(path.join(C, 'NutricionView.jsx'), 'utf8'),
    );
  let m;
  while ((m = re.exec(s))) {
    let i = re.lastIndex;
    let prof = 0;
    for (; i < s.length; i += 1) {
      if (s[i] === '{') prof += 1;
      else if (s[i] === '}') prof -= 1;
      else if (s[i] === '>' && prof === 0) break;
    }
    const tag = s.slice(m.index, i + 1);
    const antes = s.slice(0, m.index);
    const sinGuia = /!mostrarGuia\s*\?\s*(?:\(\s*)?$/.test(antes)
      || (barraComida && /\{onAnotar\s*\?\s*$/.test(antes));
    const tipo = sinGuia ? 'sinGuia' : 'fijo';
    if (m[1] === 'GuiaEstadoVacio') {
      const conGuia = /[{:]\s*mostrarGuia\s*\?\s*\(\s*$/.test(antes);
      res.push({ archivo, texto: '', tipo: conGuia ? 'conGuia' : tipo });
      continue;
    }
    if (m[1] === 'BotonRegistrar' || m[1] === 'BarraAnotarPeso') {
      res.push({ archivo, texto: '', tipo });
      continue;
    }
    if (m[1] === 'AccionEntrenos' || m[1] === 'BotonAccionEstudio') {
      if (/\sprimari[oa](?=\s|\/|>)/.test(tag)) res.push({ archivo, texto: '', tipo });
      continue;
    }
    const v = tag.match(/variante=(?:"([^"]*)"|\{([^}]*)\})/);
    const valor = v ? v[1] ?? v[2] : m[1] === 'BotonNutricion' ? 'secundario' : null;
    const texto = (tag.match(/texto=(?:"([^"]*)"|\{([^}]*)\})/) || [])[1] ?? '';
    if (valor === null || valor === 'primario') res.push({ archivo, texto, tipo });
    else if (valor.includes('primario')) res.push({ archivo, texto, tipo: 'condicional' });
  }
  return res;
}

const conteo = Object.fromEntries(
  Object.entries(PESTANAS).map(([p, archivos]) => [p, archivos.flatMap((a) => (fs.existsSync(path.join(C, a)) ? botones(a) : []))]),
);

describe('Spec 164, CA-3: un primario por pestaña', () => {
  test.each(Object.keys(PESTANAS))('%s: un solo primario por estado', (pestana) => {
    const primarios = conteo[pestana];
    expect(primarios.filter((b) => b.tipo === 'fijo' || b.tipo === 'sinGuia')).toHaveLength(1);
    if (pestana !== 'Inicio') {
      expect(primarios.filter((b) => b.tipo === 'conGuia')).toHaveLength(1);
      expect(primarios.filter((b) => b.tipo === 'fijo' || b.tipo === 'conGuia')).toHaveLength(1);
    }
  });

  test('sin primarios condicionales (Spec 174: en Físico el primario es «Anotar peso»; Cámara y Galería, secundarias)', () => {
    const condicionales = Object.entries(conteo).flatMap(([p, bs]) => bs.filter((b) => b.tipo === 'condicional').map((b) => `${p}:${b.texto}`));
    expect(condicionales).toEqual([]);
  });
});
