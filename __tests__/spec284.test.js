/**
 * Spec 284: la caminata cuenta como medio día en la meta semanal de entrenos (CA-1 a CA-5) y la sugerencia de
 * progresión sube peso a quien ya sube (CA-6) sin pedir menos repeticiones de las hechas (CA-7).
 */
import '../test-utils/setupComponentes';
import { resumenSemanaEntrenos, textoSemana } from '../src/utils/motivacionEntrenos';
import { cifraDias, textoCantidadDias, verboFaltar } from '../src/utils/plural';
import { lineaMetaSemanal } from '../src/components/inicio/MetaSemanalConstancia';
import { textoEstadoSemana, textoImagenSemana } from '../src/components/TarjetaMotivacion';
import { siguienteAccion } from '../src/utils/siguienteAccion';
import { decidirProgresion, textoProgresion } from '../src/utils/progresionSugerida';

// Semana del lunes 2026-11-30; hoy es domingo 2026-12-06.
const HOY = '2026-12-06';
const fuerza = (fecha) => ({ id: `f${fecha}`, fecha, ejercicio: 'Press banca', seriesDetalle: [{ serie: 1, peso: 40, repeticiones: 8 }] });
const cardio = (fecha, actividad) => ({ id: `c${fecha}${actividad}`, fecha, tipo: 'cardio', minutos: 20, ...(actividad ? { actividad } : {}) });

describe('CA-1 y CA-2: caminata = medio día en resumenSemanaEntrenos', () => {
  test('lunes y miércoles fuerza, jueves solo caminata, meta 3 → 2,5 y falta medio día', () => {
    const r = resumenSemanaEntrenos([fuerza('2026-11-30'), fuerza('2026-12-02'), cardio('2026-12-03', 'caminar')], HOY, 3);
    expect(r.diasEntrenados).toBe(2.5);
    expect(r.cumplida).toBe(false);
    expect(r.restantes).toBe(0.5);
    const jueves = r.dias.find((d) => d.fecha === '2026-12-03');
    expect(jueves.entreno).toBe(true);
    expect(jueves.medio).toBe(true);
    expect(r.dias.find((d) => d.fecha === '2026-11-30').medio).toBe(false);
  });

  test('dos caminatas en días distintos y una fuerza, meta 2 → 2, cumplida', () => {
    const r = resumenSemanaEntrenos([cardio('2026-11-30', 'caminar'), cardio('2026-12-01', 'caminar'), fuerza('2026-12-02')], HOY, 2);
    expect(r.diasEntrenados).toBe(2);
    expect(r.cumplida).toBe(true);
    expect(r.restantes).toBe(0);
  });

  test('caminata y fuerza el mismo día cuenta 1', () => {
    const r = resumenSemanaEntrenos([cardio('2026-11-30', 'caminar'), fuerza('2026-11-30')], HOY, 3);
    expect(r.diasEntrenados).toBe(1);
    expect(r.dias[0].medio).toBe(false);
  });

  test('CA-3b: cardio sin actividad o con otra actividad cuenta como día completo', () => {
    const r = resumenSemanaEntrenos([cardio('2026-11-30'), cardio('2026-12-01', 'correr')], HOY, 3);
    expect(r.diasEntrenados).toBe(2);
  });
});

describe('CA-3: textos con medios', () => {
  test('funciones puras', () => {
    expect(cifraDias(2.5)).toBe('2,5');
    expect(cifraDias(3)).toBe('3');
    expect(textoCantidadDias(0.5)).toBe('medio día');
    expect(textoCantidadDias(1)).toBe('1 día');
    expect(textoCantidadDias(1.5)).toBe('1,5 días');
    expect(textoCantidadDias(3)).toBe('3 días');
    expect(verboFaltar(0.5)).toBe('falta');
    expect(verboFaltar(1)).toBe('falta');
    expect(verboFaltar(1.5)).toBe('faltan');
  });

  const semana = (diasEntrenados, meta) => ({
    diasEntrenados,
    meta,
    restantes: Math.max(0, meta - diasEntrenados),
    cumplida: diasEntrenados >= meta,
    dias: [{ fecha: '2026-11-30', nombre: 'lunes', entreno: true }],
  });

  test('2,5 de 3: Inicio, Entrenos, tarjeta e imagen', () => {
    const s = semana(2.5, 3);
    expect(lineaMetaSemanal(s)).toBe('Entrenaste 2,5 de 3 días esta semana');
    expect(textoSemana({ dias: 2.5, meta: 3 }).visible).toBe('2,5 de 3 días esta semana');
    expect(textoEstadoSemana(s)).toBe('Te falta medio día para tu meta.');
    expect(textoImagenSemana(s)).toContain('2,5 de 3 días');
  });

  test('1,5 de 3: «faltan 1,5 días»; nunca «0,5 días»', () => {
    const s = semana(1.5, 3);
    expect(textoEstadoSemana(s)).toBe('Te faltan 1,5 días para tu meta.');
    expect(lineaMetaSemanal(s)).toBe('Entrenaste 1,5 de 3 días esta semana');
    expect(textoEstadoSemana(semana(2.5, 3))).not.toContain('0,5');
  });

  test('CA-3b: meta cumplida con medios, 3,5 días', () => {
    expect(textoSemana({ dias: 3.5, meta: 3 }).visible).toBe('Meta cumplida · 3,5 días');
    expect(lineaMetaSemanal(semana(3.5, 3))).toBe('Entrenaste 3,5 días esta semana');
  });

  test('con cifras enteras todo sale igual que antes', () => {
    expect(textoSemana({ dias: 2, meta: 3 }).visible).toBe('2 de 3 días esta semana');
    expect(textoSemana({ dias: 4, meta: 3 }).visible).toBe('Meta cumplida · 4 días');
    expect(textoEstadoSemana(semana(2, 3))).toBe('Te falta 1 día para tu meta.');
    expect(textoEstadoSemana(semana(1, 3))).toBe('Te faltan 2 días para tu meta.');
  });
});

describe('CA-5: Siguiente acción con la suma', () => {
  const BASE = {
    perfilCompleto: true,
    hayMeta: true,
    ejerciciosHoy: 0,
    proteinas: 150,
    metaProteinas: 120,
    aguaMl: 3000,
    metaAgua: 3000,
    comidasHoy: 2,
    kcal: 1800,
    metaKcal: 2000,
    hoyHayActividad: true,
    metaSemanal: 3,
    diasEntrenadosSemana: 2.5,
  };

  test('2,5 de 3: «Te falta medio día esta semana.»', () => {
    expect(siguienteAccion(BASE, 10).texto).toBe('Aún no entrenas hoy. Te falta medio día esta semana.');
  });

  test('falta 0,5 con 1 día por delante en la semana', () => {
    expect(siguienteAccion({ ...BASE, diasQuedanSemana: 1 }, 10).texto).toBe('Aún no entrenas hoy. Te falta medio día esta semana.');
  });
});

let n = 0;
const reg = (fecha, series) => ({
  id: `r${(n += 1)}`,
  ejercicio: 'Press banca',
  fecha,
  grupoMuscular: 'Pecho',
  implemento: 'Barra',
  series: series.length,
  seriesDetalle: series.map(([peso, repeticiones], i) => ({ serie: i + 1, peso, repeticiones })),
});
const FECHAS = ['2026-11-01', '2026-11-04', '2026-11-07', '2026-11-10'];
const ses = (lista) => lista.map((series, i) => reg(FECHAS[i], series));
const x3 = (peso, reps = 8) => [[peso, reps], [peso, reps], [peso, reps]];
const decidir = (entrenamientos, extra = {}) =>
  decidirProgresion({ entrenamientos, nombre: 'Press banca', menor: false, ...extra });
const rutina = (repeticiones) => [{ ejercicios: [{ ejercicio: 'Press banca', series: 3, repeticiones }] }];
const reps = (d) => d.series.map((s) => s.repeticiones);

describe('CA-6: sube peso a quien ya sube', () => {
  test('80 × 8 y luego 82,5 × 8, adulto → 85 kg × 8', () => {
    const d = decidir(ses([x3(77.5), x3(80), x3(82.5)]));
    expect(d.tipo).toBe('subirPeso');
    expect(d.series[0].peso).toBe(85);
    expect(reps(d)).toEqual([8, 8, 8]);
  });

  test('tras una descarga (72,5 → 80) no sube peso', () => {
    const d = decidir(ses([x3(80), x3(72.5), x3(80)]));
    expect(d.tipo).not.toBe('subirPeso');
  });

  test('penúltima con más peso que la última no cuenta', () => {
    const d = decidir(ses([x3(80), x3(85), x3(82.5)]));
    expect(d.tipo).not.toBe('subirPeso');
  });

  test('menor: subirReps, sin superar el peso de la última', () => {
    const d = decidir(ses([x3(77.5), x3(80), x3(82.5)]), { menor: true });
    expect(d.tipo).toBe('subirReps');
    expect(Math.max(...d.series.map((s) => s.peso))).toBeLessThanOrEqual(82.5);
  });
});

describe('CA-7: la primera serie nunca pide menos de lo hecho', () => {
  test('rutina de 10, última 82,5 × 12, penúltima corta → 13, 10, 10', () => {
    const d = decidir(ses([x3(82.5, 10), [[82.5, 10], [82.5, 10], [82.5, 7]], x3(82.5, 12)]), { rutinas: rutina(10) });
    expect(d.tipo).toBe('subirReps');
    expect(reps(d)).toEqual([13, 10, 10]);
    expect(textoProgresion(d).titulo).toContain('13 repeticiones');
  });

  test('con 15 hechas pasa el tope: repite 15, 15, 15', () => {
    const d = decidir(ses([x3(82.5, 10), [[82.5, 10], [82.5, 10], [82.5, 7]], x3(82.5, 15)]), { rutinas: rutina(10) });
    expect(d.tipo).toBe('repetir');
    expect(reps(d)).toEqual([15, 15, 15]);
  });

  test('menor con dosCompletadas a 12 y rutina de 10 → 13, 10, 10', () => {
    const d = decidir(ses([x3(82.5, 10), x3(82.5, 12), x3(82.5, 12)]), { rutinas: rutina(10), menor: true });
    expect(d.tipo).toBe('subirReps');
    expect(d.motivo.codigo).toBe('dosCompletadas');
    expect(reps(d)).toEqual([13, 10, 10]);
  });
});
