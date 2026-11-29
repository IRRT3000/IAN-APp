/**
 * Tendencia y meta de peso en la tarjeta «Evolución del peso» (Spec 081, CA-5).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import GraficaPeso, { textoFechaMeta, textoTendencia } from '../src/components/cambioFisico/GraficaPeso';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';
import { sumarDias } from '../src/utils/tendenciaPeso';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const HOY = '2026-11-28';
const r = (fecha, pesoKg) => ({ id: fecha, fecha, pesoKg, creadoEn: 1 });
// 21 días hasta hoy bajando 0,1 kg al día.
const BAJANDO = Array.from({ length: 21 }, (_, i) => r(sumarDias('2026-11-08', i), 80 - i * 0.1));

const leerPrefs = async () => JSON.parse((await AsyncStorage.getItem(CLAVE_PREFERENCIAS)) || '{}');

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('GraficaPeso con tendencia y meta', () => {
  it('sin meta muestra la tendencia, el ritmo y «Fijar meta de peso»', async () => {
    await render(<GraficaPeso registros={BAJANDO} hoy={HOY} />);
    expect(await screen.findByRole('button', { name: 'Fijar meta de peso' })).toBeTruthy();
    expect(screen.getByText(/^Peso promedio: .* kg · −.* kg por semana$/)).toBeTruthy();
    expect(screen.getAllByTestId(/^tendencia-peso-/, { includeHiddenElements: true }).length).toBeGreaterThan(0);
  });

  it('con meta guardada muestra la fecha estimada', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ pesoObjetivoKg: 76 }));
    await render(<GraficaPeso registros={BAJANDO} hoy={HOY} />);
    expect(await screen.findByRole('button', { name: 'Meta: 76 kg, cambiar la meta de peso' })).toBeTruthy();
    expect(screen.getByText(/^A este ritmo llegas a 76 kg hacia el /)).toBeTruthy();
  });

  it('el modal guarda la meta y la tarjeta se actualiza; «Quitar meta» la borra', async () => {
    await render(<GraficaPeso registros={BAJANDO} hoy={HOY} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Fijar meta de peso' }));
    await fireEvent.changeText(screen.getByLabelText('Meta de peso en kilogramos'), '76,5');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar meta de peso' }));
    expect(await screen.findByRole('button', { name: 'Meta: 76,5 kg, cambiar la meta de peso' })).toBeTruthy();
    expect((await leerPrefs()).pesoObjetivoKg).toBe(76.5);

    await fireEvent.press(screen.getByRole('button', { name: 'Meta: 76,5 kg, cambiar la meta de peso' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Quitar meta de peso' }));
    expect(await screen.findByRole('button', { name: 'Fijar meta de peso' })).toBeTruthy();
    expect((await leerPrefs()).pesoObjetivoKg).toBeUndefined();
  });

  it('una meta fuera de rango muestra el error y no guarda', async () => {
    await render(<GraficaPeso registros={BAJANDO} hoy={HOY} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Fijar meta de peso' }));
    await fireEvent.changeText(screen.getByLabelText('Meta de peso en kilogramos'), '5');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar meta de peso' }));
    expect(screen.getByText('La meta debe estar entre 20 y 300 kg.')).toBeTruthy();
    expect((await leerPrefs()).pesoObjetivoKg).toBeUndefined();
  });

  it('con el último peso de hace más de 21 días oculta el ritmo y pide uno nuevo', async () => {
    const viejos = [r('2026-09-01', 80), r('2026-09-10', 79.5), r('2026-09-20', 79)];
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ pesoObjetivoKg: 76 }));
    await render(<GraficaPeso registros={viejos} hoy={HOY} />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Todo el historial' }));
    await waitFor(() => expect(screen.getByText(/^Tu último peso es de hace 69 días/)).toBeTruthy());
    expect(screen.queryByText(/kg por semana/)).toBeNull();
    expect(screen.queryByText(/^A este ritmo/)).toBeNull();
  });

  it('con un valor roto en las preferencias sale «Fijar meta de peso»', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ pesoObjetivoKg: 'abc' }));
    await render(<GraficaPeso registros={BAJANDO} hoy={HOY} />);
    expect(await screen.findByRole('button', { name: 'Fijar meta de peso' })).toBeTruthy();
  });

  it('Spec 105 (CA-d2): con 7 días de pesos no hay frase de meta; con 14, sí', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ pesoObjetivoKg: 76 }));
    const corto = BAJANDO.slice(-8); // del 21 al 28: 7 días entre el primero y el último
    await render(<GraficaPeso registros={corto} hoy={HOY} />);
    expect(await screen.findByRole('button', { name: 'Meta: 76 kg, cambiar la meta de peso' })).toBeTruthy();
    expect(screen.queryByText(/meta de 76 kg/)).toBeNull();
  });

  it('Spec 105: con menos de 14 días «Ya estás en tu meta» sí se muestra', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ pesoObjetivoKg: 78 }));
    const corto = [r('2026-11-25', 78.1), r('2026-11-26', 78), r('2026-11-27', 78)];
    await render(<GraficaPeso registros={corto} hoy={HOY} />);
    expect(await screen.findByText('Ya estás en tu meta de 78 kg')).toBeTruthy();
  });

  it('Spec 105 (CA-d2): con 14 días de pesos sí hay frase de meta', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ pesoObjetivoKg: 76 }));
    await render(<GraficaPeso registros={BAJANDO.slice(-15)} hoy={HOY} />);
    expect(await screen.findByText(/^A este ritmo llegas a 76 kg hacia el /)).toBeTruthy();
  });

  it('con un solo punto el botón de meta sigue visible', async () => {
    await render(<GraficaPeso registros={[r('2026-11-27', 78.4)]} hoy={HOY} />);
    expect(await screen.findByRole('button', { name: 'Fijar meta de peso' })).toBeTruthy();
  });

  it('textos de la tendencia y de la meta', () => {
    expect(textoTendencia(78.4, -0.4)).toEqual({
      texto: 'Peso promedio: 78,4 kg · −0,4 kg por semana',
      leido: 'Peso promedio: 78,4 kilos, bajando 0,4 kilos por semana',
    });
    expect(textoTendencia(78.4, 0).texto).toBe('Peso promedio: 78,4 kg · 0 kg por semana');
    expect(textoFechaMeta({ estado: 'alcanzada' }, 75)).toBe('Ya estás en tu meta de 75 kg');
    expect(textoFechaMeta({ estado: 'fecha', fecha: '2027-03-14' }, 75)).toBe(
      'A este ritmo llegas a 75 kg hacia el 14 mar 2027'
    );
    expect(textoFechaMeta({ estado: 'lejos' }, 75)).toBe('A este ritmo, tu meta de 75 kg aún queda lejos');
    expect(textoFechaMeta({ estado: 'sentidoContrario' }, 75)).toBe('Ahora te alejas de tu meta de 75 kg');
    expect(textoFechaMeta({ estado: 'estable' }, 75)).toBe('Tu peso está estable');
  });
});
