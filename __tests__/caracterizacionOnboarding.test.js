/**
 * Caracterización del onboarding (Spec 022, plan §1, CA-1).
 * Spec 050: los snapshots de escena se regeneraron a propósito (una pregunta por pantalla);
 * el del perfil enviado a guardarPerfilCompletoUsuario NO cambió.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as storage from '../src/services/storage';
import OnboardingBienvenidaModal from '../src/components/OnboardingBienvenidaModal';

const AHORA = new Date(2026, 10, 23, 10, 0, 0);

const avanzarTiempo = async () => {
  await act(async () => {
    await jest.runOnlyPendingTimersAsync();
  });
};

// Spec 048: ninguna escena del recorrido muestra jerga de la versión anterior.
const JERGA = /BIOMÉTRIC|biométric|CALIBRA|Calibra|calibra|PASAPORTE|Antropometr|Coeficiente basal|EN VIVO|Dirección Estratégica|arquitectura física|PARÁMETROS|metabólica basal|Gemini IA|CONTEXT SYNC|tejido adiposo|OPTIMIZACIÓN DUAL|SUPERÁVIT CONTROLADO|consolidación atlética|DÉFICIT PRESERVANDO MASA/;
const sinJerga = (arbol) => expect(JSON.stringify(arbol)).not.toMatch(JERGA);

const presionarTexto = async (texto) => {
  await fireEvent.press(screen.getByText(texto));
  await avanzarTiempo();
};

beforeEach(() => {
  jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
  jest.spyOn(Math, 'random').mockReturnValue(0.5);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('Caracterización OnboardingBienvenidaModal (Spec 022)', () => {
  test('modo alta: recorre las 6 escenas y guarda el mismo perfil', async () => {
    const guardado = jest
      .spyOn(storage, 'guardarPerfilCompletoUsuario')
      .mockImplementation(async (perfil) => ({ ...perfil, id: 'perfil-prueba' }));
    const onPerfilActualizado = jest.fn();

    const { toJSON, unmount } = await render(
      <OnboardingBienvenidaModal visible onPerfilActualizado={onPerfilActualizado} />
    );
    await avanzarTiempo();
    expect(toJSON()).toMatchSnapshot('escena 0 - bienvenida');
    sinJerga(toJSON());

    await presionarTexto('Empezar');
    expect(toJSON()).toMatchSnapshot('escena 1 - nombre');
    sinJerga(toJSON());

    await presionarTexto('Continuar');
    expect(toJSON()).toMatchSnapshot('escena 2 - sexo');
    sinJerga(toJSON());

    await presionarTexto('Continuar');
    expect(toJSON()).toMatchSnapshot('escena 3 - nacimiento');
    sinJerga(toJSON());

    await presionarTexto('Continuar');
    expect(toJSON()).toMatchSnapshot('escena 4 - estatura y peso');
    sinJerga(toJSON());

    await presionarTexto('Continuar');
    expect(toJSON()).toMatchSnapshot('escena 5 - experiencia');
    sinJerga(toJSON());

    await presionarTexto('Continuar');
    expect(toJSON()).toMatchSnapshot('escena 6 - objetivo');
    sinJerga(toJSON());

    await presionarTexto('Guardar perfil');
    expect(guardado).toHaveBeenCalledTimes(1);
    expect(guardado.mock.calls[0][0]).toMatchSnapshot('perfil enviado a guardarPerfilCompletoUsuario');
    expect(onPerfilActualizado).toHaveBeenCalledTimes(1);
    expect(toJSON()).toMatchSnapshot('escena 7 - celebracion');
    sinJerga(toJSON());

    unmount();
  });

  test('modo edición: arranca en la escena 1 con el perfil existente', async () => {
    const perfilInicial = {
      nombre: 'Prueba',
      sexo: 'Mujer',
      fechaNacimiento: '1995-04-12',
      alturaCm: 165,
      pesoKgBase: 60.5,
      fechaInicioEntreno: '2024-01-15',
      objetivo: 'Definición',
      onboardingCompletado: true,
    };
    const { toJSON, unmount } = await render(
      <OnboardingBienvenidaModal visible modoEdicion perfilInicial={perfilInicial} />
    );
    await avanzarTiempo();
    expect(toJSON()).toMatchSnapshot('edicion - escena 1');
    sinJerga(toJSON());
    unmount();
  });
});
