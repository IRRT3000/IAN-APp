import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import EntrenamientosView from '../src/components/EntrenamientosView';
import { empezarPlanCero } from '../src/services/planCero';
import { STORAGE_KEY_RUTINAS } from '../src/services/rutinas';
import { cargarEntrenamientos, cargarSesionActivaDraft, STORAGE_KEY, STORAGE_KEY_SESION_ACTIVA_DRAFT } from '../src/services/storage';
import { mostrarAlerta } from '../src/utils/alertUtils';
import { fechaDeBorrador } from '../src/utils/borradorSesion';
import { usarMiercoles } from '../test-utils/relojFijo';
import { pulsarDiaEnTira } from '../test-utils/tiraSemana';

let mockElegirEjercicio;
jest.mock('../src/components/CatalogoEjerciciosModal', () => {
  const { TouchableOpacity, Text } = require('react-native');
  return function CatalogoFalso({ visible, onSeleccionarEjercicio }) {
    if (!visible) return null;
    mockElegirEjercicio = () =>
      onSeleccionarEjercicio({ id: 'remo', nombre: 'Remo', grupoMuscular: 'Espalda', implemento: 'Barra' });
    return <TouchableOpacity accessibilityRole="button" onPress={mockElegirEjercicio}><Text>Elegir Remo</Text></TouchableOpacity>;
  };
});
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/utils/alertUtils', () => ({ mostrarAlerta: jest.fn() }));

const HOY = '2026-12-02';
const AYER = '2026-12-01';
const ANTES = new Date(2026, 11, 1, 23, 55).getTime();
const CLAVE = STORAGE_KEY_SESION_ACTIVA_DRAFT;
const SEGUIR = 'Seguir con Flexiones de pecho';
const TITULO = 'Tienes un ejercicio a medias';
const BORRADOR = {
  ejercicio: 'Flexiones de pecho (Push-ups)',
  grupoMuscular: 'Pecho',
  implemento: 'Corporal',
  fecha: AYER,
  iniciadoEn: ANTES,
  seriesDetalle: [{ serie: 1, peso: '', repeticiones: '12', hecha: true }],
};
const paso = (ejercicio, implemento = 'Barra') =>
  ({ ejercicio, implemento, grupoMuscular: 'Pecho', series: 1, repeticiones: 8 });
const RUTINA = {
  id: 'r1', nombre: 'Fuerza', creadoEn: 1, actualizadoEn: 1,
  ejercicios: [paso('Remo'), paso('Flexiones de pecho', 'Corporal'), paso('Curl')],
};
const REGISTRO = {
  id: 'e1', ejercicio: 'Remo', implemento: 'Barra', grupoMuscular: 'Espalda', fecha: AYER,
  series: 1, repeticiones: 8, pesoMaximo: 40, seriesDetalle: [{ serie: 1, peso: 40, repeticiones: 8 }],
};

function Entrenos({ inicial = [], onLiveModeChange }) {
  const [lista, setLista] = useState(inicial);
  return <EntrenamientosView entrenamientos={lista} onEntrenamientosActualizados={setLista} onLiveModeChange={onLiveModeChange} />;
}

const pulsar = (name) => fireEvent.press(screen.getByRole('button', { name }));
const dialogos = () => mostrarAlerta.mock.calls.filter(([titulo]) => titulo === TITULO);
const responder = (texto, llamada = mostrarAlerta.mock.calls.at(-1)) =>
  act(async () => { await llamada[2].find((b) => b.text === texto).onPress(); });
const sembrar = async (borrador = BORRADOR) => {
  const crudo = JSON.stringify(borrador, null, 2);
  await AsyncStorage.setItem(CLAVE, crudo);
  return crudo;
};
const verPendiente = () => screen.findByRole('button', { name: SEGUIR });
const marcarComoOtro = async () => {
  await pulsar('Empezar ejercicio');
  await pulsar('Elegir Remo');
};

function diferir() {
  let resolver;
  let rechazar;
  const promesa = new Promise((resolve, reject) => { resolver = resolve; rechazar = reject; });
  return { promesa, resolver, rechazar };
}

function diferirOperacionBorrador(metodo) {
  const mock = AsyncStorage[metodo];
  const original = mock.getMockImplementation();
  const operacion = diferir();
  const llamada = diferir();
  mock.mockImplementation((clave, ...args) => {
    if (clave !== CLAVE) return original(clave, ...args);
    mock.mockImplementation(original);
    llamada.resolver(() => original(clave, ...args));
    return operacion.promesa;
  });
  return { ...operacion, llamada: llamada.promesa };
}

usarMiercoles();
beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});
afterEach(() => jest.restoreAllMocks());

describe('CA-10: fecha local del borrador', () => {
  test.each([
    ['fecha válida', { fecha: HOY, iniciadoEn: ANTES }, HOY],
    ['sin fecha', { iniciadoEn: ANTES }, AYER],
    ['día inexistente', { fecha: '2026-02-30', iniciadoEn: ANTES }, AYER],
    ['texto', { fecha: 'ayer', iniciadoEn: ANTES }, AYER],
    ['fecha futura', { fecha: '2026-12-03', iniciadoEn: ANTES }, AYER],
    ['sin datos', {}, null],
    ['marca de tiempo futura', { iniciadoEn: new Date(2026, 11, 3).getTime() }, null],
    ['marca de tiempo fuera del rango de Date', { iniciadoEn: 9e15 }, null],
    ['marca de tiempo como texto', { iniciadoEn: String(ANTES) }, null],
    ['marca de tiempo no finita', { iniciadoEn: Infinity }, null],
    ['marca de tiempo cero', { iniciadoEn: 0 }, null],
  ])('%s', (_, borrador, esperada) => {
    expect(fechaDeBorrador(borrador, HOY)).toBe(esperada);
  });
});

test.each([AYER, '2026-11-23'])('CA-8: conserva hoy y el mismo JSON con un borrador del %s', async (fecha) => {
  const crudo = await sembrar({ ...BORRADOR, fecha });
  const onLiveModeChange = jest.fn();
  await render(<Entrenos onLiveModeChange={onLiveModeChange} />);
  expect(await verPendiente()).toBeTruthy();
  expect(screen.getByText(/^A medias del /)).toBeTruthy();
  expect(screen.getByRole('radio', { name: 'miércoles 2 de diciembre, hoy' })).toBeChecked();
  expect(onLiveModeChange).not.toHaveBeenCalled();
  expect(await AsyncStorage.getItem(CLAVE)).toBe(crudo);
  await pulsarDiaEnTira(AYER);
  expect(screen.getByRole('button', { name: SEGUIR })).toBeTruthy();
  expect(await AsyncStorage.getItem(CLAVE)).toBe(crudo);
});

test.each([HOY, AYER])('CA-7 y CA-9: reabre la rutina del %s con las series y su índice', async (fecha) => {
  const iniciadaEn = Date.now() - 10 * 60 * 1000;
  await sembrar({
    ...BORRADOR, fecha, actualizadoEn: Date.now(), rutina: { ...RUTINA, indice: 1, iniciadaEn },
  });
  await render(<Entrenos />);
  const pausa = 40 * 60 * 1000;
  if (fecha === AYER) {
    await verPendiente();
    jest.setSystemTime(Date.now() + pausa);
    await pulsar(SEGUIR);
    expect(screen.getByText('Registrando el martes 1 de diciembre')).toBeTruthy();
  }
  expect(await screen.findByText(/Ejercicio 2 de 3/)).toBeTruthy();
  expect(screen.getByLabelText('Repeticiones, serie 1')).toHaveProp('value', '12');
  expect(screen.getByRole('checkbox', { name: 'Serie 1 hecha' })).toBeChecked();
  expect(screen.queryByLabelText('Descanso en curso')).toBeNull();
  await pulsar('Guardar y seguir: pasar a Curl');
  expect(await screen.findByText(/Ejercicio 3 de 3/)).toBeTruthy();
  expect(await cargarEntrenamientos()).toEqual([expect.objectContaining({ fecha, repeticiones: 12 })]);
  expect(JSON.parse(await AsyncStorage.getItem(CLAVE))).toMatchObject({
    fecha, ejercicio: 'Curl', rutina: { indice: 2, iniciadaEn: iniciadaEn + (fecha === AYER ? pausa : 0) },
  });
});

test.each(['guardar', 'descartar', 'salir de la rutina'])('CA-9 y CA-15: %s quita el borrador y la acción', async (accion) => {
  const enRutina = accion === 'salir de la rutina';
  await sembrar(enRutina ? { ...BORRADOR, rutina: { ...RUTINA, indice: 1 } } : BORRADOR);
  await render(<Entrenos />);
  await verPendiente();
  await pulsar(SEGUIR);
  if (accion === 'guardar') {
    await pulsar('Terminar y guardar ejercicio');
    expect(await cargarEntrenamientos()).toEqual([expect.objectContaining({ fecha: AYER })]);
    expect(screen.getByRole('button', { name: 'Volver a hoy' })).toBeTruthy();
  } else {
    await pulsar(enRutina ? 'Salir de la rutina' : 'Descartar sesión activa');
    await responder(enRutina ? 'Salir' : 'Descartar');
  }
  expect(await AsyncStorage.getItem(CLAVE)).toBeNull();
  expect(screen.queryByRole('button', { name: SEGUIR })).toBeNull();
});

test.each([
  { titulo: 'Descartar sesión activa', confirmar: 'Descartar', rutina: null, nuevasReps: '13' },
  { titulo: 'Salir de la rutina', confirmar: 'Salir', rutina: { ...RUTINA, indice: 1 }, nuevasReps: '13' },
  { titulo: 'Descartar sesión activa', confirmar: 'Descartar', rutina: null, nuevasReps: null },
])('CA-15: $titulo conserva el modo en vivo y el descanso si falla el borrado (edición: $nuevasReps)', async ({ titulo, confirmar, rutina, nuevasReps }) => {
  await sembrar({ ...BORRADOR, fecha: HOY, rutina, seriesDetalle: [{ ...BORRADOR.seriesDetalle[0], hecha: false }] });
  await render(<Entrenos />);
  await fireEvent.press(await screen.findByRole('checkbox', { name: 'Serie 1 hecha' }));
  expect(screen.getByLabelText('Descanso en curso')).toBeTruthy();
  const crudo = await AsyncStorage.getItem(CLAVE);
  AsyncStorage.setItem.mockClear();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  AsyncStorage.removeItem.mockRejectedValueOnce(new Error('Sin acceso'));

  jest.useFakeTimers({ now: Date.now() });
  if (nuevasReps) {
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), nuevasReps);
    expect(await AsyncStorage.getItem(CLAVE)).toBe(crudo);
  }
  await pulsar(titulo);
  await responder(confirmar);
  expect(mostrarAlerta).toHaveBeenLastCalledWith('No se pudo borrar', expect.any(String));
  expect(screen.getByLabelText('Repeticiones, serie 1')).toHaveProp('value', nuevasReps ?? '12');
  expect(screen.getByRole('checkbox', { name: 'Serie 1 hecha' })).toBeChecked();
  expect(screen.getByLabelText('Descanso en curso')).toBeTruthy();
  const guardado = await AsyncStorage.getItem(CLAVE);
  if (nuevasReps) {
    expect(JSON.parse(guardado).seriesDetalle[0]).toMatchObject({ repeticiones: nuevasReps, hecha: true });
  } else {
    expect(guardado).toBe(crudo);
    expect(AsyncStorage.setItem).not.toHaveBeenCalledWith(CLAVE, expect.any(String));
  }

  await pulsar(titulo);
  await responder(confirmar);
  expect(screen.queryByLabelText('Repeticiones, serie 1')).toBeNull();
  expect(await AsyncStorage.getItem(CLAVE)).toBeNull();
});

test.each(['catálogo', 'rutina', 'último entreno', 'plan'])('CA-12: %s protege el borrador', async (origen) => {
  const crudo = await sembrar();
  await AsyncStorage.setItem(STORAGE_KEY_RUTINAS, JSON.stringify([RUTINA]));
  if (origen === 'plan') await empezarPlanCero('cero-casa', HOY);
  const onLiveModeChange = jest.fn();
  await render(<Entrenos inicial={[REGISTRO]} onLiveModeChange={onLiveModeChange} />);
  await verPendiente();
  if (origen === 'catálogo') await marcarComoOtro();
  if (origen === 'rutina') {
    await pulsar('Rutinas: abrir la lista');
    await pulsar('Empezar rutina Fuerza');
  }
  if (origen === 'último entreno') await pulsar('Repetir ese entreno');
  if (origen === 'plan') await pulsar('Empezar sesión: Casa · Sesión A · Semana 1');
  expect(dialogos()).toHaveLength(1);
  expect(dialogos()[0][1]).toBe('Flexiones de pecho quedó a medias el martes 1 de diciembre. Si empiezas otro, se borra lo que anotaste ahí.');
  await responder('Cancelar');
  expect(onLiveModeChange).not.toHaveBeenCalled();
  expect(await AsyncStorage.getItem(CLAVE)).toBe(crudo);
});

test('CA-12: «Seguir con» desde Rutinas cierra Rutinas y abre el borrador', async () => {
  await sembrar();
  await AsyncStorage.setItem(STORAGE_KEY_RUTINAS, JSON.stringify([RUTINA]));
  await render(<Entrenos />);
  await verPendiente();
  await pulsar('Rutinas: abrir la lista');
  await pulsar('Empezar rutina Fuerza');
  await responder(SEGUIR);
  expect(screen.queryByRole('button', { name: 'Empezar rutina Fuerza' })).toBeNull();
  expect(screen.getByRole('checkbox', { name: 'Serie 1 hecha' })).toBeChecked();
});

test('CA-12: un fallo de borrado conserva el JSON y permite reintentar', async () => {
  const crudo = await sembrar({ ...BORRADOR, fecha: undefined, iniciadoEn: undefined });
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(AsyncStorage, 'removeItem').mockRejectedValueOnce(new Error('Sin acceso'));
  const onLiveModeChange = jest.fn();
  await render(<Entrenos onLiveModeChange={onLiveModeChange} />);
  await verPendiente();
  await marcarComoOtro();
  expect(dialogos()[0][1]).toBe('Flexiones de pecho quedó a medias. Si empiezas otro, se borra lo que anotaste ahí.');
  expect(dialogos()[0][2].find((b) => b.text === 'Borrar y empezar otro').style).toBe('destructive');
  await responder('Borrar y empezar otro');
  expect(error).toHaveBeenCalledWith('Error al eliminar borrador de sesión activa:', expect.any(Error));
  expect(mostrarAlerta).toHaveBeenLastCalledWith('No se pudo borrar', 'Tu ejercicio a medias sigue disponible.');
  expect(onLiveModeChange).not.toHaveBeenCalled();
  expect(await AsyncStorage.getItem(CLAVE)).toBe(crudo);
  expect(await verPendiente()).toBeTruthy();
  await marcarComoOtro();
  await responder('Borrar y empezar otro');
  expect(onLiveModeChange).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText('Repeticiones, serie 1')).toHaveProp('value', '');
  expect(await AsyncStorage.getItem(CLAVE)).toBeNull();
});

test('CA-13: editar fuerza y registrar o editar cardio conservan el borrador intacto', async () => {
  const crudo = await sembrar();
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([REGISTRO]));
  await render(<Entrenos inicial={[REGISTRO]} />);
  await verPendiente();
  await pulsarDiaEnTira(AYER);
  await pulsar('Más opciones de Remo');
  await pulsar('Editar Remo');
  await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '9');
  await pulsar('Guardar cambios');
  expect(await AsyncStorage.getItem(CLAVE)).toBe(crudo);
  await pulsar('Volver a hoy');
  await pulsar('Cardio: registrar');
  await fireEvent.changeText(screen.getByLabelText('Minutos, obligatorio'), '15');
  await pulsar('Guardar');
  await pulsar('Más opciones de Caminar');
  await pulsar('Editar Caminar');
  await fireEvent.changeText(screen.getByLabelText('Minutos, obligatorio'), '20');
  await pulsar('Guardar');
  expect(await cargarEntrenamientos()).toEqual(expect.arrayContaining([
    expect.objectContaining({ tipo: 'cardio', minutos: 20 }),
    expect.objectContaining({ id: 'e1', repeticiones: 9 }),
  ]));
  expect(await AsyncStorage.getItem(CLAVE)).toBe(crudo);
  expect(await verPendiente()).toBeTruthy();
  expect(dialogos()).toHaveLength(0);
});

test('CA-17: mientras la lectura está pendiente se bloquean ambos inicios, incluso con un manejador del render anterior', async () => {
  const crudo = await sembrar();
  const lectura = diferirOperacionBorrador('getItem');
  const onLiveModeChange = jest.fn();
  await render(<Entrenos inicial={[REGISTRO]} onLiveModeChange={onLiveModeChange} />);
  const leer = await lectura.llamada;
  await pulsar('Repetir ese entreno');
  await marcarComoOtro();
  const elegirAntesDeLeer = mockElegirEjercicio;
  expect(dialogos()).toHaveLength(0);
  expect(onLiveModeChange).not.toHaveBeenCalled();
  expect(await leer()).toBe(crudo);
  await act(async () => {
    lectura.resolver(crudo);
    await new Promise((r) => setImmediate(r));
    elegirAntesDeLeer();
    elegirAntesDeLeer();
  });
  expect(dialogos()).toHaveLength(1);
  expect(onLiveModeChange).not.toHaveBeenCalled();
  expect(await AsyncStorage.getItem(CLAVE)).toBe(crudo);
});

test('CA-17: el candado dura durante el borrado y la escritura del borrador nuevo', async () => {
  await sembrar();
  const borrado = diferirOperacionBorrador('removeItem');
  const escritura = diferirOperacionBorrador('setItem');
  const onLiveModeChange = jest.fn();
  await render(<Entrenos inicial={[REGISTRO]} onLiveModeChange={onLiveModeChange} />);
  await verPendiente();
  await pulsar('Empezar ejercicio');
  const elegirOtro = mockElegirEjercicio;
  await pulsar('Repetir ese entreno');
  const borrarYSeguir = dialogos()[0][2].find((b) => b.text === 'Borrar y empezar otro').onPress;
  let reemplazo;
  await act(async () => { reemplazo = borrarYSeguir(); });
  const borrar = await borrado.llamada;
  await act(async () => { elegirOtro(); });
  expect(onLiveModeChange).not.toHaveBeenCalled();
  await act(async () => { borrado.resolver(borrar()); });
  const escribir = await escritura.llamada;
  await act(async () => { elegirOtro(); });
  expect(onLiveModeChange).not.toHaveBeenCalled();
  await act(async () => { escritura.resolver(escribir()); await reemplazo; });
  expect(onLiveModeChange).toHaveBeenCalledTimes(1);
  expect(dialogos()).toHaveLength(1);
  expect(JSON.parse(await AsyncStorage.getItem(CLAVE))).toMatchObject({ fecha: HOY, ejercicio: 'Remo', rutina: { indice: 0 } });
  expect(screen.queryByRole('button', { name: SEGUIR })).toBeNull();
});

test.each(['Empezar ejercicio', 'Buscar en catálogo de ejercicios', 'Rutinas: abrir la lista'])(
  'CA-17: «%s» durante el borrado conserva la apertura confirmada',
  async (boton) => {
    await sembrar();
    const borrado = diferirOperacionBorrador('removeItem');
    const onLiveModeChange = jest.fn();
    await render(<Entrenos onLiveModeChange={onLiveModeChange} />);
    await verPendiente();
    await marcarComoOtro();
    const confirmar = dialogos()[0][2].find((opcion) => opcion.text === 'Borrar y empezar otro').onPress;
    let reemplazo;
    await act(async () => { reemplazo = confirmar(); });
    const borrar = await borrado.llamada;
    await pulsar(boton);
    expect(onLiveModeChange).not.toHaveBeenCalled();

    await act(async () => { borrado.resolver(borrar()); await reemplazo; });
    expect(onLiveModeChange.mock.calls).toEqual([[true]]);
    expect(screen.getByLabelText('Repeticiones, serie 1')).toHaveProp('value', '');
    expect(dialogos()).toHaveLength(1);
    expect(await AsyncStorage.getItem(CLAVE)).toBeNull();
  }
);

test('CA-18: la relectura conserva el borrador y la edición que se abrió mientras esperaba', async () => {
  const crudo = await sembrar();
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([REGISTRO]));
  const onLiveModeChange = jest.fn();
  await render(<Entrenos inicial={[REGISTRO]} onLiveModeChange={onLiveModeChange} />);
  await verPendiente();
  const lectura = diferirOperacionBorrador('getItem');
  await pulsar(SEGUIR);
  const leer = await lectura.llamada;
  await pulsarDiaEnTira(AYER);
  await pulsar('Más opciones de Remo');
  await pulsar('Editar Remo');
  await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '9');
  await act(async () => { lectura.resolver(leer()); });
  expect(onLiveModeChange.mock.calls).toEqual([[true]]);
  expect(screen.getByLabelText('Repeticiones, serie 1')).toHaveProp('value', '9');
  await pulsar('Guardar cambios');
  expect(await cargarEntrenamientos()).toEqual([expect.objectContaining({ id: 'e1', repeticiones: 9 })]);
  expect(await AsyncStorage.getItem(CLAVE)).toBe(crudo);
  expect(await verPendiente()).toBeTruthy();
});

test('CA-18: cardio conserva la acción y bloquea un toque al CTA mientras el formulario está abierto', async () => {
  const crudo = await sembrar();
  const onLiveModeChange = jest.fn();
  await render(<Entrenos onLiveModeChange={onLiveModeChange} />);
  const { onClick: seguir } = (await verPendiente()).props;
  const lectura = diferirOperacionBorrador('getItem');
  await pulsar(SEGUIR);
  const leer = await lectura.llamada;
  await pulsar('Cardio: registrar');
  await fireEvent.changeText(screen.getByLabelText('Minutos, obligatorio'), '15');
  await act(async () => { lectura.resolver(leer()); });
  const lecturas = AsyncStorage.getItem.mock.calls.filter(([clave]) => clave === CLAVE).length;
  await act(async () => { seguir(); });
  expect(AsyncStorage.getItem.mock.calls.filter(([clave]) => clave === CLAVE)).toHaveLength(lecturas);
  expect(onLiveModeChange).not.toHaveBeenCalled();
  expect(screen.getByLabelText('Minutos, obligatorio')).toHaveProp('value', '15');
  await pulsar('Guardar');
  expect(await AsyncStorage.getItem(CLAVE)).toBe(crudo);
  expect(await verPendiente()).toBeTruthy();
});

test('CA-18: una relectura que termina tras salir no abre Live Mode en la vista anterior', async () => {
  await sembrar();
  const anterior = jest.fn();
  const { unmount } = await render(<Entrenos onLiveModeChange={anterior} />);
  await verPendiente();
  const lectura = diferirOperacionBorrador('getItem');
  await pulsar(SEGUIR);
  const leer = await lectura.llamada;
  await unmount();
  const actual = jest.fn();
  await render(<Entrenos onLiveModeChange={actual} />);
  await act(async () => { lectura.resolver(leer()); });
  expect(anterior).not.toHaveBeenCalled();
  expect(actual).not.toHaveBeenCalled();
  await pulsar(SEGUIR);
  expect(actual.mock.calls).toEqual([[true]]);
});

test.each(['cardio', 'desmontaje'])('CA-18: %s interrumpe el inicio que esperaba borrar el borrador anterior', async (interrupcion) => {
  await sembrar();
  const anterior = jest.fn();
  const { unmount } = await render(<Entrenos onLiveModeChange={anterior} />);
  await verPendiente();
  await marcarComoOtro();
  const borrado = diferirOperacionBorrador('removeItem');
  const confirmar = dialogos()[0][2].find((boton) => boton.style === 'destructive').onPress;
  let reemplazo;
  await act(async () => { reemplazo = confirmar(); });
  const borrar = await borrado.llamada;
  const actual = jest.fn();
  if (interrupcion === 'cardio') {
    await pulsar('Cardio: registrar');
  } else {
    await unmount();
    await render(<Entrenos onLiveModeChange={actual} />);
  }
  await act(async () => { borrado.resolver(borrar()); await reemplazo; });
  expect(anterior).not.toHaveBeenCalled();
  expect(actual).not.toHaveBeenCalled();
  expect(await AsyncStorage.getItem(CLAVE)).toBeNull();
  expect(screen.queryByRole('button', { name: SEGUIR })).toBeNull();
  if (interrupcion === 'cardio') expect(screen.getByLabelText('Minutos, obligatorio')).toBeTruthy();
});

test.each(['cardio', 'desmontaje'])('CA-18: %s interrumpe la apertura mientras se escribe una rutina nueva', async (interrupcion) => {
  await sembrar();
  const anterior = jest.fn();
  const { unmount } = await render(<Entrenos inicial={[REGISTRO]} onLiveModeChange={anterior} />);
  await verPendiente();
  await pulsar('Repetir ese entreno');
  const escritura = diferirOperacionBorrador('setItem');
  const confirmar = dialogos()[0][2].find((boton) => boton.style === 'destructive').onPress;
  const hora = Date.now() + 60_000;
  jest.setSystemTime(hora);
  let reemplazo;
  await act(async () => { reemplazo = confirmar(); });
  const escribir = await escritura.llamada;
  const actual = jest.fn();
  if (interrupcion === 'cardio') {
    await pulsar('Cardio: registrar');
    await fireEvent.changeText(screen.getByLabelText('Minutos, obligatorio'), '15');
  } else {
    await unmount();
    await render(<Entrenos onLiveModeChange={actual} />);
  }
  expect(actual).not.toHaveBeenCalled();
  await act(async () => { escritura.resolver(escribir()); await reemplazo; });
  expect(anterior).not.toHaveBeenCalled();
  expect(JSON.parse(await AsyncStorage.getItem(CLAVE))).toMatchObject({
    iniciadoEn: hora, rutina: { iniciadaEn: hora, empezadaEn: hora },
  });
  if (interrupcion === 'cardio') {
    expect(screen.getByLabelText('Minutos, obligatorio')).toHaveProp('value', '15');
    await pulsar('Guardar');
    await pulsar('Seguir con Remo');
    expect(anterior.mock.calls).toEqual([[true]]);
  } else {
    expect(actual.mock.calls).toEqual([[true]]);
  }
});

test('CA-19: un getItem fallido protege ambos inicios y volver a Entrenos reintenta la lectura', async () => {
  const crudo = await sembrar();
  const lectura = diferirOperacionBorrador('getItem');
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const onLiveModeChange = jest.fn();
  const { unmount } = await render(<Entrenos inicial={[REGISTRO]} onLiveModeChange={onLiveModeChange} />);
  await lectura.llamada;
  await act(async () => { lectura.rechazar(new Error('Sin acceso')); });
  expect(mostrarAlerta).toHaveBeenCalledWith('No se pudo leer el borrador', expect.any(String));
  await pulsar('Repetir ese entreno');
  await marcarComoOtro();
  expect(onLiveModeChange).not.toHaveBeenCalled();
  expect(dialogos()).toHaveLength(0);
  expect(await AsyncStorage.getItem(CLAVE)).toBe(crudo);
  await unmount();
  await render(<Entrenos onLiveModeChange={onLiveModeChange} />);
  await verPendiente();
  await pulsar(SEGUIR);
  expect(onLiveModeChange.mock.calls).toEqual([[true]]);
});

test('CA-19: sin optar por el error, el lector sigue resolviendo null cuando falla getItem', async () => {
  const lectura = diferirOperacionBorrador('getItem');
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const resultado = cargarSesionActivaDraft();
  await lectura.llamada;
  lectura.rechazar(new Error('Sin acceso'));
  await expect(resultado).resolves.toBeNull();
});
