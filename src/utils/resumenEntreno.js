/**
 * Spec 176 (CA-2): resumen de una pasada de rutina (ejercicios, series, kilos movidos y récords).
 * Puro e inmutable: cada ejercicio guardado devuelve un resumen nuevo.
 */
import { resumirSeries, seriesDeRegistro } from './progresoEjercicio';

export const RESUMEN_VACIO = Object.freeze({ ejercicios: 0, series: 0, kilos: 0, records: [] });

export function sumarAlResumen(resumen, { ejercicio, seriesDetalle } = {}, esRecord = false) {
  const base = resumen || RESUMEN_VACIO;
  const { series, volumen } = resumirSeries(seriesDeRegistro({ ejercicio, seriesDetalle }));
  return {
    ejercicios: base.ejercicios + 1,
    series: base.series + series,
    kilos: base.kilos + volumen,
    records: esRecord && ejercicio && !base.records.includes(ejercicio) ? [...base.records, ejercicio] : base.records,
  };
}
