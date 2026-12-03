/**
 * Spec 271: «Mi próxima sesión», la sugerencia de progresión con una regla de la app (CA-1 a CA-13). Sin IA.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { render, screen, waitFor } from '@testing-library/react-native';
import * as gemini from '../src/services/gemini';
import ModalProgresoEjercicio from '../src/components/entrenamientos/ModalProgresoEjercicio';
import { STORAGE_KEY_RUTINAS } from '../src/services/rutinas';
import {
  PIE_PROGRESION,
  decidirProgresion,
  incrementoProgresion,
  objetivoDeRutina,
  redondearAbajo,
  textoProgresion,
  tratarComoMenor,
} from '../src/utils/progresionSugerida';

let n = 0;
const reg = (fecha, series, { implemento = 'Barra', ejercicio = 'Press banca', creadoEn, segundos = false } = {}) => ({
  id: `r${(n += 1)}`,
  ejercicio,
  fecha,
  grupoMuscular: 'Pecho',
  implemento,
  ...(creadoEn !== undefined ? { creadoEn } : {}),
  series: series.length,
  seriesDetalle: series.map(([peso, repeticiones, extra = {}], i) => ({
    serie: i + 1,
    peso,
    repeticiones,
    ...(segundos ? { segundos: true } : {}),
    ...extra,
  })),
});

const FECHAS = ['2026-11-01', '2026-11-04', '2026-11-07', '2026-11-10', '2026-11-13', '2026-11-16'];
const ses = (lista, opciones) => lista.map((series, i) => reg(FECHAS[i], series, opciones));
const x3 = (peso, reps = 8) => [[peso, reps], [peso, reps], [peso, reps]];
const decidir = (entrenamientos, extra = {}) =>
  decidirProgresion({ entrenamientos, nombre: extra.nombre ?? 'Press banca', menor: false, ...extra });

const congelar = (o) => {
  if (o && typeof o === 'object') {
    Object.values(o).forEach(congelar);
    Object.freeze(o);
  }
  return o;
};

describe('CA-1 y CA-2: forma de la decisión y pocos datos', () => {
  it('devuelve tipo, modo, series, basadaEn y motivo', () => {
    const d = decidir(ses([x3(75), x3(80), x3(80)]));
    expect(Object.keys(d).sort()).toEqual(['basadaEn', 'modo', 'motivo', 'previas', 'series', 'tipo']);
    expect(d.basadaEn).toBe('2026-11-07');
    expect(d.modo).toBe('carga');
    expect(typeof d.motivo.codigo).toBe('string');
  });

  it('con 2 sesiones: pocosDatos, «2 de 3» y sin series', () => {
    const d = decidir(ses([x3(80), x3(80)]));
    expect(d.tipo).toBe('pocosDatos');
    expect(d.series).toEqual([]);
    expect(d.motivo).toMatchObject({ sesiones: 2, necesarias: 3 });
  });

  it('sin sesiones: basadaEn null', () => {
    const d = decidir([]);
    expect(d.tipo).toBe('pocosDatos');
    expect(d.basadaEn).toBeNull();
    expect(d.motivo.sesiones).toBe(0);
  });

  it('no modifica sus entradas', () => {
    const entrenamientos = congelar(ses([x3(75), x3(80), x3(80)]));
    const rutinas = congelar([{ ejercicios: [{ ejercicio: 'Press banca', series: 3, repeticiones: 8 }] }]);
    const antes = JSON.stringify({ entrenamientos, rutinas });
    const d1 = decidirProgresion({ entrenamientos, nombre: 'Press banca', rutinas, menor: false });
    const d2 = decidirProgresion({ entrenamientos, nombre: 'Press banca', rutinas, menor: false });
    expect(d1).toEqual(d2);
    expect(JSON.stringify({ entrenamientos, rutinas })).toBe(antes);
  });
});

describe('CA-3: subir peso', () => {
  it('barra 80 kg × 8, 8, 8 dos veces → 82,5 kg × 8 en 3 series', () => {
    const d = decidir(ses([x3(75), x3(80), x3(80)]));
    expect(d.tipo).toBe('subirPeso');
    expect(d.series).toEqual([
      { peso: 82.5, repeticiones: 8 },
      { peso: 82.5, repeticiones: 8 },
      { peso: 82.5, repeticiones: 8 },
    ]);
  });

  it('40 kg → 42 kg (tope del 5 %)', () => {
    expect(decidir(ses([x3(37.5), x3(40), x3(40)])).series[0].peso).toBe(42);
  });

  it('9 kg en barra → subirReps (tope 0,45 kg)', () => {
    expect(decidir(ses([x3(8), x3(9), x3(9)])).tipo).toBe('subirReps');
  });

  it('mancuerna 20 kg → 21 kg; 8 kg → subirReps', () => {
    const m = { implemento: 'Mancuerna', ejercicio: 'Press banca' };
    expect(decidir(ses([x3(18), x3(20), x3(20)], m)).series[0].peso).toBe(21);
    expect(decidir(ses([x3(7), x3(8), x3(8)], m)).tipo).toBe('subirReps');
  });

  it('incrementoProgresion y redondearAbajo', () => {
    expect(incrementoProgresion(80, 'Barra')).toBe(2.5);
    expect(incrementoProgresion(40, 'Máquina')).toBe(2);
    expect(incrementoProgresion(9, 'Polea')).toBe(0);
    expect(incrementoProgresion(20, 'Mancuerna')).toBe(1);
    expect(incrementoProgresion(8, 'Mancuerna')).toBe(0);
    expect(redondearAbajo(72, 'Barra')).toBe(70);
    expect(redondearAbajo(18, 'Mancuerna')).toBe(18);
  });
});

describe('CA-4: repetir y subir repeticiones', () => {
  it('80 × 8, 8, 6 → repetir 80 × 8 nombrando la serie 3', () => {
    const d = decidir(ses([x3(80), x3(80), [[80, 8], [80, 8], [80, 6]]]));
    expect(d.tipo).toBe('repetir');
    expect(d.series).toEqual([{ peso: 80, repeticiones: 8 }, { peso: 80, repeticiones: 8 }, { peso: 80, repeticiones: 6 }]);
    expect(d.motivo).toMatchObject({ codigo: 'serieCorta', serie: 3 });
  });

  it('solo la última completada → 80 kg, 9 en la primera y 8 en las demás', () => {
    const d = decidir(ses([x3(80), [[80, 8], [80, 7], [80, 6]], x3(80)]));
    expect(d.tipo).toBe('subirReps');
    expect(d.series.map((s) => [s.peso, s.repeticiones])).toEqual([[80, 9], [80, 8], [80, 8]]);
  });

  it('si pasaría de 15 repeticiones → repetir', () => {
    const d = decidir(ses([x3(40, 15), [[40, 15], [40, 12]], x3(40, 15)]));
    expect(d.tipo).toBe('repetir');
    expect(d.motivo.codigo).toBe('topeReps');
  });
});

describe('CA-5: descarga', () => {
  it('estancamiento de 4 sesiones a 80 kg → 70 kg, mismas series y reps (gana a subir peso)', () => {
    const d = decidir(ses([x3(80), x3(80), x3(80), x3(80)]));
    expect(d.tipo).toBe('descarga');
    expect(d.motivo.codigo).toBe('estancamiento');
    expect(d.series).toEqual(x3(70).map(([peso, repeticiones]) => ({ peso, repeticiones })));
  });

  it('mancuerna de 20 kg → 18 kg', () => {
    const d = decidir(ses([x3(20), x3(20), x3(20), x3(20)], { implemento: 'Mancuerna' }));
    expect(d.tipo).toBe('descarga');
    expect(d.series[0].peso).toBe(18);
  });

  // 1RM subiendo (no hay estancamiento) y peso máximo bajando.
  it('4 sesiones con el peso bajando estrictamente → descarga por bajada', () => {
    const d = decidir(ses([[[90, 3]], [[85, 6]], [[80, 10]], [[75, 12]]]));
    expect(d.tipo).toBe('descarga');
    expect(d.motivo.codigo).toBe('pesoBajando');
    expect(d.series).toEqual([{ peso: 67.5, repeticiones: 12 }]);
  });

  it('3 sesiones bajando → no hay descarga', () => {
    expect(decidir(ses([[[85, 6]], [[80, 10]], [[75, 12]]])).tipo).not.toBe('descarga');
  });

  it('4 sesiones con un empate → no hay descarga', () => {
    expect(decidir(ses([[[90, 3]], [[85, 6]], [[85, 10]], [[75, 12]]])).tipo).not.toBe('descarga');
  });
});

describe('CA-6: peso corporal', () => {
  const dominadas = (lista) => ses(lista, { implemento: 'Corporal', ejercicio: 'Dominadas' });

  it('dos últimas completadas → +1 repetición en cada serie, sin peso', () => {
    const d = decidir(dominadas([x3(0, 6), x3(0, 8), x3(0, 8)]), { nombre: 'Dominadas' });
    expect(d.modo).toBe('corporal');
    expect(d.tipo).toBe('subirReps');
    expect(d.series).toEqual([
      { peso: 0, repeticiones: 9 },
      { peso: 0, repeticiones: 9 },
      { peso: 0, repeticiones: 9 },
    ]);
  });

  it('nunca descarga ni subir peso, aunque esté estancado', () => {
    const d = decidir(dominadas([x3(0, 8), x3(0, 8), x3(0, 8), x3(0, 8)]), { nombre: 'Dominadas' });
    expect(['descarga', 'subirPeso']).not.toContain(d.tipo);
    expect(d.series.every((s) => s.peso === 0)).toBe(true);
  });

  it('con serie asistida en la última sesión → repetir', () => {
    const asistida = [[10, 8, { asistida: true }], [0, 8], [0, 8]];
    const d = decidir(dominadas([x3(0, 8), x3(0, 8), asistida]), { nombre: 'Dominadas' });
    expect(d.tipo).toBe('repetir');
    expect(d.motivo.codigo).toBe('asistida');
  });
});

describe('CA-7: tiempo', () => {
  it('plancha en segundos → +5 s, segundos: true y peso 0', () => {
    const lista = ses([x3(0, 30), x3(0, 30), x3(0, 30)], { implemento: 'Corporal', ejercicio: 'Plancha', segundos: true });
    const d = decidir(lista, { nombre: 'Plancha' });
    expect(d.modo).toBe('tiempo');
    expect(d.tipo).toBe('subirReps');
    expect(d.series).toEqual([
      { peso: 0, repeticiones: 35, segundos: true },
      { peso: 0, repeticiones: 35, segundos: true },
      { peso: 0, repeticiones: 35, segundos: true },
    ]);
  });

  it('modo tiempo también por el nombre', () => {
    const lista = ses([x3(0, 30), x3(0, 30), x3(0, 30), x3(0, 30)], { implemento: 'Corporal', ejercicio: 'Plancha lateral' });
    const d = decidir(lista, { nombre: 'Plancha lateral' });
    expect(d.modo).toBe('tiempo');
    expect(['descarga', 'subirPeso']).not.toContain(d.tipo);
  });
});

describe('CA-8: menores y edad desconocida', () => {
  const caso = ses([x3(75), x3(80), x3(80)]);
  const REF = new Date(2026, 11, 3);
  const perfil = (fechaNacimiento, onboardingCompletado = true) => ({ fechaNacimiento, onboardingCompletado });
  const conPerfil = (p, ref = REF) =>
    decidirProgresion({ entrenamientos: caso, nombre: 'Press banca', menor: tratarComoMenor(p, ref) });

  it.each([
    ['16 años', perfil('2010-06-01')],
    ['sin fecha válida', perfil('2010-02-30')],
    ['sin alta completa', perfil('1990-01-01', false)],
    ['sin perfil', null],
  ])('%s → subirReps sin superar el peso de la última sesión', (_, p) => {
    const d = conPerfil(p);
    expect(d.tipo).toBe('subirReps');
    expect(d.motivo.limitadoPorEdad).toBe(true);
    expect(Math.max(...d.series.map((s) => s.peso))).toBeLessThanOrEqual(80);
  });

  it('18 años cumplidos el día de referencia → subirPeso', () => {
    expect(conPerfil(perfil('2008-12-03')).tipo).toBe('subirPeso');
    expect(conPerfil(perfil('2008-12-04')).tipo).toBe('subirReps');
  });

  it('sin `menor`, la regla es prudente', () => {
    expect(decidirProgresion({ entrenamientos: caso, nombre: 'Press banca' }).tipo).toBe('subirReps');
  });

  it('la descarga sí se permite a menores', () => {
    const d = decidirProgresion({ entrenamientos: ses([x3(80), x3(80), x3(80), x3(80)]), nombre: 'Press banca', menor: true });
    expect(d.tipo).toBe('descarga');
  });
});

describe('CA-9: datos fuera de rango', () => {
  it('una serie de 800 kg y otra de 150 reps no cuentan', () => {
    const lista = ses([x3(75), x3(80), [[80, 8], [80, 8], [80, 8], [800, 8], [80, 150]]]);
    const d = decidir(lista);
    expect(d.tipo).toBe('subirPeso');
    expect(d.series[0].peso).toBe(82.5);
  });

  it('una sesión de 200 kg entre las de 80 se ignora y lo dice el motivo', () => {
    const d = decidir(ses([x3(80), x3(200), x3(80), x3(80)]));
    expect(d.motivo.ignoradas).toBe(1);
    expect(d.series[0].peso).toBe(82.5);
  });

  it('si al quitarla quedan menos de 3 → pocosDatos', () => {
    const d = decidir(ses([x3(80), x3(200), x3(80)]));
    expect(d.tipo).toBe('pocosDatos');
    expect(d.motivo).toMatchObject({ sesiones: 2, ignoradas: 1 });
  });

  it('calentamientos y cardio no cuentan', () => {
    const lista = [
      ...ses([x3(75), x3(80), [[40, 10, { tipo: 'calentamiento' }], ...x3(80)]]),
      { id: 'c1', tipo: 'cardio', ejercicio: 'Press banca', fecha: '2026-11-08', actividad: 'otra', minutos: 30 },
    ];
    const d = decidir(lista);
    expect(d.tipo).toBe('subirPeso');
    expect(d.basadaEn).toBe('2026-11-07');
  });
});

describe('CA-10: rutina', () => {
  const rutinas = (item) => [{ nombre: 'A', ejercicios: [{ ejercicio: 'Remo', series: 3, repeticiones: 12 }, item] }];

  it('4 × 10 en la rutina: 3 series de 10 no completan', () => {
    const lista = ses([[[60, 10], [60, 10], [60, 10], [60, 10]], x3(60, 10), x3(60, 10)]);
    const d = decidir(lista, { rutinas: rutinas({ ejercicio: 'Press banca', series: 4, repeticiones: 10 }) });
    expect(d.tipo).toBe('repetir');
    expect(d.series).toHaveLength(4);
    expect(d.series[0]).toEqual({ peso: 60, repeticiones: 10 });
    expect(d.motivo).toMatchObject({ codigo: 'serieCorta', faltanSeries: true, hechas: 3, objetivo: 4 });
  });

  it('un ítem sin repeticiones usa el objetivo sin rutina', () => {
    expect(objetivoDeRutina(rutinas({ ejercicio: 'Press banca', series: 4, repeticiones: null }), 'Press banca')).toBeNull();
    const d = decidir(ses([x3(75), x3(80), x3(80)]), { rutinas: rutinas({ ejercicio: 'Press banca', series: 4, repeticiones: null }) });
    expect(d.tipo).toBe('subirPeso');
    expect(d.series).toHaveLength(3);
  });

  it('series no válidas en la rutina: cuentan las de la última sesión', () => {
    expect(objetivoDeRutina(rutinas({ ejercicio: 'Press banca', series: 0, repeticiones: 8 }), 'Press banca')).toEqual({
      series: null,
      repeticiones: 8,
    });
    const d = decidir(ses([x3(75), x3(80), x3(80)]), { rutinas: rutinas({ ejercicio: 'Press banca', series: 'x', repeticiones: 8 }) });
    expect(d.tipo).toBe('subirPeso');
    expect(d.series).toHaveLength(3);
  });
});

describe('CA-11: textos fijos', () => {
  const t = (entrenamientos, extra) => textoProgresion(decidir(entrenamientos, extra));

  it('cada decisión con su texto', () => {
    const subir = t(ses([x3(75), x3(80), x3(80)]));
    expect(subir.titulo).toMatch(/^Próxima vez: 82,5\skg × 8, 8, 8$/);
    expect(subir.titulo).toContain('82,5 kg');
    expect(t(ses([x3(80), [[80, 8], [80, 7]], x3(80)])).titulo).toMatch(
      /^Mantén 80\skg y busca 9 repeticiones en la primera serie$/
    );
    const repetir = t(ses([x3(80), x3(80), [[80, 8], [80, 8], [80, 6]]]));
    expect(repetir.titulo).toMatch(/^Repite 80\skg × 8, 8, 6$/);
    expect(repetir.porque).toBe('La última vez la serie 3 se quedó en 6 de 8 repeticiones.');
    expect(t(ses([x3(80), x3(80), x3(80), x3(80)])).titulo).toMatch(/^Toca una sesión ligera: 3 series con 70\skg$/);
    const pocos = t(ses([x3(80), x3(80)]));
    expect(pocos).toEqual({ titulo: 'Necesito más sesiones para recomendarte', porque: 'Llevas 2 de 3.' });
    const plancha = t(ses([x3(0, 30), x3(0, 30), x3(0, 30)], { ejercicio: 'Plancha', segundos: true }), { nombre: 'Plancha' });
    expect(plancha.titulo).toContain('35 s');
  });

  it('ningún texto menciona el 1RM, lesiones, medicamentos ni suplementos', () => {
    const casos = [
      ses([x3(75), x3(80), x3(80)]),
      ses([x3(80), x3(80), x3(80), x3(80)]),
      ses([[[90, 3]], [[85, 6]], [[80, 10]], [[75, 12]]]),
      ses([x3(80), x3(80), [[80, 8], [80, 8], [80, 6]]]),
      ses([x3(80), [[80, 8], [80, 7]], x3(80)]),
      ses([x3(40, 15), [[40, 15], [40, 12]], x3(40, 15)]),
      ses([x3(8), x3(9), x3(9)]),
      ses([x3(80), x3(200), x3(80)]),
    ];
    const textos = casos.flatMap((c) => Object.values(textoProgresion(decidir(c))));
    textos.push(...Object.values(textoProgresion(decidirProgresion({ entrenamientos: casos[0], nombre: 'Press banca' }))));
    textos.forEach((txt) => expect(txt).not.toMatch(/1RM|lesi|dolor|medic|suplement/i));
    expect(PIE_PROGRESION).toBe('Si sientes dolor, para y consulta a un profesional.');
  });
});

describe('CA-12 y CA-13: tarjeta en «Ver progreso»', () => {
  const ADULTO = { onboardingCompletado: true, fechaNacimiento: '1995-05-05' };
  const montar = (entrenamientos, perfil) =>
    render(
      <ModalProgresoEjercicio visible nombreEjercicio="Press banca" entrenamientos={entrenamientos} onCerrar={jest.fn()} perfil={perfil} />
    );
  let fetchOriginal;

  beforeEach(async () => {
    await AsyncStorage.clear();
    fetchOriginal = global.fetch;
    global.fetch = jest.fn();
  });
  afterEach(() => {
    global.fetch = fetchOriginal;
  });

  it('adulto: encabezado, etiqueta, título, porqué y pie, sin escribir ni llamar a Gemini', async () => {
    const espiaGemini = jest.spyOn(gemini, 'explicarProgresoConGemini');
    AsyncStorage.setItem.mockClear();
    await montar(ses([x3(75), x3(80), x3(80)]), ADULTO);
    expect(screen.getByRole('header', { name: 'Mi próxima sesión' })).toBeTruthy();
    expect(screen.getByText('Sugerencia')).toBeTruthy();
    expect(await screen.findByText(/^Próxima vez: 82,5\skg × 8, 8, 8$/)).toBeTruthy();
    expect(screen.getByText(PIE_PROGRESION)).toBeTruthy();
    expect(screen.queryByText('Sumamos repeticiones antes que peso.')).toBeNull();
    // Convive con lo que ya había.
    expect(screen.getByText('Sesiones')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Explicar mi progreso/ })).toBeTruthy();
    expect(screen.getByLabelText(/^Peso máximo: 80 kilos/)).toBeTruthy();
    await waitFor(() => expect(AsyncStorage.getItem).toHaveBeenCalled());
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    expect(espiaGemini).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalled();
    espiaGemini.mockRestore();
  });

  it('sin perfil: nota de menores y sin subir peso', async () => {
    await montar(ses([x3(75), x3(80), x3(80)]), undefined);
    expect(await screen.findByText('Sumamos repeticiones antes que peso.')).toBeTruthy();
    expect(screen.getByText(/^Mantén 80\skg y busca 9 repeticiones en la primera serie$/)).toBeTruthy();
  });

  it('usa el objetivo de la rutina guardada', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_RUTINAS,
      JSON.stringify([
        {
          id: 'r1',
          nombre: 'Pecho',
          ejercicios: [{ ejercicio: 'Press banca', grupoMuscular: 'Pecho', implemento: 'Barra', series: 4, repeticiones: 8 }],
          creadoEn: 1,
          actualizadoEn: 1,
        },
      ])
    );
    await montar(ses([x3(75), x3(80), x3(80)]), ADULTO);
    expect(await screen.findByText(/^Repite 80\skg × 8, 8, 8, 8$/)).toBeTruthy();
    expect(screen.getByText('La última vez hiciste 3 de 4 series.')).toBeTruthy();
  });

  it('con historial vacío no sale la tarjeta', async () => {
    await montar([], ADULTO);
    expect(screen.queryByTestId('tarjeta-proxima-sesion')).toBeNull();
  });
});
