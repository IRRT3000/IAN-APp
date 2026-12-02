/**
 * Spec 195: tras restaurar, App remonta la vista activa y relee el cronómetro (como «Borrar todo»).
 */
import fs from 'fs';
import path from 'path';

const app = fs.readFileSync(path.resolve(process.cwd(), 'App.js'), 'utf8');

test('manejarDatosRestaurados sube versionDatos, recarga el cronómetro y sincroniza', () => {
  const inicio = app.indexOf('const manejarDatosRestaurados');
  const cuerpo = app.slice(inicio, app.indexOf('}, [', inicio));
  expect(cuerpo).toContain('setVersionDatos((v) => v + 1)');
  expect(cuerpo).toContain('recargarCrono()');
  expect(cuerpo).toContain('return sincronizarDatos()');
  expect(app).toContain('key={`${vistaActiva}-${versionDatos}`}');
});
