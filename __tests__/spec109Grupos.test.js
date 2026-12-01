/**
 * Spec 109 (CA-3, CA-5): todo radio vive en un archivo con su `radiogroup` (toda pestaña, con su `tablist`),
 * los grupos de RF-2 tienen nombre y todo encabezado lleva `aria-level`.
 */
const fs = require('fs');
const path = require('path');

const RAIZ = process.cwd();

function archivos(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = path.join(dir, e.name);
    if (e.isDirectory()) return archivos(ruta);
    return /\.(js|jsx)$/.test(e.name) ? [ruta] : [];
  });
}

const FUENTES = [...archivos(path.join(RAIZ, 'src', 'components')), path.join(RAIZ, 'App.js')].map((ruta) => ({
  ruta: path.relative(RAIZ, ruta).split(path.sep).join('/'), // Spec 147: rutas con «/» también en Windows
  texto: fs.readFileSync(ruta, 'utf8'),
}));

// Componentes base que reciben el rol por props: el grupo lo pone quien los usa.
const BASE = ['src/components/base/Chip.jsx', 'src/components/onboarding/base.js'];

describe('Spec 109: grupos con rol', () => {
  test('ningún radio sin radiogroup en su archivo', () => {
    const sinGrupo = FUENTES.filter(({ ruta, texto }) => {
      if (BASE.includes(ruta)) return false;
      // `<Chip` sin `rol=` es un radio (rol por defecto).
      const usaRadio = /accessibilityRole="radio"/.test(texto) || /<Chip(?![^>]*\brol=)/.test(texto);
      return usaRadio && !/accessibilityRole="radiogroup"/.test(texto);
    }).map((f) => f.ruta);
    expect(sinGrupo).toEqual([]);
  });

  test('ninguna pestaña sin tablist en su archivo', () => {
    const sinLista = FUENTES.filter(
      ({ texto }) => /accessibilityRole="tab"/.test(texto) && !/accessibilityRole="tablist"/.test(texto)
    ).map((f) => f.ruta);
    expect(sinLista).toEqual([]);
  });

  test.each([
    ['src/components/SesionEstudioModal.jsx', 'Tiempo dedicado'],
    ['src/components/CatalogoEjerciciosModal.jsx', 'Filtrar por grupo muscular'],
    ['src/components/SelectorSemanal.jsx', 'Día de la semana'],
  ])('%s tiene el radiogroup «%s»', (ruta, nombre) => {
    const { texto } = FUENTES.find((f) => f.ruta === ruta);
    expect(texto).toMatch(new RegExp(`accessibilityRole="radiogroup"[^>]*accessibilityLabel="${nombre}"`));
  });

  test('todo encabezado lleva aria-level (1 solo en EncabezadoPantalla)', () => {
    const sinNivel = [];
    const nivelUno = [];
    FUENTES.forEach(({ ruta, texto }) => {
      texto.split('\n').forEach((linea, i) => {
        if (!linea.includes('accessibilityRole="header"')) return;
        if (!/aria-level=\{[123]\}/.test(linea)) sinNivel.push(`${ruta}:${i + 1}`);
        if (linea.includes('aria-level={1}')) nivelUno.push(ruta);
      });
    });
    expect(sinNivel).toEqual([]);
    expect(nivelUno).toEqual(['src/components/base/EncabezadoPantalla.jsx']);
  });

  test('App tiene una sola zona main', () => {
    const { texto } = FUENTES.find((f) => f.ruta === 'App.js');
    expect(texto.match(/role="main"/g)).toHaveLength(1);
  });
});
