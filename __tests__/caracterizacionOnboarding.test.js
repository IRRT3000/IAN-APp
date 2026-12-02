/**
 * Caracterización del onboarding (Spec 022, plan §1, CA-1).
 * Spec 050: los snapshots de escena se regeneraron a propósito (una pregunta por pantalla);
 * el del perfil enviado a guardarPerfilCompletoUsuario NO cambió.
 * Spec 069: el perfil se sigue guardando al pasar el paso 6 (mismo snapshot) y después vienen
 * las preguntas de metas y el resumen, con un segundo guardado (solo datos de metas).
 * Spec 095: los pasos del perfil se abren vacíos (nada elegido por defecto), así que cada escena se
 * fotografía al llegar y después se rellena con los datos del antiguo perfil por defecto: el
 * snapshot del perfil enviado NO cambia. La bienvenida suma el cuarto pilar y la duración real.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as storage from '../src/services/storage';
import * as preferenciaMetaAgua from '../src/services/preferenciaMetaAgua';
import * as preferenciaMetaSemanal from '../src/services/preferenciaMetaSemanal';
import OnboardingBienvenidaModal from '../src/components/OnboardingBienvenidaModal';
import { rellenarPasoActual } from '../test-utils/altaOnboarding';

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
    const guardarAgua = jest.spyOn(preferenciaMetaAgua, 'guardarMetaAgua').mockResolvedValue(2500);
    const guardarMeta = jest.spyOn(storage, 'guardarMetaNutricion').mockResolvedValue({ modo: 'auto' });
    jest.spyOn(storage, 'cargarMetaNutricion').mockResolvedValue({ modo: 'auto' });
    jest.spyOn(preferenciaMetaSemanal, 'cargarMetaSemanal').mockResolvedValue(3);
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
    await rellenarPasoActual();

    await presionarTexto('Continuar');
    expect(toJSON()).toMatchSnapshot('escena 3 - nacimiento');
    sinJerga(toJSON());
    await rellenarPasoActual();

    await presionarTexto('Continuar');
    expect(toJSON()).toMatchSnapshot('escena 4 - estatura y peso');
    sinJerga(toJSON());
    await rellenarPasoActual();

    await presionarTexto('Continuar');
    expect(toJSON()).toMatchSnapshot('escena 5 - experiencia');
    sinJerga(toJSON());
    await rellenarPasoActual();

    await presionarTexto('Continuar');
    expect(toJSON()).toMatchSnapshot('escena 6 - objetivo');
    sinJerga(toJSON());
    await rellenarPasoActual();

    await presionarTexto('Continuar');
    expect(guardado).toHaveBeenCalledTimes(1);
    expect(guardado.mock.calls[0][0]).toMatchSnapshot('perfil enviado a guardarPerfilCompletoUsuario');
    expect(onPerfilActualizado).toHaveBeenCalledTimes(1);
    expect(toJSON()).toMatchSnapshot('escena 7 - actividad');
    sinJerga(toJSON());

    // Spec 105 (RF-e2): actividad y días ya no vienen elegidos en el primer alta; se eligen los de antes.
    const eleccion = { 'escena 8 - dias': 'Actividad Ligera', 'escena 10 - proteina': '3 días' };
    for (const nombre of ['escena 8 - dias', 'escena 10 - proteina', 'escena 11 - grasa', 'escena 12 - resumen']) {
      if (eleccion[nombre]) {
        await fireEvent.press(screen.getByLabelText(eleccion[nombre]));
        await avanzarTiempo();
      }
      await presionarTexto('Continuar');
      expect(toJSON()).toMatchSnapshot(nombre);
      sinJerga(toJSON());
    }

    await presionarTexto('Guardar perfil');
    // Spec 189: actividad y días se guardan también al seguir (llamadas 2 y 3); la última son las metas.
    expect(guardado).toHaveBeenCalledTimes(4);
    expect(guardado.mock.calls[3][0]).toMatchSnapshot('datos de metas enviados a guardarPerfilCompletoUsuario');
    expect(guardarAgua).toHaveBeenCalledTimes(1);
    expect(guardarMeta).toHaveBeenCalledWith({ modo: 'auto' });
    expect(onPerfilActualizado).toHaveBeenCalledTimes(2);
    expect(toJSON()).toMatchSnapshot('escena 13 - celebracion');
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
