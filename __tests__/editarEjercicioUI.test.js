/**
 * Editar un ejercicio guardado y temporizador de descanso en la UI (Spec 031, CA-2, CA-3 y CA-6).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import EntrenamientosView from '../src/components/EntrenamientosView';
import LiveModeModal from '../src/components/LiveModeModal';
import * as storage from '../src/services/storage';
import { anunciar } from '../src/utils/accesibilidad';
import { mostrarAlerta } from '../src/utils/alertUtils';
import { pulsarDiaEnTira } from '../test-utils/tiraSemana';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  actualizarEntrenamiento: jest.fn(),
  guardarEntrenamiento: jest.fn(),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarSesionActivaDraft: jest.fn(() => Promise.resolve(null)),
  cargarCatalogoPersonalizado: jest.fn(() => Promise.resolve([])),
}));
jest.mock('../src/utils/alertUtils', () => ({ mostrarAlerta: jest.fn() }));
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));

const EJERCICIO = { id: 'e1', nombre: 'Press banca', grupoMuscular: 'Pecho', implemento: 'Barra' };

const reg = (id, fecha, series) => ({
  id,
  ejercicio: 'Press banca',
  fecha,
  creadoEn: `${fecha}T10:00:00`,
  grupoMuscular: 'Pecho',
  implemento: 'Barra',
  series: series.length,
  repeticiones: series.reduce((a, [, r]) => a + r, 0),
  pesoMaximo: Math.max(...series.map(([p]) => p)),
  seriesDetalle: series.map(([peso, repeticiones], i) => ({ serie: i + 1, peso, repeticiones })),
});

const ayer = () => {
  const d = new Date();
  return storage.obtenerFechaLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('CA-2: Editar desde EntrenamientosView', () => {
  it('las tarjetas de la tira tienen «Editar» y guardar usa actualizarEntrenamiento', async () => {
    const hoy = storage.obtenerFechaLocal();
    const entrenamientos = [reg('h1', hoy, [[60, 10]]), reg('p1', ayer(), [[50, 8]])];
    const nuevaLista = [reg('h1', hoy, [[65, 10]]), entrenamientos[1]];
    storage.actualizarEntrenamiento.mockResolvedValue(nuevaLista);
    const onActualizados = jest.fn();

    await render(
      <EntrenamientosView
        entrenamientos={entrenamientos}
        diasConActividad={[]}
        onEntrenamientosActualizados={onActualizados}
      />
    );

    // Spec 051: el día pasado también tiene «Editar» (antes era de solo lectura).
    // Spec 141: la tira va de lunes a domingo; si ayer cae en la semana anterior, se cambia de semana.
    await pulsarDiaEnTira(ayer());
    expect(screen.getByText(/^Viendo el /)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Más opciones de Press banca' })); // Spec 152: menú «…»
    expect(screen.getAllByRole('button', { name: 'Editar Press banca' })).toHaveLength(1);
    await pulsarDiaEnTira(hoy);

    await fireEvent.press(screen.getByRole('button', { name: 'Más opciones de Press banca' })); // Spec 152: menú «…»
    await fireEvent.press(screen.getByRole('button', { name: 'Editar Press banca' }));
    expect(await screen.findByText('Editando')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '65');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(storage.actualizarEntrenamiento).toHaveBeenCalledTimes(1);
    expect(storage.actualizarEntrenamiento).toHaveBeenCalledWith('h1', [
      { serie: 1, peso: 65, repeticiones: 10 },
    ]);
    expect(storage.guardarEntrenamiento).not.toHaveBeenCalled();
    expect(storage.guardarSesionActivaDraft).not.toHaveBeenCalled();
    expect(storage.eliminarSesionActivaDraft).not.toHaveBeenCalled();
    expect(onActualizados).toHaveBeenCalledWith(nuevaLista);
    expect(anunciar).toHaveBeenCalledWith('Cambios guardados');
  });

  it('si falla el guardado, no anuncia éxito', async () => {
    const hoy = storage.obtenerFechaLocal();
    storage.actualizarEntrenamiento.mockRejectedValue(new Error('Disco lleno'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await render(<EntrenamientosView entrenamientos={[reg('h1', hoy, [[60, 10]])]} diasConActividad={[]} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Más opciones de Press banca' })); // Spec 152: menú «…»
    await fireEvent.press(screen.getByRole('button', { name: 'Editar Press banca' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Guardar cambios' }));
    expect(anunciar).not.toHaveBeenCalledWith('Cambios guardados');
    expect(mostrarAlerta).toHaveBeenCalledWith('Error', 'Disco lleno');
    expect(screen.getByText('Editando')).toBeTruthy();
    console.error.mockRestore();
  });
});

describe('CA-3: Live Mode en modo edición', () => {
  it('no toca el borrador y carga un registro legado como filas', async () => {
    const legado = {
      id: 'x1',
      ejercicio: 'Press banca',
      fecha: '2026-11-28',
      series: 3,
      repeticiones: 10,
      peso: 50,
    };
    jest.useFakeTimers();
    await render(
      <LiveModeModal
        visible
        ejercicioActivo={EJERCICIO}
        registroEditando={legado}
        onTerminarEjercicio={jest.fn(() => Promise.resolve(true))}
        onDescartarEjercicio={jest.fn()}
      />
    );
    expect(screen.getByText('Editando')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeTruthy();
    for (let n = 1; n <= 3; n += 1) {
      expect(screen.getByLabelText(`Peso en kilogramos, serie ${n}`).props.value).toBe('50');
      expect(screen.getByLabelText(`Repeticiones, serie ${n}`).props.value).toBe('10');
    }
    expect(screen.queryByLabelText('Peso en kilogramos, serie 4')).toBeNull();
    // Sin temporizador ni preferencia de descanso en edición.
    expect(screen.queryByRole('radiogroup', { name: 'Descanso entre series' })).toBeNull();

    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '55');
    await fireEvent.press(screen.getByRole('button', { name: 'Agregar serie' }));
    // Spec 121 (RF-2): la papelera pasa a «Más opciones de la serie N» › «Eliminar serie».
    await fireEvent.press(screen.getByRole('button', { name: 'Más opciones de la serie 4' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Eliminar serie 4' }));
    await act(() => jest.advanceTimersByTime(2000));
    expect(screen.queryByText(/^Descanso \d/, { includeHiddenElements: true })).toBeNull();
    jest.useRealTimers();

    expect(storage.guardarSesionActivaDraft).not.toHaveBeenCalled();
    expect(storage.eliminarSesionActivaDraft).not.toHaveBeenCalled();
  });

  it('dos pulsaciones seguidas de «Guardar cambios» guardan una vez', async () => {
    let resolver;
    const onTerminar = jest.fn(() => new Promise((r) => { resolver = r; }));
    await render(
      <LiveModeModal
        visible
        ejercicioActivo={EJERCICIO}
        registroEditando={reg('h1', '2026-11-28', [[60, 10]])}
        onTerminarEjercicio={onTerminar}
        onDescartarEjercicio={jest.fn()}
      />
    );
    const boton = screen.getByRole('button', { name: 'Guardar cambios' });
    // No se espera la primera pulsación: el guardado sigue pendiente cuando llega la segunda.
    // Dos clics de accesibilidad en el mismo turno: el guardado sigue pendiente cuando llega el segundo.
    const clic = { nativeEvent: {}, currentTarget: 1, target: 1, stopPropagation: () => {} };
    await act(async () => {
      boton.props.onClick(clic);
      boton.props.onClick(clic);
      await Promise.resolve();
      resolver(true);
    });
    expect(onTerminar).toHaveBeenCalledTimes(1);
    expect(onTerminar.mock.calls[0][0].idRegistro).toBe('h1');
  });
});

describe('CA-6: temporizador de descanso', () => {
  const montarNormal = async () => {
    await render(
      <LiveModeModal
        visible
        ejercicioActivo={EJERCICIO}
        onTerminarEjercicio={jest.fn(() => Promise.resolve(true))}
        onDescartarEjercicio={jest.fn()}
      />
    );
    // Espera a que cargue la preferencia (90 s por defecto).
    expect(await screen.findByRole('radio', { name: '90 segundos' })).toBeChecked();
  };

  afterEach(() => {
    jest.useRealTimers();
  });

  it('cuenta, termina, anuncia una vez y se cierra a los 3 s', async () => {
    jest.useFakeTimers();
    await montarNormal();
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '60');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '10');
    await fireEvent.press(screen.getByRole('button', { name: 'Agregar serie' }));
    expect(screen.getByLabelText('Repeticiones, serie 2')).toHaveProp('value', '10');
    expect(screen.queryByLabelText('Descanso en curso')).toBeNull();
    expect(anunciar).not.toHaveBeenCalledWith(expect.stringMatching(/Descanso de/));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Serie 1 hecha' }));

    const cuenta = screen.getByText('Descanso 1:30', { includeHiddenElements: true });
    expect(cuenta.props.accessibilityLiveRegion).toBeUndefined();
    expect(screen.getByLabelText('Descanso en curso')).toBeTruthy();
    expect(anunciar.mock.calls.filter(([m]) => m === 'Serie 1 hecha. Descanso de 90 segundos')).toHaveLength(1);

    await act(() => jest.advanceTimersByTime(30000));
    expect(screen.getByText('Descanso 1:00', { includeHiddenElements: true })).toBeTruthy();

    await act(() => jest.advanceTimersByTime(60000));
    expect(screen.getByText('Descanso terminado', { includeHiddenElements: true })).toBeTruthy();
    expect(anunciar.mock.calls.filter(([m]) => m === 'Descanso terminado')).toHaveLength(1);

    await act(() => jest.advanceTimersByTime(3000));
    expect(screen.queryByText(/^Descanso \d/, { includeHiddenElements: true })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Agregar serie' }));
    expect(screen.queryByLabelText('Descanso en curso')).toBeNull();
  });

  it('«Saltar» quita la franja', async () => {
    jest.useFakeTimers();
    await montarNormal();
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '60');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '10');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Serie 1 hecha' }));
    await act(() => jest.advanceTimersByTime(30000));
    await fireEvent.press(screen.getByRole('button', { name: 'Agregar serie' }));
    expect(screen.getByText('Descanso 1:00', { includeHiddenElements: true })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Saltar descanso' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Agregar serie' }));
    expect(screen.queryByText(/^Descanso \d/, { includeHiddenElements: true })).toBeNull();
  });

  it('con «Sin descanso» no aparece la franja', async () => {
    await montarNormal();
    await fireEvent.press(screen.getByRole('radio', { name: 'Sin descanso' }));
    expect(screen.getByRole('radio', { name: 'Sin descanso' })).toBeChecked();
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '60');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '10');
    await fireEvent.press(screen.getByRole('button', { name: 'Agregar serie' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Serie 1 hecha' }));
    expect(screen.queryByText(/^Descanso \d/, { includeHiddenElements: true })).toBeNull();
    expect(anunciar).not.toHaveBeenCalledWith(expect.stringMatching(/Descanso de/));
  });
});
