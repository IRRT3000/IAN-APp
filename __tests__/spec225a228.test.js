/** Specs 226 a 228 (ronda 10). La 225 se prueba en rutinaLiveMode.test.js. */
import '../test-utils/setupComponentes';
import { siguienteAccion } from '../src/utils/siguienteAccion';
import { ACTIVIDADES_CARDIO, actividadCardioDeBusqueda, etiquetaActividad } from '../src/utils/cardio';
import fs from 'fs';
import path from 'path';

test('Spec 226: «Vas al día» solo desde las 20 h', () => {
  const datos = { perfilCompleto: true, hayMeta: true, ejerciciosHoy: 1, comidasHoy: 3, kcal: 2000, metaKcal: 2000, hoyHayActividad: true };
  const tarde = siguienteAccion(datos, 16);
  const noche = siguienteAccion(datos, 21);
  expect(tarde.id).toBe('al-dia');
  expect(tarde.texto).toBe('Vas bien por ahora.');
  expect(noche).toMatchObject({ id: 'al-dia', texto: 'Vas al día. Sigue así.' });
});

test('Spec 227: «Fútbol» en cardio', () => {
  expect(etiquetaActividad('futbol')).toBe('Fútbol');
  expect(ACTIVIDADES_CARDIO.map((a) => a.id).slice(-4)).toEqual(['futbol', 'baile', 'clase', 'otra']); // Spec 259: baile
  for (const b of ['Fútbol 7', 'futbol', 'Soccer']) expect(actividadCardioDeBusqueda(b)).toBe('futbol');
});

test('Spec 228: nota de macros en el alta, una vez', () => {
  const fuente = fs.readFileSync(path.resolve('src/components/onboarding/renderPasosMeta.js'), 'utf8');
  expect(fuente.split('No hace falta contar gramos: anota lo que comes y IXN los suma por ti.').length - 1).toBe(1);
  const snap = fs.readFileSync(path.resolve('__tests__/__snapshots__/caracterizacionOnboarding.test.js.snap'), 'utf8');
  expect(snap).toContain('No hace falta contar gramos: anota lo que comes y IXN los suma por ti.');
});
