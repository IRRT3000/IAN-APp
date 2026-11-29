/**
 * Spec 108 (RF-1, CA-1): cada error que acompaña a `anunciarError` se pinta con `AvisoError` (bloque
 * general) o `TextoErrorCampo` (por campo), que en la web llevan `role="alert"`.
 * Aquí los dos se simulan con un texto con rol `alert`, para ver en nativo que cada sitio los usa; el
 * comportamiento real de los dos (rol solo en la web) se prueba en spec108.test.js.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import OnboardingBienvenidaModal from '../src/components/OnboardingBienvenidaModal';
import SesionEstudioModal from '../src/components/SesionEstudioModal';
import ModalCardio from '../src/components/entrenamientos/ModalCardio';
import { anunciarError } from '../src/utils/accesibilidad';
import { MENSAJES_CARDIO } from '../src/utils/cardio';
import { obtenerFechaLocal } from '../src/services/storage';
import { avanzarTiempo, pulsarTexto } from '../test-utils/altaOnboarding';

jest.mock('../src/components/base/AvisoError', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return function AvisoErrorSimulado({ mensaje }) {
    return mensaje ? React.createElement(Text, { accessibilityRole: 'alert', testID: 'aviso-error' }, mensaje) : null;
  };
});
jest.mock('../src/components/base/TextoErrorCampo', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return function TextoErrorCampoSimulado({ children }) {
    return children ? React.createElement(Text, { accessibilityRole: 'alert', testID: 'texto-error-campo' }, children) : null;
  };
});
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarNotasEjercicio: jest.fn(() => Promise.resolve({})),
}));
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));
jest.mock('../src/services/sonidos', () => ({
  ...jest.requireActual('../src/services/sonidos'),
  reproducirSonido: jest.fn(),
}));

const HOY = obtenerFechaLocal();

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('CA-1: los cuatro sitios principales pintan su error con rol de alerta', () => {
  test('serie de la sesión en vivo (LiveModeModal)', async () => {
    const onTerminar = jest.fn(() => Promise.resolve(true));
    await render(
      <LiveModeModal
        visible
        ejercicioActivo={{ id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' }}
        onTerminarEjercicio={onTerminar}
        onDescartarEjercicio={jest.fn()}
      />
    );
    await fireEvent.changeText(await screen.findByLabelText('Peso en kilogramos, serie 1'), '85');
    await fireEvent.press(screen.getByRole('button', { name: 'Terminar y guardar ejercicio' }));
    expect(onTerminar).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Serie 1: faltan las repeticiones.');
    expect(anunciarError).toHaveBeenCalledWith('Serie 1: faltan las repeticiones.');
  });

  test('alta (OnboardingBienvenidaModal)', async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask'] });
    try {
      await render(<OnboardingBienvenidaModal visible onCerrar={jest.fn()} />);
      await avanzarTiempo();
      await pulsarTexto('Empezar');
      await pulsarTexto('Continuar'); // nombre (opcional)
      await pulsarTexto('Continuar'); // sexo sin elegir
      const alerta = screen.getByRole('alert');
      const [mensaje] = anunciarError.mock.calls.at(-1);
      expect(mensaje).toBeTruthy();
      expect(alerta).toHaveTextContent(mensaje);
    } finally {
      jest.useRealTimers();
    }
  });

  test('«Nueva sesión» de Estudio (SesionEstudioModal)', async () => {
    const onGuardar = jest.fn();
    await render(
      <SesionEstudioModal
        visible
        fechaSeleccionada={HOY}
        fechaHoy={HOY}
        materias={[{ id: 'm1', nombre: 'Historia', categoria: 'Escuela' }]}
        onCerrar={jest.fn()}
        onGuardar={onGuardar}
      />
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar sesión de estudio' }));
    expect(onGuardar).not.toHaveBeenCalled();
    const alertas = screen.getAllByRole('alert');
    expect(alertas.length).toBeGreaterThan(0);
    // En nativo se anuncian una vez, juntos.
    const [anunciado] = anunciarError.mock.calls.at(-1);
    alertas.forEach((a) => expect(anunciado).toContain(a.props.children));
  });

  test('cardio (ModalCardio)', async () => {
    await render(<ModalCardio visible fecha={HOY} onGuardado={jest.fn()} onCerrar={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
    expect(screen.getByRole('alert')).toHaveTextContent(MENSAJES_CARDIO.minutos);
    expect(anunciarError).toHaveBeenCalledWith(MENSAJES_CARDIO.minutos);
  });
});
