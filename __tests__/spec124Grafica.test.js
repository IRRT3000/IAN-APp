/**
 * Spec 124: lógica pura de la gráfica por ejercicio. CA-1 (escala del eje), CA-2 (puntos, rango y agrupación),
 * textos del recorrido y rendimiento con 730 días. Fechas locales siempre.
 */
import '../test-utils/setupComponentes';
import {
  escalaEje,
  etiquetaAbrirSesion,
  puntosGrafica,
  textoAgrupado,
  textoPunto,
} from '../src/utils/graficaEjercicio';
import { historialEjercicio } from '../src/utils/progresoEjercicio';
import { inicioSemana } from '../src/utils/estadisticasEstudio';
import { sumarDias } from '../src/utils/tendenciaPeso';
import { cadaCuantasFechas } from '../src/utils/ejeFechas';
import { cadaCuantasFechas as desdeGraficaPeso } from '../src/components/cambioFisico/GraficaPeso';

const HOY = '2026-11-30';
const MAX_PUNTOS = 60;

/** Historial sintético: `n` sesiones cada `cada` días hacia atrás desde `hoy`, con valor que sube y baja. */
const historial = (n, cada, hoy = HOY, valor = (i) => 60 + ((i * 7) % 23)) =>
  Array.from({ length: n }, (_, i) => {
    const v = valor(i);
    return { fecha: sumarDias(hoy, -(n - 1 - i) * cada), mejor1RM: v, pesoMaximo: v - 5, volumen: v * 20 };
  });

const esMultiplo = (m, paso) => Math.abs(m / paso - Math.round(m / paso)) < 1e-9;

describe('CA-1: escalaEje', () => {
  it('Spec 173 (CA-1): datos de 40 a 113 van de 40 a 120, no de 0 a 200', () => {
    expect(escalaEje([40, 72.5, 113])).toEqual({ min: 40, max: 120, marcas: [40, 80, 120] });
  });
  test('[80, 92,5, 93,5] → 80, 90, 100', () => {
    expect(escalaEje([80, 92.5, 93.5])).toEqual({ min: 80, max: 100, marcas: [80, 90, 100] });
  });

  test('[60, 60,5] da un rango de 10 kg que contiene los dos valores', () => {
    const e = escalaEje([60, 60.5]);
    expect(e.max - e.min).toBe(10);
    expect(e.min).toBeLessThanOrEqual(60);
    expect(e.max).toBeGreaterThanOrEqual(60.5);
  });

  test('con un solo valor centra el rango en él', () => {
    expect(escalaEje([90], { rangoMinimo: 10 }).marcas).toEqual([85, 90, 95]);
    // La marca central es el múltiplo del paso más cercano (B2): 72,5 con paso 5 → 70, 75, 80.
    const e = escalaEje([72.5]);
    expect(e.marcas).toEqual([70, 75, 80]);
    expect(escalaEje([2]).marcas[0]).toBe(0);
  });

  test('volumen: [4200, 5100] sin rango mínimo → 4000, 5000, 6000', () => {
    expect(escalaEje([4200, 5100], { rangoMinimo: 0 }).marcas).toEqual([4000, 5000, 6000]);
  });

  test('las marcas son siempre múltiplos del paso, cubren los valores y nunca bajan de 0', () => {
    const casos = [[1, 2], [0.5, 0.7], [33, 34, 35], [100, 250], [12345, 23456], [7], [0.2], [95, 140, 101]];
    casos.forEach((valores) => {
      [0, 10].forEach((rangoMinimo) => {
        const { min, max, marcas } = escalaEje(valores, { rangoMinimo });
        const paso = marcas[1] - marcas[0];
        expect(marcas).toHaveLength(3);
        expect(marcas[2] - marcas[1]).toBeCloseTo(paso, 6);
        marcas.forEach((m) => expect(esMultiplo(m, paso)).toBe(true));
        expect(min).toBeGreaterThanOrEqual(0);
        expect(min).toBeLessThanOrEqual(Math.min(...valores));
        expect(max).toBeGreaterThanOrEqual(Math.max(...valores));
        if (rangoMinimo) expect(max - min).toBeGreaterThanOrEqual(rangoMinimo);
      });
    });
  });
});

describe('CA-2: puntosGrafica', () => {
  test('«12 sesiones» devuelve las 12 últimas sin agrupar', () => {
    const h = historial(40, 2);
    const p = puntosGrafica(h, { rango: 'ultimas', metrica: 'mejor1RM', hoy: HOY });
    expect(p).toHaveLength(12);
    expect(p.map((x) => x.fecha)).toEqual(h.slice(-12).map((x) => x.fecha));
    expect(p.every((x) => x.agrupado === null)).toBe(true);
    expect(p.filter((x) => x.esRecord)).toHaveLength(1);
  });

  test('quita las sesiones con valor 0 en la métrica', () => {
    const h = [
      { fecha: '2026-11-01', mejor1RM: 0, pesoMaximo: 0, volumen: 0 },
      { fecha: '2026-11-02', mejor1RM: 50, pesoMaximo: 40, volumen: 400 },
    ];
    expect(puntosGrafica(h, { metrica: 'mejor1RM', hoy: HOY }).map((x) => x.fecha)).toEqual(['2026-11-02']);
  });

  test('3 meses y 1 año filtran por días con fechas locales', () => {
    const h = historial(400, 1);
    const tres = puntosGrafica(h, { rango: '3m', metrica: 'pesoMaximo', hoy: HOY });
    // 90 sesiones diarias son más de 60: van por semana, todas dentro de los 90 días.
    expect(tres.every((x) => x.fecha >= sumarDias(HOY, -89) && x.fecha <= HOY)).toBe(true);
    expect(tres.every((x) => x.agrupado === 'semana')).toBe(true);
    const semanal = historial(60, 7);
    const anio = puntosGrafica(semanal, { rango: '1a', metrica: 'pesoMaximo', hoy: HOY });
    expect(anio).toHaveLength(53);
    expect(anio.every((x) => x.agrupado === null)).toBe(true);
    expect(anio[0].fecha).toBe(sumarDias(HOY, -364));
  });

  test('200 sesiones con «Todo»: como mucho 60, una por semana, la mejor con su fecha real y el récord', () => {
    const h = historial(200, 2);
    const p = puntosGrafica(h, { rango: 'todo', metrica: 'mejor1RM', hoy: HOY });
    expect(p.length).toBeLessThanOrEqual(MAX_PUNTOS);
    expect(p.every((x) => x.agrupado === 'semana')).toBe(true);
    expect(textoAgrupado(p)).toBe('Mejor sesión de cada semana');
    const semanas = p.map((x) => inicioSemana(x.fecha));
    expect(new Set(semanas).size).toBe(p.length);
    p.forEach((x) => {
      const delGrupo = h.filter((d) => inicioSemana(d.fecha) === inicioSemana(x.fecha));
      expect(h.some((d) => d.fecha === x.fecha && d.mejor1RM === x.valor)).toBe(true);
      expect(x.valor).toBe(Math.max(...delGrupo.map((d) => d.mejor1RM)));
    });
    const maximo = Math.max(...h.map((d) => d.mejor1RM));
    const record = p.find((x) => x.esRecord);
    expect(record.valor).toBe(maximo);
    expect(record.fecha).toBe(h.find((d) => d.mejor1RM === maximo).fecha);
  });

  test('400 sesiones en 3 años: como mucho 60, agrupadas por mes, con el récord', () => {
    // Récord único en un día cualquiera de una semana con más sesiones.
    const h = historial(400, 3, HOY, (i) => (i === 137 ? 150 : 80 + (i % 10)));
    const p = puntosGrafica(h, { rango: 'todo', metrica: 'mejor1RM', hoy: HOY });
    expect(p.length).toBeLessThanOrEqual(MAX_PUNTOS);
    expect(p.every((x) => x.agrupado === 'mes')).toBe(true);
    expect(textoAgrupado(p)).toBe('Mejor sesión de cada mes');
    expect(new Set(p.map((x) => x.fecha.slice(0, 7))).size).toBe(p.length);
    const record = p.find((x) => x.esRecord);
    expect(record).toEqual(expect.objectContaining({ fecha: h[137].fecha, valor: 150 }));
  });

  test('más de 5 años: agrupa de N en N meses y nunca pasa de 60', () => {
    const h = historial(700, 4);
    const p = puntosGrafica(h, { rango: 'todo', metrica: 'volumen', hoy: HOY });
    expect(p.length).toBeLessThanOrEqual(MAX_PUNTOS);
    expect(p[0].meses).toBeGreaterThan(1);
    expect(textoAgrupado(p)).toMatch(/^Mejor sesión de cada \d+ meses$/);
    expect(p.filter((x) => x.esRecord)).toHaveLength(1);
  });

  test('usa las series de cálculo: los calentamientos no cuentan (Spec 121)', () => {
    const registros = [
      { id: 'a', ejercicio: 'Sentadilla', fecha: '2026-11-01', implemento: 'Barra', seriesDetalle: [{ peso: 140, repeticiones: 1, tipo: 'calentamiento' }, { peso: 100, repeticiones: 5 }] },
      { id: 'b', ejercicio: 'Sentadilla', fecha: '2026-11-08', implemento: 'Barra', seriesDetalle: [{ peso: 105, repeticiones: 5 }] },
    ];
    const p = puntosGrafica(historialEjercicio(registros, 'Sentadilla'), { metrica: 'pesoMaximo', hoy: HOY });
    expect(p.map((x) => x.valor)).toEqual([100, 105]);
  });

  test('rendimiento: 730 días se calculan rápido (nota, no CA)', () => {
    const h = historial(730, 1);
    const t0 = Date.now();
    ['ultimas', '3m', '1a', 'todo'].forEach((rango) => puntosGrafica(h, { rango, metrica: 'mejor1RM', hoy: HOY }));
    expect(Date.now() - t0).toBeLessThan(300);
  });
});

describe('Textos del recorrido (RF-4) y zonas táctiles (CA-3)', () => {
  test('textoPunto y etiquetaAbrirSesion', () => {
    expect(textoPunto({ fecha: '2026-11-12', valor: 93.5, esRecord: true }, 'mejor1RM', { hoy: HOY })).toBe(
      '12 de noviembre: 1RM 93,5 kilos. Récord'
    );
    expect(textoPunto({ fecha: '2026-11-12', valor: 92.25, esRecord: false }, 'pesoMaximo', { hoy: HOY })).toBe(
      '12 de noviembre: Peso máximo 92,25 kilos'
    );
    expect(textoPunto({ fecha: '2025-11-12', valor: 80 }, 'mejor1RM', { hoy: HOY })).toBe('12 de noviembre de 2025: 1RM 80 kilos');
    expect(etiquetaAbrirSesion('2026-11-12', HOY)).toBe('Abrir sesión del 12 de noviembre');
  });

  test('el eje X reparte fechas con columnas sin hueco y la gráfica de peso no cambia', () => {
    expect(desdeGraficaPeso).toBe(cadaCuantasFechas);
    expect(cadaCuantasFechas({ puntos: 12, anchoGrafica: 264, hueco: 0 })).toBe(3);
    expect(cadaCuantasFechas({ puntos: 12, anchoGrafica: 264 })).toBe(cadaCuantasFechas({ puntos: 12, anchoGrafica: 264, hueco: 3 }));
  });
});
