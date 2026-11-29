/**
 * Spec 096, CA-1: ningún archivo de la app usa los avisos del navegador.
 */
const fs = require('fs');
const path = require('path');

const RAIZ = process.cwd();

const archivos = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = path.join(dir, e.name);
    if (e.isDirectory()) return archivos(ruta);
    return /\.(js|jsx|ts|tsx)$/.test(e.name) ? [ruta] : [];
  });

// Quita comentarios para no contar el JSDoc que explica por qué ya no se usan.
const sinComentarios = (codigo) => codigo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

describe('Sin avisos del navegador (CA-1)', () => {
  const lista = [...archivos(path.join(RAIZ, 'src')), path.join(RAIZ, 'App.js')];

  test('hay archivos que revisar', () => {
    expect(lista.length).toBeGreaterThan(20);
  });

  test('nadie llama a window.confirm, window.alert, window.prompt ni a confirm(, alert( o prompt( sueltos', () => {
    const hallazgos = lista.flatMap((ruta) => {
      const codigo = sinComentarios(fs.readFileSync(ruta, 'utf8'));
      const patrones = [/\bwindow\s*\.\s*(confirm|alert|prompt)\b/, /(^|[^.\w])(confirm|alert|prompt)\s*\(/m];
      return patrones.some((p) => p.test(codigo)) ? [path.relative(RAIZ, ruta)] : [];
    });
    expect(hallazgos).toEqual([]);
  });
});
