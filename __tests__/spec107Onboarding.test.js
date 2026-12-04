/**
 * Spec 107 (RF-1, CA-1, B1, I7): «Editar perfil» y las metas preguntan antes de descartar.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as storage from '../src/services/storage';
import * as preferenciaMetaAgua from '../src/services/preferenciaMetaAgua';
import * as preferenciaMetaSemanal from '../src/services/preferenciaMetaSemanal';
import OnboardingBienvenidaModal from '../src/components/OnboardingBienvenidaModal';

// Spec 312 (CA-8d): la cabecera dice «Paso N de M»; aquí se comprueba N con cualquier total.
const AHORA = new Date(2026, 10, 28, 10, 0, 0);

const PERFIL = {
  nombre: 'Ana',
  sexo: 'Mujer',
  fechaNacimiento: '1996-01-15',
  alturaCm: 168,
  pesoKgBase: 62,
  pesoKgActual: 62,
  fechaInicioEntreno: '2024-01-15',
  objetivo: 'Mantenimiento',
  nivelActividad: 'activa',
  diasEntrenoSemana: 4,
  onboardingCompletado: true,
};

const avanzarTiempo = async () => {
  await act(async () => {
    await jest.runOnlyPendingTimersAsync();
  });
};

const buscarTodos = (nodo, cumple, acc = []) => {
  if (!nodo || typeof nodo !== 'object') return acc;
  if (Array.isArray(nodo)) {
    nodo.forEach((h) => buscarTodos(h, cumple, acc));
    return acc;
  }
  if (cumple(nodo)) acc.push(nodo);
  buscarTodos(nodo.children, cumple, acc);
  return acc;
};

/** Atrás de Android / Escape: el `onRequestClose` del modal. */
const requestClose = async () => {
  const [modal] = buscarTodos(screen.toJSON(), (n) => typeof n.props?.onRequestClose === 'function');
  await act(async () => {
    modal.props.onRequestClose();
  });
};

const ultimaAlerta = () => Alert.alert.mock.calls[Alert.alert.mock.calls.length - 1];
const pulsarEnAlerta = async (texto) => {
  const botones = ultimaAlerta()[2];
  await act(async () => {
    botones.find((b) => b.text === texto).onPress();
  });
};

const montar = async (props) => {
  await render(<OnboardingBienvenidaModal visible perfilInicial={PERFIL} onCerrar={jest.fn()} {...props} />);
  await avanzarTiempo();
};

beforeEach(() => {
  jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest
    .spyOn(storage, 'guardarPerfilCompletoUsuario')
    .mockImplementation(async (perfil) => ({ ...PERFIL, ...perfil, onboardingCompletado: true }));
  jest.spyOn(storage, 'guardarMetaNutricion').mockImplementation(async (m) => m);
  jest.spyOn(storage, 'cargarMetaNutricion').mockResolvedValue({ modo: 'auto' });
  jest.spyOn(preferenciaMetaAgua, 'guardarMetaAgua').mockResolvedValue(2500);
  jest.spyOn(preferenciaMetaAgua, 'cargarMetaAgua').mockResolvedValue(2500);
  jest.spyOn(preferenciaMetaSemanal, 'cargarMetaSemanal').mockResolvedValue(5);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('CA-1: «Editar perfil»', () => {
  test('con el nombre cambiado, la X pregunta; «Seguir editando» sigue y «Descartar» cierra', async () => {
    const onCerrar = jest.fn();
    await montar({ modoEdicion: true, onCerrar });
    await fireEvent.changeText(screen.getByLabelText('Nombre o alias, opcional'), 'Otra');
    await fireEvent.press(screen.getByLabelText('Cerrar'));
    expect(ultimaAlerta()[1]).toBe('¿Descartar los cambios?');
    expect(onCerrar).not.toHaveBeenCalled();
    await pulsarEnAlerta('Seguir editando');
    expect(onCerrar).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText('Cerrar'));
    await pulsarEnAlerta('Descartar');
    expect(onCerrar).toHaveBeenCalledTimes(1);
  });

  test('Escape o Atrás en el primer paso también pregunta', async () => {
    const onCerrar = jest.fn();
    await montar({ modoEdicion: true, onCerrar });
    await fireEvent.changeText(screen.getByLabelText('Nombre o alias, opcional'), 'Otra');
    await requestClose();
    expect(ultimaAlerta()[1]).toBe('¿Descartar los cambios?');
    expect(onCerrar).not.toHaveBeenCalled();
  });

  test('sin cambios cierra sin preguntar', async () => {
    const onCerrar = jest.fn();
    await montar({ modoEdicion: true, onCerrar });
    await fireEvent.press(screen.getByLabelText('Cerrar'));
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(onCerrar).toHaveBeenCalledTimes(1);
  });

  test('B1: sin `diasEntrenoSemana` en el perfil, la meta semanal que llega tarde no cuenta como cambio', async () => {
    const onCerrar = jest.fn();
    const { diasEntrenoSemana, ...sinDias } = PERFIL;
    expect(diasEntrenoSemana).toBe(4);
    await montar({ modoEdicion: true, perfilInicial: sinDias, onCerrar });
    await avanzarTiempo();
    await requestClose();
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(onCerrar).toHaveBeenCalledTimes(1);
  });

  test('en un paso intermedio, Atrás retrocede un paso sin preguntar', async () => {
    const onCerrar = jest.fn();
    await montar({ modoEdicion: true, onCerrar });
    await fireEvent.changeText(screen.getByLabelText('Nombre o alias, opcional'), 'Otra');
    await fireEvent.press(screen.getByText('Continuar'));
    await avanzarTiempo();
    expect(screen.getByText(/^Paso 2 de \d+$/)).toBeTruthy();
    await requestClose();
    await avanzarTiempo();
    expect(screen.getByText(/^Paso 1 de \d+$/)).toBeTruthy();
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  test('I7: guardar y terminar la celebración cierran sin preguntar', async () => {
    const onCompletado = jest.fn();
    const onCerrar = jest.fn();
    await montar({ modoEdicion: true, onCerrar, onCompletado });
    await fireEvent.changeText(screen.getByLabelText('Nombre o alias, opcional'), 'Otra');
    for (let i = 0; i < 6; i += 1) {
      const boton = screen.queryByText('Continuar') || screen.queryByText('Guardar cambios');
      if (!boton) break;
      await fireEvent.press(boton);
      await avanzarTiempo();
    }
    expect(storage.guardarPerfilCompletoUsuario).toHaveBeenCalled();
    // En la celebración, Atrás la termina (onCompletado) sin pasar por la pregunta.
    await requestClose();
    await avanzarTiempo();
    expect(onCompletado).toHaveBeenCalled();
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(onCerrar).not.toHaveBeenCalled();
  });
});

describe('CA-1: modo metas', () => {
  test('B1: con agua guardada, al cargar las promesas la X cierra sin preguntar', async () => {
    const onCerrar = jest.fn();
    await montar({ modo: 'metas', onCerrar });
    await avanzarTiempo();
    expect(preferenciaMetaAgua.cargarMetaAgua).toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText('Cerrar'));
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(onCerrar).toHaveBeenCalledTimes(1);
  });

  test('con la actividad cambiada, la X pregunta', async () => {
    const onCerrar = jest.fn();
    await montar({ modo: 'metas', onCerrar });
    const radios = screen.getAllByRole('radio');
    const otro = radios.find((r) => r.props['aria-checked'] !== true);
    await fireEvent.press(otro);
    await avanzarTiempo();
    // Elegir una opción avanza al siguiente paso: se vuelve al primero y se cierra desde allí.
    if (!screen.queryByLabelText('Cerrar') || screen.queryByLabelText('Atrás')) {
      await fireEvent.press(screen.getByLabelText('Atrás'));
      await avanzarTiempo();
    }
    await fireEvent.press(screen.getByLabelText('Cerrar'));
    expect(ultimaAlerta()[1]).toBe('¿Descartar los cambios?');
    expect(onCerrar).not.toHaveBeenCalled();
  });
});

describe('Revisión: el ritmo por defecto no es un cambio', () => {
  test('metas con ritmo null y Volumen: al llegar al ritmo, la X cierra sin preguntar', async () => {
    const onCerrar = jest.fn();
    await montar({ modo: 'metas', perfilInicial: { ...PERFIL, objetivo: 'Volumen', ritmoKgSemana: null }, onCerrar });
    await avanzarTiempo();
    for (let i = 0; i < 4 && !screen.queryByText(/A qué ritmo/); i += 1) {
      await fireEvent.press(screen.getByText('Continuar'));
      await avanzarTiempo();
    }
    expect(screen.getByText(/A qué ritmo/)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Cerrar'));
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(onCerrar).toHaveBeenCalledTimes(1);
  });
});

describe('I7: el alta nueva no cambia', () => {
  test('«Saltar por ahora» no pregunta aunque haya algo escrito', async () => {
    const onSaltar = jest.fn();
    await render(
      <OnboardingBienvenidaModal visible perfilInicial={null} onCerrar={jest.fn()} onSaltar={onSaltar} />
    );
    await avanzarTiempo();
    await fireEvent.press(screen.getByText('Empezar'));
    await avanzarTiempo();
    await fireEvent.changeText(screen.getByLabelText('Nombre o alias, opcional'), 'Nuevo');
    await fireEvent.press(screen.getByLabelText('Terminar el alta más tarde'));
    expect(onSaltar).toHaveBeenCalledTimes(1);
    expect(onSaltar).toHaveBeenCalledWith('Nuevo'); // Spec 244: el nombre llega al perfil
    expect(Alert.alert).not.toHaveBeenCalled();
  });
});
