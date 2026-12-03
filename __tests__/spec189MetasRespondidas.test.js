/**
 * Spec 189: el alta guarda actividad y días al seguir, y «Terminar mis metas» marca solo lo respondido.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as storage from '../src/services/storage';
import OnboardingBienvenidaModal from '../src/components/OnboardingBienvenidaModal';
import { avanzarTiempo, pulsarEtiqueta, pulsarTexto } from '../test-utils/altaOnboarding';

const AHORA = new Date(2026, 11, 2, 10, 0, 0);
const PERFIL = {
  nombre: 'Andrés', sexo: 'Hombre', fechaNacimiento: '1997-03-10', alturaCm: 178, pesoKgBase: 90, pesoKgActual: 90,
  fechaInicioEntreno: '2026-12-02', objetivo: 'Definición', onboardingCompletado: true,
  nivelActividad: 'sedentaria', diasEntrenoSemana: 3, metasPendientes: true,
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
  jest.spyOn(Math, 'random').mockReturnValue(0.5);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('CA-4: storage', () => {
  test('sanea la lista, la conserva si no viene y la vacía', async () => {
    await AsyncStorage.setItem(storage.STORAGE_KEY_PERFIL, JSON.stringify({ ...PERFIL, metasRespondidas: ['x', 'diasEntrenoSemana'] }));
    expect((await storage.cargarPerfilUsuario()).metasRespondidas).toEqual(['diasEntrenoSemana']);
    await storage.guardarPerfilCompletoUsuario({ nombre: 'Andy' });
    expect((await storage.cargarPerfilUsuario()).metasRespondidas).toEqual(['diasEntrenoSemana']);
    await storage.guardarPerfilCompletoUsuario({ metasRespondidas: [] });
    expect((await storage.cargarPerfilUsuario()).metasRespondidas).toEqual([]);
    await AsyncStorage.setItem(storage.STORAGE_KEY_PERFIL, JSON.stringify({ ...PERFIL, metasRespondidas: 'nivelActividad' }));
    expect((await storage.cargarPerfilUsuario()).metasRespondidas).toEqual([]);
  });
});

// Spec 249: el alta corta ya no pregunta la actividad; se responde en «Terminar mis metas» (tras la experiencia).
describe('CA-1: «Terminar mis metas» tras el alta corta', () => {
  test('Continuar en actividad guarda «sedentaria»; un doble toque avanza una sola vez', async () => {
    const perfilInicial = { ...PERFIL, nivelActividad: 'ligera' };
    await storage.guardarPerfilCompletoUsuario(perfilInicial);
    await render(<OnboardingBienvenidaModal visible modo="metas" perfilInicial={perfilInicial} onCerrar={jest.fn()} />);
    await avanzarTiempo();
    expect(screen.getByText('¿Desde cuándo entrenas?')).toBeTruthy();
    // Spec 267 (CA-9): la fecha de inicio empieza vacía hasta responderla.
    await pulsarEtiqueta('Empecé hoy (Usar fecha actual)');
    await pulsarTexto('Continuar');
    expect(screen.getByText('¿Cuánto te mueves fuera del gimnasio?')).toBeTruthy();
    await pulsarEtiqueta('Actividad Sedentaria');
    const boton = screen.getByText('Continuar');
    await act(async () => {
      fireEvent.press(boton);
      fireEvent.press(boton);
    });
    await avanzarTiempo();
    expect(screen.getByText('¿Cuántos días entrenas a la semana?')).toBeTruthy();
    const perfil = await storage.cargarPerfilUsuario();
    expect(perfil.nivelActividad).toBe('sedentaria');
    expect(perfil.metasRespondidas).toEqual(['nivelActividad']);
    expect(perfil.metasPendientes).toBe(true);
  });
});

describe('CA-2 y CA-3: «Terminar mis metas»', () => {
  test('marca solo lo respondido; lo demás sale sin elegir', async () => {
    await render(
      <OnboardingBienvenidaModal visible modo="metas" perfilInicial={{ ...PERFIL, metasRespondidas: ['nivelActividad'] }} onCerrar={jest.fn()} />
    );
    await avanzarTiempo();
    // Spec 249: con metas pendientes se empieza por «¿Desde cuándo entrenas?».
    // Spec 267 (CA-9): la fecha de inicio empieza vacía hasta responderla.
    await pulsarEtiqueta('Empecé hoy (Usar fecha actual)');
    await pulsarTexto('Continuar');
    expect(screen.getByLabelText('Actividad Sedentaria')).toBeChecked();
    await pulsarTexto('Continuar');
    expect(screen.getByText('¿Cuántos días entrenas a la semana?')).toBeTruthy();
    expect(screen.getByLabelText('3 días')).not.toBeChecked();
  });

  test('sin la marca, todo sale como antes', async () => {
    await render(
      <OnboardingBienvenidaModal visible modo="metas" perfilInicial={{ ...PERFIL, metasPendientes: false }} onCerrar={jest.fn()} />
    );
    await avanzarTiempo();
    expect(screen.getByLabelText('Actividad Sedentaria')).toBeChecked();
    await pulsarTexto('Continuar');
    expect(screen.getByLabelText('3 días')).toBeChecked();
  });
});
