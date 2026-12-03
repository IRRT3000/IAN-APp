/**
 * Spec 260: progreso y récords con peso corporal y por tiempo. CA-1 (ejercicios de tiempo), CA-2 (Live Mode en
 * segundos), CA-3 (`maxReps` y récords sin peso), CA-4 (`registroEsRecord` sin peso) y CA-5 (métricas
 * «Repeticiones» y «Tiempo» en «Ver progreso» y en «Explicar mi progreso»).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import ModalProgresoEjercicio from '../src/components/entrenamientos/ModalProgresoEjercicio';
import { esEjercicioDeTiempo } from '../src/utils/ejercicioDeTiempo';
import {
  historialEjercicio,
  recordsEjercicio,
  registroEsRecord,
  resumirSeries,
  seriesDeRegistro,
} from '../src/utils/progresoEjercicio';
import { textoPunto } from '../src/utils/graficaEjercicio';
import {
  PREFIJO_EXPLICACION_PROGRESO,
  claveExplicacionProgreso,
  construirContextoProgreso,
  construirPromptExplicacionProgreso,
} from '../src/utils/explicacionProgreso';

jest.mock('../src/utils/useTemporizadorDescanso', () => ({
  useTemporizadorDescanso: () => ({
    activo: false,
    terminado: false,
    restante: 0,
    iniciar: jest.fn(),
    sumar: jest.fn(),
    saltar: jest.fn(),
  }),
}));
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/services/haptics', () => {
  const real = jest.requireActual('../src/services/haptics');
  return Object.fromEntries(Object.keys(real).map((k) => [k, typeof real[k] === 'function' ? jest.fn() : real[k]]));
});
jest.mock('../src/services/sonidos', () => ({
  ...jest.requireActual('../src/services/sonidos'),
  reproducirSonido: jest.fn(),
}));

const HOY = '2026-11-30';
const PLANCHA = { id: 'base-core-3', nombre: 'Plancha isométrica abdominal', grupoMuscular: 'Core', implemento: 'Corporal' };

const reg = (id, ejercicio, fecha, series, extra = {}) => ({
  id,
  ejercicio,
  fecha,
  grupoMuscular: 'Piernas',
  implemento: 'Corporal',
  series: series.length,
  seriesDetalle: series.map((s, i) => ({ serie: i + 1, ...s })),
  creadoEn: Number(fecha.replace(/-/g, '')),
  ...extra,
});
const reps = (...lista) => lista.map((r) => ({ peso: 0, repeticiones: r }));
const segs = (...lista) => lista.map((r) => ({ peso: 0, repeticiones: r, segundos: true }));

const vaciar = async () => {
  await act(async () => {});
  await act(async () => {});
};

describe('CA-1: ejercicios de tiempo', () => {
  test('las dos planchas del catálogo y la regla del nombre', () => {
    expect(esEjercicioDeTiempo('Plancha isométrica abdominal')).toBe(true);
    expect(esEjercicioDeTiempo('Plancha lateral isométrica')).toBe(true);
    expect(esEjercicioDeTiempo('  PLANCHA con toque de hombro')).toBe(true);
    expect(esEjercicioDeTiempo('Sentadilla ISOMÉTRICA en pared')).toBe(true);
    expect(esEjercicioDeTiempo('Dominadas')).toBe(false);
    expect(esEjercicioDeTiempo('Remo en plancha')).toBe(false);
    expect(esEjercicioDeTiempo(null)).toBe(false);
  });
});

describe('CA-2: Live Mode en segundos', () => {
  test('sin rutina, la primera fila de una plancha va en segundos y «Agregar serie» copia el flag', async () => {
    const onTerminar = jest.fn(() => Promise.resolve(true));
    await render(
      <LiveModeModal visible ejercicioActivo={PLANCHA} onTerminarEjercicio={onTerminar} onDescartarEjercicio={jest.fn()} />
    );
    await screen.findByLabelText('Segundos de la serie 1');
    await act(async () => {});
    await fireEvent.changeText(screen.getByLabelText('Segundos de la serie 1'), '45');
    await fireEvent.press(screen.getByRole('button', { name: 'Agregar serie' }));
    // Se toca la fila nueva para que no cuente como copia sin tocar (Spec 134).
    await fireEvent.changeText(screen.getByLabelText('Segundos de la serie 2'), '40');
    await fireEvent.press(screen.getByRole('button', { name: 'Terminar y guardar ejercicio' }));
    const guardadas = onTerminar.mock.calls[0][0].seriesDetalle;
    expect(guardadas.every((s) => s.segundos === true)).toBe(true);
    expect(guardadas[0]).toEqual({ serie: 1, peso: 0, repeticiones: 45, segundos: true });
  });

  test('en una rutina, el ítem de una plancha sin `segundos` se prepara en segundos', async () => {
    const rutina = {
      id: 'r1',
      nombre: 'Core',
      indice: 0,
      ejercicios: [{ ejercicio: PLANCHA.nombre, series: 2, repeticiones: 30 }],
    };
    const onTerminar = jest.fn(() => Promise.resolve(true));
    await render(
      <LiveModeModal
        visible
        ejercicioActivo={PLANCHA}
        rutinaEnCurso={rutina}
        onTerminarEjercicio={onTerminar}
        onDescartarEjercicio={jest.fn()}
      />
    );
    await screen.findByLabelText('Segundos de la serie 1');
    await act(async () => {});
    expect(screen.getByLabelText('Segundos de la serie 2').props.value).toBe('30');
  });

  test('editar una plancha vieja guardada en reps y guardar la deja en reps', async () => {
    const vieja = reg('pv', PLANCHA.nombre, '2026-11-10', reps(30, 25), { grupoMuscular: 'Core' });
    const onTerminar = jest.fn(() => Promise.resolve(true));
    await render(
      <LiveModeModal
        visible
        ejercicioActivo={PLANCHA}
        registroEditando={vieja}
        onTerminarEjercicio={onTerminar}
        onDescartarEjercicio={jest.fn()}
      />
    );
    await screen.findByLabelText('Repeticiones, serie 1');
    await act(async () => {});
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));
    const guardadas = onTerminar.mock.calls[0][0].seriesDetalle;
    expect(guardadas.map((s) => s.repeticiones)).toEqual([30, 25]);
    expect(guardadas.some((s) => 'segundos' in s)).toBe(false);
  });

  test('un ejercicio de reps sigue naciendo en repeticiones', async () => {
    await render(
      <LiveModeModal
        visible
        ejercicioActivo={{ id: 'd1', nombre: 'Dominadas', grupoMuscular: 'Espalda', implemento: 'Corporal' }}
        onTerminarEjercicio={jest.fn()}
        onDescartarEjercicio={jest.fn()}
      />
    );
    await screen.findByLabelText('Repeticiones, serie 1');
    await act(async () => {});
    expect(screen.queryByLabelText('Segundos de la serie 1')).toBeNull();
  });
});

describe('CA-3 y CA-4: récords sin peso', () => {
  const SENTADILLAS = [
    reg('s1', 'Sentadillas', '2026-11-20', reps(12, 15)),
    reg('s2', 'Sentadillas', '2026-11-25', reps(16, 10)),
  ];

  test('`resumirSeries` da `maxReps` solo de las series sin peso efectivo', () => {
    expect(resumirSeries(seriesDeRegistro(SENTADILLAS[1])).maxReps).toBe(16);
    const asistida = reg('a', 'Dominadas', '2026-11-20', [
      { peso: 20, repeticiones: 9, asistida: true },
      { peso: 10, repeticiones: 12 },
    ]);
    expect(resumirSeries(seriesDeRegistro(asistida)).maxReps).toBe(9);
    expect(resumirSeries(seriesDeRegistro(reg('p', 'Plancha', '2026-11-20', segs(40)))).maxReps).toBe(0);
  });

  test('`recordsEjercicio` añade `mejoresReps` y `mejorTiempo`', () => {
    const r = recordsEjercicio(historialEjercicio(SENTADILLAS, 'Sentadillas'));
    expect(r.mejoresReps).toEqual({ valor: 16, fecha: '2026-11-25' });
    expect(r.mejorTiempo).toEqual({ valor: 0, fecha: '2026-11-20' });
    const planchas = [reg('p1', 'Plancha', '2026-11-20', segs(40)), reg('p2', 'Plancha', '2026-11-22', segs(30, 50))];
    expect(recordsEjercicio(historialEjercicio(planchas, 'Plancha')).mejorTiempo).toEqual({ valor: 50, fecha: '2026-11-22' });
  });

  test('16 sentadillas tras 15 es récord; 15 no; el primer día no', () => {
    expect(registroEsRecord(SENTADILLAS, SENTADILLAS[1])).toBe(true);
    expect(registroEsRecord(SENTADILLAS, SENTADILLAS[0])).toBe(false);
    const igual = [SENTADILLAS[0], reg('s3', 'Sentadillas', '2026-11-26', reps(15))];
    expect(registroEsRecord(igual, igual[1])).toBe(false);
    // El primer día sin peso tras días con peso tampoco (no hay marca anterior que superar).
    const tras = [reg('c1', 'Fondos', '2026-11-20', [{ peso: 10, repeticiones: 8 }]), reg('c2', 'Fondos', '2026-11-22', reps(12))];
    expect(registroEsRecord(tras, tras[1])).toBe(false);
  });

  test('más segundos que cualquier día anterior es récord', () => {
    const planchas = [reg('p1', 'Plancha', '2026-11-20', segs(40)), reg('p2', 'Plancha', '2026-11-22', segs(45))];
    expect(registroEsRecord(planchas, planchas[1])).toBe(true);
    const peor = [planchas[0], reg('p3', 'Plancha', '2026-11-23', segs(40))];
    expect(registroEsRecord(peor, peor[1])).toBe(false);
  });

  test('los récords de peso no cambian', () => {
    const banca = [
      reg('b1', 'Press', '2026-11-20', [{ peso: 60, repeticiones: 8 }], { implemento: 'Barra' }),
      reg('b2', 'Press', '2026-11-22', [{ peso: 60, repeticiones: 20 }], { implemento: 'Barra' }),
      reg('b3', 'Press', '2026-11-24', [{ peso: 55, repeticiones: 8 }], { implemento: 'Barra' }),
    ];
    expect(registroEsRecord(banca, banca[1])).toBe(false);
    expect(registroEsRecord(banca, banca[2])).toBe(false);
  });
});

describe('CA-5: «Ver progreso» y «Explicar mi progreso»', () => {
  const DOMINADAS = [
    reg('d1', 'Dominadas', '2026-11-20', reps(8, 6), { grupoMuscular: 'Espalda' }),
    reg('d2', 'Dominadas', '2026-11-25', reps(10, 7), { grupoMuscular: 'Espalda' }),
  ];
  const PLANCHAS = [
    reg('p1', 'Plancha isométrica abdominal', '2026-11-20', segs(40), { grupoMuscular: 'Core' }),
    reg('p2', 'Plancha isométrica abdominal', '2026-11-25', segs(55), { grupoMuscular: 'Core' }),
  ];
  const montar = async (nombre, entrenamientos) => {
    await render(
      <ModalProgresoEjercicio visible nombreEjercicio={nombre} entrenamientos={entrenamientos} onCerrar={jest.fn()} hoy={HOY} />
    );
    await vaciar();
  };

  test('dominadas: «Repeticiones» por defecto, con su gráfica y su ficha en reps', async () => {
    await montar('Dominadas', DOMINADAS);
    expect(screen.getByRole('radio', { name: 'Repeticiones' })).toBeChecked();
    expect(screen.queryByRole('radio', { name: 'Tiempo' })).toBeNull();
    expect(screen.queryByText('Sin datos de peso para esta métrica.')).toBeNull();
    expect(screen.getByLabelText(/^Más repeticiones: 10 repeticiones, el /)).toBeTruthy();
    expect(screen.getAllByText('10\u00A0reps').length).toBeGreaterThan(0);
    expect(screen.queryByLabelText(/^Peso máximo:/)).toBeNull();
  });

  test('plancha: «Tiempo» por defecto, en segundos', async () => {
    await montar('Plancha isométrica abdominal', PLANCHAS);
    expect(screen.getByRole('radio', { name: 'Tiempo' })).toBeChecked();
    expect(screen.queryByRole('radio', { name: 'Repeticiones' })).toBeNull();
    expect(screen.getByLabelText(/^Mejor tiempo: 55 segundos, el /)).toBeTruthy();
  });

  test('un ejercicio con peso sigue igual: sin «Repeticiones» ni «Tiempo»', async () => {
    const banca = [
      reg('b1', 'Press', '2026-11-20', [{ peso: 60, repeticiones: 8 }], { implemento: 'Barra' }),
      reg('b2', 'Press', '2026-11-22', [{ peso: 62.5, repeticiones: 8 }], { implemento: 'Barra' }),
    ];
    await montar('Press', banca);
    expect(screen.getByRole('radio', { name: '1RM estimado' })).toBeChecked();
    expect(screen.queryByRole('radio', { name: 'Repeticiones' })).toBeNull();
    expect(screen.getByLabelText(/^Peso máximo: 62,5 kilos, el /)).toBeTruthy();
  });

  test('textos del punto con su unidad', () => {
    expect(textoPunto({ fecha: '2026-11-25', valor: 10 }, 'maxReps', { hoy: HOY })).toBe('25 de noviembre: Repeticiones 10 repeticiones');
    expect(textoPunto({ fecha: '2026-11-25', valor: 55 }, 'maxSegundos', { hoy: HOY })).toBe('25 de noviembre: Tiempo 55 segundos');
  });

  test('la explicación acepta las métricas nuevas y el prompt usa su unidad', () => {
    expect(claveExplicacionProgreso('Dominadas', 'maxReps', '2026-11-25')).toBe(
      `${PREFIJO_EXPLICACION_PROGRESO}dominadas:maxReps:2026-11-25`
    );
    const puntos = [
      { fecha: '2026-11-20', valor: 8 },
      { fecha: '2026-11-25', valor: 10 },
    ];
    const prompt = construirPromptExplicacionProgreso(construirContextoProgreso({ nombre: 'Dominadas', metrica: 'maxReps', puntos }));
    expect(prompt).toMatch(/: 10 repeticiones/);
    expect(prompt).not.toMatch(/noviembre: \d+ kg/);
    const promptTiempo = construirPromptExplicacionProgreso(
      construirContextoProgreso({ nombre: 'Plancha', metrica: 'maxSegundos', puntos })
    );
    expect(promptTiempo).toMatch(/: 10 segundos/);
    // La línea del 1RM estimado (Spec 256) sigue solo en el 1RM.
    expect(prompt).not.toMatch(/1RM estimado: un cálculo/);
    const prompt1RM = construirPromptExplicacionProgreso(construirContextoProgreso({ nombre: 'Press', metrica: 'mejor1RM', puntos }));
    expect(prompt1RM).toMatch(/1RM estimado: un cálculo/);
    expect(prompt1RM).toMatch(/: 10 kg/);
  });

  test('respaldo: una explicación de `maxReps` y otra de `maxSegundos` van y vuelven', async () => {
    const respaldo = require('../src/services/respaldo');
    const claves = [
      `${PREFIJO_EXPLICACION_PROGRESO}dominadas:maxReps:2026-11-25`,
      `${PREFIJO_EXPLICACION_PROGRESO}plancha:maxSegundos:2026-11-25`,
    ];
    const valor = JSON.stringify({ resumen: 'r', consejo: 'c', creadoEn: 5 });
    claves.forEach((c) => expect(respaldo.esClavePermitida(c)).toBe(true));
    await Promise.all(claves.map((c) => AsyncStorage.setItem(c, valor)));
    const { datos } = await respaldo.construirRespaldo();
    await AsyncStorage.clear();
    const validado = respaldo.validarRespaldo({ app: 'mi-fitness-app', version: 1, creado: '2026-11-29 10:00', plataforma: 'android', datos, fotos: [] });
    expect(validado.ok).toBe(true);
    await respaldo.restaurarRespaldo(validado);
    for (const c of claves) expect(await AsyncStorage.getItem(c)).toBe(valor);
  });
});
