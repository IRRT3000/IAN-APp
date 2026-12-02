/** Spec 118: sección «Por hábito» de Configuración (CA-4, CA-5 y CA-6) y datos del hook. */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Linking, Platform } from 'react-native';
import * as N from 'expo-notifications';
import SeccionRecordatoriosHabito, { NOTA_WEB as NOTA } from '../src/components/configuracion/SeccionRecordatoriosHabito';
import { CLAVE_RECORDATORIOS_HABITO, __reiniciarRecordatoriosParaTests } from '../src/services/recordatorios';
import { configHabitosPorDefecto } from '../src/utils/recordatoriosHabito';
import { mostrarAlerta } from '../src/utils/alertUtils';
import { useRecordatorios } from '../src/utils/useRecordatorios';
import * as servicio from '../src/services/recordatorios';
import * as storage from '../src/services/storage';
import { obtenerFechaLocal } from '../src/utils/dateUtilsLocal';

jest.mock('../src/utils/alertUtils', () => ({ mostrarAlerta: jest.fn() }));

const guardada = async () => JSON.parse(await AsyncStorage.getItem(CLAVE_RECORDATORIOS_HABITO));
const botonDe = (titulo, texto) => mostrarAlerta.mock.calls.find((c) => c[0] === titulo)[2].find((b) => b.text === texto);

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  __reiniciarRecordatoriosParaTests();
  N.getPermissionsAsync.mockResolvedValue({ granted: false });
  N.requestPermissionsAsync.mockResolvedValue({ granted: false });
});

const montar = async () => {
  const onCambio = jest.fn();
  await render(<SeccionRecordatoriosHabito onCambio={onCambio} />);
  await screen.findByText('Por hábito');
  return onCambio;
};

describe('nativo', () => {
  it('los 7 hábitos, apagados por defecto', async () => {
    await montar();
    ['Agua', 'Pesarme', 'Comida', 'Estudio', 'Ánimo y sueño', 'Entrenar o caminar', 'Hacer el respaldo'].forEach((t) =>
      expect(screen.getByRole('switch', { name: `${t}: recordatorio`, checked: false })).toBeTruthy()
    );
  });

  it('CA-5: sin permiso → explicación previa, se pide, se deniega: sigue apagado y «Abrir ajustes» abre los ajustes', async () => {
    const abrir = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    await montar();
    await fireEvent.press(screen.getByRole('switch', { name: 'Agua: recordatorio' }));
    expect(mostrarAlerta).toHaveBeenCalledWith('Avisos de tus hábitos', expect.any(String), expect.any(Array));
    expect(N.requestPermissionsAsync).not.toHaveBeenCalled();
    await act(async () => {
      await botonDe('Avisos de tus hábitos', 'Continuar').onPress();
    });
    expect(N.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('switch', { name: 'Agua: recordatorio', checked: false })).toBeTruthy();
    expect(await AsyncStorage.getItem(CLAVE_RECORDATORIOS_HABITO)).toBeNull();
    botonDe('Sin permiso para avisos', 'Abrir ajustes').onPress();
    expect(abrir).toHaveBeenCalled();
    abrir.mockRestore();
  });

  it('con permiso: enciende, despliega hora y días, cambia la hora y añade horas de agua (hasta 3)', async () => {
    N.getPermissionsAsync.mockResolvedValue({ granted: true });
    const onCambio = await montar();
    await fireEvent.press(screen.getByRole('switch', { name: 'Agua: recordatorio' }));
    expect(await screen.findByRole('switch', { name: 'Agua: recordatorio', checked: true })).toBeTruthy();
    expect(onCambio).toHaveBeenCalled();
    expect(screen.getByLabelText('Hora de Agua: 11:00')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: '15 minutos después, 11:00' }));
    expect(await screen.findByLabelText('Hora de Agua: 11:15')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Añadir hora, hasta 3' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Añadir hora, hasta 3' }));
    expect(await screen.findByLabelText('Hora de Agua: 17:15')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Añadir hora, hasta 3' })).toBeNull();
    expect((await guardada()).agua.horas).toEqual([{ h: 11, m: 15 }, { h: 14, m: 15 }, { h: 17, m: 15 }]);
    // Días: casillas dentro de un grupo con nombre.
    expect(screen.getByRole('checkbox', { name: 'Lunes', checked: true })).toBeTruthy();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Lunes' }));
    expect(await screen.findByRole('checkbox', { name: 'Lunes', checked: false })).toBeTruthy();
    expect((await guardada()).agua.dias).toEqual([0, 2, 3, 4, 5, 6]);
  });

  it('dos toques rápidos en «+15 min» y en dos días cuentan todos', async () => {
    N.getPermissionsAsync.mockResolvedValue({ granted: true });
    await montar();
    await fireEvent.press(screen.getByRole('switch', { name: 'Agua: recordatorio' }));
    // Dos toques en el mismo render (sin re-render entre ellos): el clic de accesibilidad llama a `onPress`.
    const toque = { nativeEvent: {}, currentTarget: 1, target: 1 };
    const mas = await screen.findByRole('button', { name: '15 minutos después, 11:00' });
    await act(async () => {
      mas.props.onClick(toque);
      mas.props.onClick(toque);
    });
    expect(await screen.findByLabelText('Hora de Agua: 11:30')).toBeTruthy();
    const lunes = screen.getByRole('checkbox', { name: 'Lunes' });
    const martes = screen.getByRole('checkbox', { name: 'Martes' });
    await act(async () => {
      lunes.props.onClick(toque);
      martes.props.onClick(toque);
    });
    expect(await screen.findByRole('checkbox', { name: 'Martes', checked: false })).toBeTruthy();
    expect((await guardada()).agua).toMatchObject({ horas: [{ h: 11, m: 30 }], dias: [0, 3, 4, 5, 6] });
  });

  it('permiso retirado con el hábito activo: tocar la fila lo apaga sin volver a pedir permiso', async () => {
    await AsyncStorage.setItem(
      CLAVE_RECORDATORIOS_HABITO,
      JSON.stringify({ ...configHabitosPorDefecto(), agua: { activo: true, horas: [{ h: 11, m: 0 }], dias: [1] } })
    );
    await montar();
    expect(screen.getByRole('switch', { name: 'Agua: recordatorio', checked: false })).toBeTruthy();
    await fireEvent.press(screen.getByRole('switch', { name: 'Agua: recordatorio' }));
    await screen.findByText('Por hábito');
    expect((await guardada()).agua.activo).toBe(false);
    expect(mostrarAlerta).not.toHaveBeenCalled();
    expect(N.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('el último día no se puede quitar', async () => {
    N.getPermissionsAsync.mockResolvedValue({ granted: true });
    await montar();
    await fireEvent.press(screen.getByRole('switch', { name: 'Hacer el respaldo: recordatorio' }));
    await fireEvent.press(await screen.findByRole('checkbox', { name: 'Domingo' }));
    expect(screen.getByRole('checkbox', { name: 'Domingo', checked: true })).toBeTruthy();
    expect((await guardada()).respaldo.dias).toEqual([0]);
  });

  it('CA-4: apagar un hábito cancela solo sus avisos', async () => {
    N.getPermissionsAsync.mockResolvedValue({ granted: true });
    await AsyncStorage.setItem(
      CLAVE_RECORDATORIOS_HABITO,
      JSON.stringify({ ...configHabitosPorDefecto(), agua: { activo: true, horas: [{ h: 11, m: 0 }], dias: [1] }, peso: { activo: true, horas: [{ h: 20, m: 0 }], dias: [1] } })
    );
    N.getAllScheduledNotificationsAsync.mockResolvedValue([
      { identifier: 'ixn-habito-agua-2026-11-30-1100' },
      { identifier: 'ixn-habito-peso-2026-11-30-2000' },
    ]);
    await montar();
    await fireEvent.press(screen.getByRole('switch', { name: 'Agua: recordatorio', checked: true }));
    expect(await screen.findByRole('switch', { name: 'Agua: recordatorio', checked: false })).toBeTruthy();
    expect(screen.getByRole('switch', { name: 'Pesarme: recordatorio', checked: true })).toBeTruthy();
    expect(N.cancelScheduledNotificationAsync.mock.calls).toEqual([['ixn-habito-agua-2026-11-30-1100']]);
    N.getAllScheduledNotificationsAsync.mockResolvedValue([]);
  });
});

describe('web (CA-6)', () => {
  it('la nota, filas con aria-disabled que responden con la nota y ninguna llamada a expo-notifications', async () => {
    const original = Platform.OS;
    Platform.OS = 'web';
    try {
      await render(<SeccionRecordatoriosHabito />);
      expect(screen.getByText(NOTA)).toBeTruthy();
      expect(NOTA).toBe('Los recordatorios funcionan en la app del teléfono.');
      const fila = screen.getByLabelText('Agua. Apagado');
      expect(fila.props['aria-disabled']).toBe(true);
      expect(fila.props['aria-checked']).toBe(false);
      expect(fila.props.role).toBe('switch');
      await fireEvent(fila, 'click');
      expect(mostrarAlerta).toHaveBeenCalledTimes(1);
      await fireEvent(fila, 'keyDown', { key: 'Enter', preventDefault: jest.fn() });
      expect(mostrarAlerta).toHaveBeenCalledTimes(2);
      expect(mostrarAlerta).toHaveBeenCalledWith('Recordatorios', NOTA);
      Object.values(N).forEach((f) => {
        if (typeof f === 'function' && f.mock) expect(f).not.toHaveBeenCalled();
      });
    } finally {
      Platform.OS = original;
    }
  });
});

describe('hook: datos de «hecho hoy»', () => {
  function Prueba(props) {
    useRecordatorios(props);
    return null;
  }
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(servicio, 'reprogramarRecordatorios').mockImplementation(() => Promise.resolve(true));
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('pasa cambios físicos, meta de agua (perfil), check-ins y último respaldo', async () => {
    const hoy = obtenerFechaLocal();
    jest.spyOn(storage, 'cargarAgua').mockResolvedValue({ [hoy]: 2000 });
    await AsyncStorage.setItem('@fitness_tracker_ultimo_respaldo_v1', JSON.stringify(hoy));
    await AsyncStorage.setItem('@fitness_tracker_preferencias_v1', JSON.stringify({ metaAguaMl: 2000 }));
    const props = {
      datosCargados: true,
      entrenamientos: [],
      comidas: [],
      sesionesEstudio: [{ fecha: hoy, minutos: 10 }],
      cambiosFisicos: [{ fecha: hoy, pesoKg: 70 }],
      perfil: { pesoKgActual: 50, diasEntrenoSemana: 0 },
      version: 0,
    };
    await render(<Prueba {...props} />);
    await act(async () => jest.advanceTimersByTime(1000));
    const obtener = servicio.reprogramarRecordatorios.mock.calls[0][0];
    const { hechoHoy, ultimoRespaldo } = await obtener({ activo: false, hora: null });
    // Meta propia de 2000 ml: 2000 ml la cumple.
    expect(hechoHoy).toEqual({ agua: true, peso: true, comida: false, estudio: true, animo: false, entreno: false, respaldo: true });
    expect(ultimoRespaldo).toBe(hoy);
  });

  it('sin meta propia y sin perfil completo no se inventa la meta: el agua nunca cuenta hecha', async () => {
    const hoy = obtenerFechaLocal();
    jest.spyOn(storage, 'cargarAgua').mockResolvedValue({ [hoy]: 9000 });
    await render(<Prueba datosCargados entrenamientos={[]} comidas={[]} sesionesEstudio={[]} cambiosFisicos={[]} perfil={{}} version={0} />);
    await act(async () => jest.advanceTimersByTime(1000));
    const obtener = servicio.reprogramarRecordatorios.mock.calls[0][0];
    expect((await obtener({ activo: false, hora: null })).hechoHoy.agua).toBe(false);
  });
});
