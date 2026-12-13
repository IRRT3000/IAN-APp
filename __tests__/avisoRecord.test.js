/**
 * Aviso de «Nuevo récord» al guardar un ejercicio desde Live Mode (Spec 059, CA-1 a CA-3).
 * Se monta Entrenos con un borrador restaurado (abre Live Mode) y se pulsa «Terminar y guardar ejercicio».
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import EntrenamientosView from '../src/components/EntrenamientosView';
import { TEXTO_META_CUMPLIDA, textoNuevoRecord } from '../src/components/entrenamientos/FranjaMetaCumplida';
import { MENSAJE_META_CUMPLIDA } from '../src/utils/useCelebracionMetaSemanal';
import { CLAVE_PREFERENCIAS, reproducirSonido } from '../src/services/sonidos';
import { vibrarEjercicioCompletado, vibrarExito } from '../src/services/haptics';
import { fijarQuitarAnimaciones } from '../src/utils/estadoPantalla';
import { anunciar } from '../src/utils/accesibilidad';
import * as storage from '../src/services/storage';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  guardarEntrenamiento: jest.fn(),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarSesionActivaDraft: jest.fn(() => Promise.resolve(null)),
  cargarCatalogoPersonalizado: jest.fn(() => Promise.resolve([])),
}));
jest.mock('../src/services/haptics', () => ({
  ...jest.requireActual('../src/services/haptics'),
  vibrarExito: jest.fn(() => Promise.resolve()),
  vibrarEjercicioCompletado: jest.fn(() => Promise.resolve()),
}));
jest.mock('../src/services/sonidos', () => ({
  ...jest.requireActual('../src/services/sonidos'),
  reproducirSonido: jest.fn(() => Promise.resolve()),
}));
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));

const EJERCICIO = 'Press banca';
// Spec 151 (CA-1): la franja dice el peso guardado (70 kg en estos casos).
const TEXTO_RECORD = textoNuevoRecord(EJERCICIO, 70);
const hace = (dias) => {
  const d = new Date();
  return storage.obtenerFechaLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() - dias));
};
// 30 días atrás: nunca cae en la semana actual, así la meta semanal no se cumple al montar.
const ANTERIOR = hace(30);
const reg = (id, fecha, peso, ejercicio = EJERCICIO) => ({
  id,
  ejercicio,
  fecha,
  creadoEn: 1,
  grupoMuscular: 'Pecho',
  implemento: 'Barra',
  series: 1,
  repeticiones: 5,
  pesoMaximo: peso,
  seriesDetalle: [{ serie: 1, peso, repeticiones: 5 }],
});
const fijarMeta = (meta) => AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ metaSemanalEntrenos: meta }));
const esperar = () =>
  act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });

// Entrenos con la lista en estado, como en App.js: el guardado devuelve la lista nueva.
function EntrenosConEstado({ inicial }) {
  const [lista, setLista] = useState(inicial);
  const dias = [...new Set(lista.map((r) => r.fecha))];
  return <EntrenamientosView entrenamientos={lista} diasConActividad={dias} onEntrenamientosActualizados={setLista} />;
}

// Abre Live Mode con un borrador de hoy y guarda `peso` × 5.
const guardarDesdeLiveMode = async (inicial, peso, ejercicio = EJERCICIO) => {
  const hoy = storage.obtenerFechaLocal();
  storage.cargarSesionActivaDraft.mockResolvedValueOnce({
    ejercicio,
    fecha: hoy,
    seriesDetalle: [{ serie: 1, peso: String(peso), repeticiones: '5' }],
  });
  storage.guardarEntrenamiento.mockResolvedValueOnce([...inicial, reg('nuevo', hoy, peso, ejercicio)]);
  await render(<EntrenosConEstado inicial={inicial} />);
  await esperar();
  await fireEvent.press(await screen.findByRole('button', { name: 'Terminar y guardar ejercicio' }));
  await waitFor(() => expect(storage.guardarEntrenamiento).toHaveBeenCalledTimes(1));
  await esperar();
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

// Spec 059: el háptico y el sonido del guardado los pone Live Mode; la meta no los repite.
// Spec 154 (CA-3): con récord hay un solo háptico (el de éxito, al asentarse la franja); Live Mode no añade el suyo.
// La cifra cuenta en el hilo de UI (en el simulado no avanza): sin «reducir», la franja se busca por su etiqueta.
const hapticos = () => vibrarExito.mock.calls.length + vibrarEjercicioCompletado.mock.calls.length;
const sonidosExito = () => reproducirSonido.mock.calls.filter(([s]) => s === 'exito').length;

describe('CA-1: récord al guardar', () => {
  it('con 60 kg × 5 antes, guardar 70 kg × 5 muestra la franja, vibra y lo anuncia', async () => {
    await fijarMeta(7);
    await guardarDesdeLiveMode([reg('p1', ANTERIOR, 60)], 70);
    await waitFor(() => expect(screen.getByLabelText(TEXTO_RECORD)).toBeTruthy());
    await waitFor(() => expect(vibrarExito).toHaveBeenCalledTimes(1));
    expect(vibrarEjercicioCompletado).not.toHaveBeenCalled();
    expect(hapticos()).toBe(1);
    expect(sonidosExito()).toBe(1);
    expect(anunciar).toHaveBeenCalledWith(`Nuevo récord en ${EJERCICIO}`);
  });
});

describe('Spec 154 (CA-3): récord en un día que no queda seleccionado', () => {
  it('sin franja montada, comprobarRecord vibra una sola vez', async () => {
    await fijarMeta(7);
    const hoy = storage.obtenerFechaLocal();
    // Fuera de las semanas navegables: Entrenos se queda en hoy y la franja del récord no se monta.
    const fechaVieja = hace(7 * 60);
    const inicial = [reg('p1', hace(7 * 70), 60)];
    const borrador = {
      ejercicio: EJERCICIO,
      fecha: fechaVieja,
      seriesDetalle: [{ serie: 1, peso: '70', repeticiones: '5' }],
    };
    storage.cargarSesionActivaDraft.mockResolvedValueOnce(borrador).mockResolvedValueOnce(borrador);
    storage.guardarEntrenamiento.mockResolvedValueOnce([...inicial, reg('nuevo', fechaVieja, 70)]);
    await render(<EntrenosConEstado inicial={inicial} />);
    await esperar();
    await fireEvent.press(await screen.findByRole('button', { name: /^Seguir con Press/ }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Terminar y guardar ejercicio' }));
    await waitFor(() => expect(storage.guardarEntrenamiento).toHaveBeenCalledTimes(1));
    await esperar();
    expect(fechaVieja).not.toBe(hoy);
    expect(anunciar).toHaveBeenCalledWith(`Nuevo récord en ${EJERCICIO}`);
    expect(screen.queryByLabelText(TEXTO_RECORD)).toBeNull();
    await act(async () => {
      await new Promise((r) => setTimeout(r, 500));
    });
    expect(vibrarExito).toHaveBeenCalledTimes(1);
    expect(vibrarEjercicioCompletado).not.toHaveBeenCalled();
    expect(hapticos()).toBe(1);
  });
});

describe('Spec 151 / Spec 154 (CA-4): récord con «Quitar animaciones»', () => {
  afterEach(() => fijarQuitarAnimaciones(false));

  it('muestra la franja con la cifra final, sin chispas, y mantiene el háptico único', async () => {
    fijarQuitarAnimaciones(true);
    await fijarMeta(7);
    await guardarDesdeLiveMode([reg('p1', ANTERIOR, 60)], 70);
    await waitFor(() => expect(screen.getByText(TEXTO_RECORD)).toBeTruthy());
    expect(screen.queryByTestId('chispas-record')).toBeNull();
    expect(vibrarExito).toHaveBeenCalledTimes(1);
    expect(hapticos()).toBe(1);
    expect(TEXTO_RECORD).toBe(`¡Nuevo récord! ${EJERCICIO} 70 kg`);
  });
});

describe('CA-2: sin récord', () => {
  it('guardar 50 kg × 5 con ese historial no muestra la franja', async () => {
    await fijarMeta(7);
    await guardarDesdeLiveMode([reg('p1', ANTERIOR, 60)], 50);
    expect(screen.queryByLabelText(TEXTO_RECORD)).toBeNull();
    expect(vibrarExito).not.toHaveBeenCalled();
    expect(vibrarEjercicioCompletado).toHaveBeenCalledTimes(1);
    expect(anunciar).not.toHaveBeenCalledWith(`Nuevo récord en ${EJERCICIO}`);
  });

  it('el primer registro de un ejercicio no es récord', async () => {
    await fijarMeta(7);
    await guardarDesdeLiveMode([reg('p1', ANTERIOR, 60, 'Sentadilla')], 70);
    expect(screen.queryByLabelText(TEXTO_RECORD)).toBeNull();
    expect(vibrarExito).not.toHaveBeenCalled();
  });
});

describe('CA-3: récord y meta semanal en el mismo guardado', () => {
  it('se ven las dos franjas, la meta no repite háptico y se anuncian los dos (récord primero)', async () => {
    await fijarMeta(1);
    await guardarDesdeLiveMode([reg('p1', ANTERIOR, 60)], 70);
    await waitFor(() => expect(screen.getByText(TEXTO_META_CUMPLIDA)).toBeTruthy());
    expect(screen.getByLabelText(TEXTO_RECORD)).toBeTruthy();
    await waitFor(() => expect(vibrarExito).toHaveBeenCalledTimes(1));
    expect(hapticos()).toBe(1);
    expect(sonidosExito()).toBe(1);

    const mensajes = anunciar.mock.calls.map(([m]) => m);
    const iRecord = mensajes.indexOf(`Nuevo récord en ${EJERCICIO}`);
    const iMeta = mensajes.indexOf(MENSAJE_META_CUMPLIDA);
    expect(iRecord).toBeGreaterThanOrEqual(0);
    expect(iMeta).toBeGreaterThan(iRecord);
  });
});

describe('Spec 064 (CA-2): cada franja solo en sus días', () => {
  beforeEach(() => {
    // Solo se finge la fecha (miércoles 25). Spec 141: la tira va del lunes 23 al domingo 29; el domingo 22 se
    // alcanza con «Semana anterior» y hoy, con «Semana siguiente».
    jest.useFakeTimers({
      doNotFake: [
        'nextTick', 'setImmediate', 'clearImmediate', 'setTimeout', 'clearTimeout', 'setInterval',
        'clearInterval', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame',
        'requestIdleCallback', 'cancelIdleCallback', 'hrtime', 'performance',
      ],
    });
    jest.setSystemTime(new Date(2026, 10, 25, 12, 0, 0));
  });
  afterEach(() => jest.useRealTimers());

  it('la meta solo en días de esta semana y el récord solo en su día', async () => {
    await fijarMeta(1);
    await guardarDesdeLiveMode([reg('p1', '2026-10-20', 60)], 70);
    await waitFor(() => expect(screen.getByText(TEXTO_META_CUMPLIDA)).toBeTruthy());
    expect(screen.getByLabelText(TEXTO_RECORD)).toBeTruthy();

    const dia = (nombre) => screen.getByRole('radio', { name: new RegExp(`^${nombre}`) });
    await fireEvent.press(dia('lunes 23 de noviembre'));
    expect(screen.getByText(TEXTO_META_CUMPLIDA)).toBeTruthy();
    expect(screen.queryByLabelText(TEXTO_RECORD)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Semana anterior' }));
    expect(dia('domingo 22 de noviembre')).toBeChecked();
    expect(screen.queryByText(TEXTO_META_CUMPLIDA)).toBeNull();
    expect(screen.queryByLabelText(TEXTO_RECORD)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Semana siguiente' }));
    expect(dia('miércoles 25 de noviembre')).toBeChecked();
    expect(screen.getByText(TEXTO_META_CUMPLIDA)).toBeTruthy();
    expect(screen.getByLabelText(TEXTO_RECORD)).toBeTruthy();
    // Spec 154 (CA-3): volver al día monta otra vez la franja, pero el récord ya vibró.
    await act(async () => {
      await new Promise((r) => setTimeout(r, 500));
    });
    expect(vibrarExito).toHaveBeenCalledTimes(1);
  });
});
