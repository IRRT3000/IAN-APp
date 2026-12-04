/**
 * Spec 069: preguntas de metas en el onboarding, «Saltar», resumen editable y modo metas (CA-2, CA-4, CA-5, CA-6).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as storage from '../src/services/storage';
import * as preferenciaMetaAgua from '../src/services/preferenciaMetaAgua';
import * as preferenciaMetaSemanal from '../src/services/preferenciaMetaSemanal';
import OnboardingBienvenidaModal from '../src/components/OnboardingBienvenidaModal';
import { DATOS_ALTA, rellenarYContinuar } from '../test-utils/altaOnboarding';

// Spec 312 (CA-8d): la cabecera dice «Paso N de M»; aquí se comprueba N con cualquier total.
const AHORA = new Date(2026, 10, 28, 10, 0, 0);

const avanzarTiempo = async () => {
  await act(async () => {
    await jest.runOnlyPendingTimersAsync();
  });
};
const presionarTexto = async (texto) => {
  await fireEvent.press(screen.getByText(texto));
  await avanzarTiempo();
};
const presionarEtiqueta = async (etiqueta) => {
  await fireEvent.press(screen.getByLabelText(etiqueta));
  await avanzarTiempo();
};

const PERFIL_ADULTO = {
  nombre: 'Ana',
  sexo: 'Hombre',
  fechaNacimiento: '1996-01-15',
  alturaCm: 180,
  pesoKgBase: 82,
  pesoKgActual: 80,
  fechaInicioEntreno: '2024-01-15',
  objetivo: 'Definición',
  onboardingCompletado: true,
};

let guardado;
let guardarAgua;
let guardarMeta;

beforeEach(() => {
  jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
  jest.spyOn(Math, 'random').mockReturnValue(0.5);
  guardado = jest
    .spyOn(storage, 'guardarPerfilCompletoUsuario')
    .mockImplementation(async (perfil) => ({ ...PERFIL_ADULTO, ...perfil, onboardingCompletado: true }));
  guardarAgua = jest.spyOn(preferenciaMetaAgua, 'guardarMetaAgua').mockResolvedValue(3000);
  guardarMeta = jest.spyOn(storage, 'guardarMetaNutricion').mockImplementation(async (m) => m);
  jest.spyOn(storage, 'cargarMetaNutricion').mockResolvedValue({ modo: 'auto' });
  jest.spyOn(preferenciaMetaSemanal, 'cargarMetaSemanal').mockResolvedValue(4);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const montarMetas = async (perfilInicial = PERFIL_ADULTO, props = {}) => {
  const r = await render(
    <OnboardingBienvenidaModal visible modo="metas" perfilInicial={perfilInicial} onCerrar={jest.fn()} {...props} />
  );
  await avanzarTiempo();
  return r;
};

describe('CA-6: modo metas', () => {
  test('empieza en «Actividad diaria», con Definición tiene 6 pasos y guarda sin tocar el peso', async () => {
    const onCompletado = jest.fn();
    const onMetasGuardadas = jest.fn();
    await montarMetas(PERFIL_ADULTO, { onCompletado, onMetasGuardadas });
    expect(screen.getByText('¿Cuánto te mueves fuera del gimnasio?')).toBeTruthy();
    expect(screen.getByText(/^Paso 1 de \d+$/)).toBeTruthy();
    expect(screen.getByText('Tus metas')).toBeTruthy();

    await presionarEtiqueta('Actividad Ligera');
    await presionarTexto('Continuar');
    expect(screen.getByText('¿Cuántos días entrenas a la semana?')).toBeTruthy();
    await presionarTexto('Continuar');
    expect(screen.getByText('¿A qué ritmo quieres bajar?')).toBeTruthy();
    expect(screen.getByLabelText('Perder 0,75 kilos por semana')).toBeTruthy();
    await presionarTexto('Continuar');
    await presionarTexto('Continuar');
    await presionarTexto('Continuar');
    expect(screen.getByText('Esto es lo que te recomendamos')).toBeTruthy();
    expect(screen.getByText(/^Paso 6 de \d+$/)).toBeTruthy();
    // Caso CA-1: ligera, 4 días (meta semanal), Definición 0,5 → 2120 kcal.
    expect(screen.getByLabelText('Calorías: 2120 kilocalorías')).toBeTruthy();

    await presionarTexto('Guardar metas');
    const payload = guardado.mock.calls[0][0];
    expect(payload).toMatchObject({
      nivelActividad: 'ligera',
      diasEntrenoSemana: 4,
      ritmoKgSemana: 0.5,
      preferenciaProteina: 'auto',
      porcentajeGrasa: null,
      actualizarPesoActual: false,
    });
    expect(payload.pesoKgBase).toBeUndefined();
    // Spec 073: sin tocar el agua se guarda como automática.
    expect(guardarAgua).toHaveBeenCalledWith(null);
    expect(guardarMeta).toHaveBeenCalledWith({ modo: 'auto' });
    expect(onMetasGuardadas).toHaveBeenCalledTimes(1);
    expect(onCompletado).toHaveBeenCalledTimes(1);
  });

  test('«Atrás» en el primer paso cierra el asistente', async () => {
    const onCerrar = jest.fn();
    await montarMetas(PERFIL_ADULTO, { onCerrar });
    // En el primer paso del modo metas no hay botón atrás: se cierra con «×».
    expect(screen.queryByLabelText('Atrás')).toBeNull();
    await presionarEtiqueta('Cerrar');
    expect(onCerrar).toHaveBeenCalled();
  });

  test('«Saltar esta pregunta» deja el valor por defecto y avanza', async () => {
    await montarMetas();
    await presionarEtiqueta('Actividad Muy activa');
    await presionarEtiqueta('Saltar esta pregunta');
    expect(screen.getByText('¿Cuántos días entrenas a la semana?')).toBeTruthy();
    await presionarTexto('Continuar');
    await presionarTexto('Continuar');
    await presionarTexto('Continuar');
    await presionarTexto('Continuar');
    await presionarTexto('Guardar metas');
    expect(guardado.mock.calls[0][0].nivelActividad).toBe('ligera');
  });
});

describe('Perfil sin completar', () => {
  test('«modo metas» con un perfil sin completar abre el onboarding completo', async () => {
    await render(
      <OnboardingBienvenidaModal visible modo="metas" perfilInicial={{ ...storage.PERFIL_USUARIO_BASE }} onCerrar={jest.fn()} />
    );
    await avanzarTiempo();
    expect(screen.queryByText('Tus metas')).toBeNull();
    expect(screen.getByText('Empezar')).toBeTruthy();
  });
});

describe('CA-5: calorías ajustadas en el resumen', () => {
  test('con +50 se guarda como meta propia', async () => {
    await montarMetas({ ...PERFIL_ADULTO, objetivo: 'Mantenimiento' });
    for (let i = 0; i < 4; i += 1) await presionarTexto('Continuar');
    expect(screen.getByText(/^Paso 5 de \d+$/)).toBeTruthy();
    await presionarEtiqueta('Subir 50 kilocalorías');
    await presionarEtiqueta('Subir medio litro de agua');
    await presionarTexto('Guardar metas');
    const meta = guardarMeta.mock.calls[0][0];
    expect(meta.modo).toBe('manual');
    expect(meta.calorias % 10).toBe(0);
    expect(guardarAgua).toHaveBeenCalledWith(3000);
  });

  test('si el guardado del perfil falla, no se guardan ni el agua ni la meta', async () => {
    guardado.mockResolvedValueOnce({ ...storage.PERFIL_USUARIO_BASE });
    const onCompletado = jest.fn();
    await montarMetas({ ...PERFIL_ADULTO, objetivo: 'Mantenimiento' }, { onCompletado });
    for (let i = 0; i < 4; i += 1) await presionarTexto('Continuar');
    await presionarTexto('Guardar metas');
    expect(screen.getByText('No se pudieron guardar tus metas. Inténtalo de nuevo.')).toBeTruthy();
    expect(guardarAgua).not.toHaveBeenCalled();
    expect(guardarMeta).not.toHaveBeenCalled();
    expect(onCompletado).not.toHaveBeenCalled();
    // Al reintentar se guarda todo.
    await presionarTexto('Guardar metas');
    expect(guardarAgua).toHaveBeenCalledTimes(1);
    expect(onCompletado).toHaveBeenCalledTimes(1);
  });
});

describe('CA-2: menores de 18', () => {
  test('solo se ofrece 0,25 kg/semana y el resumen muestra el aviso', async () => {
    await montarMetas({ ...PERFIL_ADULTO, fechaNacimiento: '2010-11-26' });
    await presionarTexto('Continuar');
    await presionarTexto('Continuar');
    expect(screen.getByLabelText('Perder 0,25 kilos por semana')).toBeTruthy();
    expect(screen.queryByLabelText('Perder 0,5 kilos por semana')).toBeNull();
    expect(screen.getByText('Como tienes menos de 18 años, solo ofrecemos el ritmo más suave.')).toBeTruthy();
    await presionarTexto('Continuar');
    await presionarTexto('Continuar');
    await presionarTexto('Continuar');
    expect(screen.getByText(/Tienes menos de 18 años: usamos un ajuste suave/)).toBeTruthy();
    await presionarTexto('Guardar metas');
    expect(guardado.mock.calls[0][0].ritmoKgSemana).toBe(0.25);
  });
});

describe('CA-4: primer onboarding', () => {
  // Spec 249: el alta corta acaba en Objetivo (5 pasos); las metas y «Saltar» pasan a «Terminar mis metas».
  test('con Definición el alta tiene 5 pasos y guarda al pasar Objetivo', async () => {
    const onCerrar = jest.fn();
    await render(<OnboardingBienvenidaModal visible onCerrar={onCerrar} />);
    await avanzarTiempo();
    await presionarTexto('Empezar');
    // Spec 095: cada paso del perfil se rellena (nada viene elegido).
    await rellenarYContinuar(4, { ...DATOS_ALTA, objetivo: 'Definición' });
    await presionarEtiqueta('Objetivo Bajar de peso');
    expect(screen.getByText(/^Paso 5 de \d+$/)).toBeTruthy();
    await presionarTexto('Guardar perfil');
    expect(guardado).toHaveBeenCalledTimes(1);
    expect(guardado.mock.calls[0][0].metasPendientes).toBe(true);
    expect(screen.getByText('Perfil listo')).toBeTruthy();
    expect(onCerrar).not.toHaveBeenCalled();
  });

  // Spec 249: «Terminar mis metas» con Definición: experiencia + 6 preguntas; «Saltar» salta solo la pregunta.
  test('«Terminar mis metas» con Definición tiene 7 pasos y «Saltar» salta solo la pregunta', async () => {
    const onCerrar = jest.fn();
    await montarMetas({ ...PERFIL_ADULTO, metasPendientes: true }, { onCerrar });
    expect(screen.getByText('¿Desde cuándo entrenas?')).toBeTruthy();
    expect(screen.getByText(/^Paso 1 de \d+$/)).toBeTruthy();
    // Spec 267 (CA-9): la fecha de inicio empieza vacía hasta responderla.
    await presionarEtiqueta('Empecé hoy (Usar fecha actual)');
    await presionarTexto('Continuar');
    expect(guardado).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/^Paso 2 de \d+$/)).toBeTruthy();
    await presionarEtiqueta('Saltar esta pregunta');
    expect(onCerrar).not.toHaveBeenCalled();
    expect(screen.getByText(/^Paso 3 de \d+$/)).toBeTruthy();
    for (let i = 0; i < 4; i += 1) await presionarTexto('Continuar');
    expect(screen.getByText(/^Paso 7 de \d+$/)).toBeTruthy();
    expect(screen.getByText('Esto es lo que te recomendamos')).toBeTruthy();
  });
});
