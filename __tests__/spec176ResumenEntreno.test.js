/**
 * Spec 176 (CA-2): suma de la pasada de rutina.
 */
import { RESUMEN_VACIO, sumarAlResumen } from '../src/utils/resumenEntreno';

describe('sumarAlResumen', () => {
  test('suma series y kilos, y apunta cada récord una vez sin mutar el anterior', () => {
    const uno = sumarAlResumen(RESUMEN_VACIO, { ejercicio: 'Remo', seriesDetalle: [{ peso: 50, repeticiones: 10 }] }, true);
    const dos = sumarAlResumen(uno, { ejercicio: 'Remo', seriesDetalle: [{ peso: 0, repeticiones: 30, unidad: 'segundos' }] }, true);
    expect(uno).toEqual({ ejercicios: 1, series: 1, kilos: 500, records: ['Remo'] });
    expect(dos.records).toEqual(['Remo']);
    expect(dos.ejercicios).toBe(2);
    expect(RESUMEN_VACIO).toEqual({ ejercicios: 0, series: 0, kilos: 0, records: [] });
  });

  test('sin series ni récord no rompe', () => {
    expect(sumarAlResumen(null, { ejercicio: 'Curl', seriesDetalle: [] }, false)).toMatchObject({ ejercicios: 1, kilos: 0, records: [] });
  });
});
