import fs from 'fs';
import path from 'path';
const { cargarEntrenamientos } = jest.requireActual('../../src/services/storage');
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
test('bench', async () => {
  const AsyncStorage = require('@react-native-async-storage/async-storage');
  const r = JSON.parse(fs.readFileSync(path.join(__dirname, '../datos-prueba/respaldo-6-meses.json'), 'utf8'));
  await AsyncStorage.multiSet(Object.entries(r.datos));
  const ent = await cargarEntrenamientos();
  const com = JSON.parse(r.datos['@fitness_tracker_comidas_v1']);
  const fis = JSON.parse(r.datos['@fitness_tracker_cambios_fisicos_v1']);
  const hoy = '2026-11-29';
  const t = (n, f) => { const a = performance.now(); for (let i = 0; i < 20; i++) f(); console.log(n, ((performance.now() - a) / 20).toFixed(2), 'ms'); };
  const { indexarHistoriales } = require('../../src/utils/progresoEjercicio');
  const { ejercicioEstancado } = require('../../src/utils/objetivoSerie');
  const { seriePeso } = require('../../src/utils/evolucionPeso');
  const { comidasRecientes } = require('../../src/utils/comidasRecientes');
  const { resumenSemanaNutricion } = require('../../src/utils/resumenNutricion');
  const segunda = (n, f) => { f(); const a = performance.now(); f(); console.log(n, '(2ª llamada)', (performance.now() - a).toFixed(3), 'ms'); };
  segunda('indexarHistoriales', () => indexarHistoriales(ent));
  segunda('ejercicioEstancado', () => ejercicioEstancado(ent, hoy));
  t('indexarHistoriales', () => indexarHistoriales(ent));
  t('ejercicioEstancado', () => ejercicioEstancado(ent, hoy));
  t('seriePeso', () => seriePeso(fis, { hoy }));
  t('comidasRecientes', () => comidasRecientes(com, hoy));
  t('resumenSemanaNutricion', () => resumenSemanaNutricion(com, hoy, hoy));
  t('JSON.parse entrenos', () => JSON.parse(r.datos['@fitness_tracker_entrenamientos_v1']));
  t('cargarEntrenamientos', async () => cargarEntrenamientos());
});
