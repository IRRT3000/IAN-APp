/** Spec 085, CA-1: resumen del entreno para la imagen que se comparte. */
import {
  MAX_FILAS_COMPARTIR,
  fechaTarjeta,
  resumenParaCompartir,
  textoRestantes,
} from '../src/utils/tarjetaCompartir';

const reg = (id, ejercicio, series) => ({
  id,
  ejercicio,
  series: series.length,
  seriesDetalle: series.map(([peso, repeticiones], i) => ({ serie: i + 1, peso, repeticiones })),
});

describe('resumenParaCompartir', () => {
  it('suma como el resumen del día y elige la mejor serie por 1RM', () => {
    const r = resumenParaCompartir({
      registros: [reg('a', 'Press banca', [[100, 5], [90, 10]]), reg('b', 'Dominadas', [[0, 12], [0, 15]])],
      idsRecord: new Set(['a']),
      racha: 4,
    });
    expect(r.ejercicios).toBe(2);
    expect(r.series).toBe(4);
    expect(r.volumen).toBe(100 * 5 + 90 * 10);
    // 90 × 10 da más 1RM (Epley 120) que 100 × 5 (116,7).
    expect(r.filas[0]).toEqual({ id: 'a', nombre: 'Press banca', detalle: '90 kg × 10', record: true });
    expect(r.filas[1]).toEqual({ id: 'b', nombre: 'Dominadas', detalle: '× 15', record: false });
    expect(r.restantes).toBe(0);
    expect(r.racha).toBe(4);
  });

  it('cuenta las series con el campo series aunque seriesDetalle difiera (coherencia con Entrenos)', () => {
    const r = resumenParaCompartir({ registros: [{ id: 'x', ejercicio: 'Remo', series: 3, seriesDetalle: [{ peso: 50, repeticiones: 10 }] }] });
    expect(r.series).toBe(3);
    expect(r.volumen).toBe(500);
  });

  it('legado sin seriesDetalle, nombre vacío y sin series válidas', () => {
    const r = resumenParaCompartir({
      registros: [
        { id: 1, ejercicio: 'Sentadilla', series: 3, peso: 80, repeticiones: 5 },
        { id: 2, ejercicio: '  ', series: 2, seriesDetalle: [{ peso: 0, repeticiones: 0 }] },
      ],
    });
    expect(r.filas[0].detalle).toBe('80 kg × 5');
    expect(r.volumen).toBe(1200);
    expect(r.filas[1]).toMatchObject({ nombre: 'Ejercicio', detalle: '2 series' });
  });

  it(`muestra como máximo ${MAX_FILAS_COMPARTIR} filas y cuenta el resto`, () => {
    const registros = Array.from({ length: 8 }, (_, i) => reg(i, `E${i}`, [[10, 10]]));
    const r = resumenParaCompartir({ registros });
    expect(r.filas).toHaveLength(MAX_FILAS_COMPARTIR);
    expect(r.restantes).toBe(2);
    expect(textoRestantes(2)).toBe('+2 ejercicios más');
    expect(textoRestantes(1)).toBe('+1 ejercicio más');
  });

  it('oculta la racha con menos de 2 días, 0 o sin dato', () => {
    [1, 0, undefined, null, 'x'].forEach((racha) => {
      expect(resumenParaCompartir({ registros: [], racha }).racha).toBeNull();
    });
    expect(resumenParaCompartir({ registros: [], racha: 2 }).racha).toBe(2);
  });

  it('tolera entradas inválidas', () => {
    expect(resumenParaCompartir()).toMatchObject({ ejercicios: 0, series: 0, volumen: 0, filas: [], restantes: 0 });
  });
});

describe('fechaTarjeta', () => {
  it('fecha local con año', () => {
    expect(fechaTarjeta('2026-11-28')).toBe('Sábado, 28 de noviembre de 2026');
    expect(fechaTarjeta('no')).toBe('');
  });
});
