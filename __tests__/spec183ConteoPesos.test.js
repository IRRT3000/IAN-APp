/**
 * Spec 183: «Revisión semanal» cuenta días con peso (no pesos) y los días entre el primero y el último.
 * Caso de la ronda 2: 3 pesos en 2 días (ayer y dos hoy) decían «Llevas 2 pesos en 1 día».
 */
import '../test-utils/setupComponentes';
import { estimarGasto, textoFalta } from '../src/utils/gastoAdaptativo';

test('3 pesos en 2 días: «2 días con peso, con 1 día entre el primero y el último»', () => {
  const HOY = '2026-12-02';
  const registrosPeso = [
    { fecha: '2026-12-01', pesoKg: 72, creadoEn: 1 },
    { fecha: HOY, pesoKg: 71.8, creadoEn: 2 },
    { fecha: HOY, pesoKg: 71.6, creadoEn: 3 },
  ];
  const r = estimarGasto({ comidas: [], registrosPeso, hoy: HOY });
  expect(r).toEqual({ falta: 'peso', pesos: 2, diasTramo: 1 });
  expect(textoFalta(r)).toBe(
    'Necesito tu peso de al menos 4 días distintos, con 14 días o más entre el primero y el último. ' +
      'Llevas 2 días con peso, con 1 día entre el primero y el último.'
  );
});
