/**
 * Tendencia y meta de peso de Físico (Spec 081, CA-5). Spec 290: la frase de ritmo (`fraseRitmo`) sustituye a la
 * línea «Tendencia: … kg por semana» y la meta se fija desde la fila «Meta de peso» del perfil (`usePesoObjetivo`).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import GraficaPeso, { textoFechaMeta, textoTendencia } from '../src/components/cambioFisico/GraficaPeso';
import CambioFisicoView from '../src/components/CambioFisicoView';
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

// Spec 290: la meta vive en la vista (fila «Meta de peso» y su modal).
const montarVista = async (registros = BAJANDO) => {
  await render(
    <CambioFisicoView
      cambiosExternos={registros}
      onCambioFisicoActualizado={jest.fn()}
      onPerfilActualizado={jest.fn()}
    />
  );
  await act(async () => {});
};
const FILA_SIN_META = 'Meta de peso, Sin meta';

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('GraficaPeso con tendencia y meta', () => {
  it('sin meta muestra la frase de ritmo, la línea de tendencia y la fila «Meta de peso» sin meta', async () => {
    await render(<GraficaPeso registros={BAJANDO} hoy={HOY} />);
    expect(screen.getByText(/^Bajas .* kg por semana en los últimos \d+ días\.$/)).toBeTruthy();
    expect(screen.getByTestId('linea-peso-tendencia', { includeHiddenElements: true })).toBeTruthy();
    await montarVista();
    expect(await screen.findByRole('button', { name: FILA_SIN_META })).toBeTruthy();
  });

  it('con meta muestra la fecha estimada detrás del ritmo', async () => {
    await render(<GraficaPeso registros={BAJANDO} hoy={HOY} pesoObjetivo={76} />);
    expect(screen.getByText(/^Bajas .* kg por semana en los últimos \d+ días\. A este ritmo llegas a 76 kg hacia el .*\.$/)).toBeTruthy();
  });

  it('con meta guardada la fila y la frase la muestran (un solo sitio de lectura)', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ pesoObjetivoKg: 76 }));
    await montarVista();
    expect(await screen.findByRole('button', { name: 'Meta de peso, 76 kg' })).toBeTruthy();
    expect(screen.getByText(/A este ritmo llegas a 76 kg hacia el /)).toBeTruthy();
  });

  it('el modal guarda la meta y la fila se actualiza; «Quitar meta» la borra', async () => {
    await montarVista();
    await fireEvent.press(await screen.findByRole('button', { name: FILA_SIN_META }));
    await fireEvent.changeText(screen.getByLabelText('Meta de peso en kilogramos'), '76,5');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar meta de peso' }));
    expect(await screen.findByRole('button', { name: 'Meta de peso, 76,5 kg' })).toBeTruthy();
    expect((await leerPrefs()).pesoObjetivoKg).toBe(76.5);

    await fireEvent.press(screen.getByRole('button', { name: 'Meta de peso, 76,5 kg' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Quitar meta de peso' }));
    expect(await screen.findByRole('button', { name: FILA_SIN_META })).toBeTruthy();
    expect((await leerPrefs()).pesoObjetivoKg).toBeUndefined();
  });

  it('una meta fuera de rango muestra el error y no guarda', async () => {
    await montarVista();
    await fireEvent.press(await screen.findByRole('button', { name: FILA_SIN_META }));
    await fireEvent.changeText(screen.getByLabelText('Meta de peso en kilogramos'), '5');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar meta de peso' }));
    expect(screen.getByText('La meta debe estar entre 20 y 300 kg.')).toBeTruthy();
    expect((await leerPrefs()).pesoObjetivoKg).toBeUndefined();
  });

  it('con el último peso de hace más de 21 días oculta el ritmo y pide uno nuevo', async () => {
    const viejos = [r('2026-09-01', 80), r('2026-09-10', 79.5), r('2026-09-20', 79)];
    await render(<GraficaPeso registros={viejos} hoy={HOY} pesoObjetivo={76} />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Todo el historial' }));
    await waitFor(() => expect(screen.getByText(/^Tu último peso es de hace 69 días/)).toBeTruthy());
    expect(screen.queryByText(/kg por semana/)).toBeNull();
    expect(screen.queryByText(/^A este ritmo/)).toBeNull();
  });

  it('con un valor roto en las preferencias la fila dice «Sin meta»', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ pesoObjetivoKg: 'abc' }));
    await montarVista();
    expect(await screen.findByRole('button', { name: FILA_SIN_META })).toBeTruthy();
  });

  it('Spec 105 (CA-d2): con 7 días de pesos no hay frase de meta; con 14, sí', async () => {
    const corto = BAJANDO.slice(-8); // del 21 al 28: 7 días entre el primero y el último
    await render(<GraficaPeso registros={corto} hoy={HOY} pesoObjetivo={76} />);
    expect(screen.getByTestId('frase-ritmo')).toBeTruthy();
    // Spec 312 (CA-8g): el eje ya dice «76 kg»; lo que no debe salir es la frase de la meta.
    expect(screen.queryByText(/llegas a 76 kg/)).toBeNull();
  });

  it('Spec 105: con menos de 14 días «Ya estás en tu meta» sí se muestra', async () => {
    const corto = [r('2026-11-25', 78.1), r('2026-11-26', 78), r('2026-11-27', 78)];
    await render(<GraficaPeso registros={corto} hoy={HOY} pesoObjetivo={78} />);
    expect(screen.getByText('Ya estás en tu meta de 78 kg.')).toBeTruthy();
  });

  it('Spec 105 (CA-d2): con 14 días de pesos sí hay frase de meta', async () => {
    await render(<GraficaPeso registros={BAJANDO.slice(-15)} hoy={HOY} pesoObjetivo={76} />);
    expect(screen.getByText(/A este ritmo llegas a 76 kg hacia el /)).toBeTruthy();
  });

  it('con un solo punto la fila de meta sigue visible', async () => {
    await montarVista([r('2026-11-27', 78.4)]);
    expect(await screen.findByRole('button', { name: FILA_SIN_META })).toBeTruthy();
  });

  it('textos de la tendencia y de la meta', () => {
    expect(textoTendencia(78.4, -0.4)).toEqual({
      texto: 'Tendencia: 78,4 kg · −0,4 kg por semana',
      leido: 'Tendencia: 78,4 kilos, bajando 0,4 kilos por semana',
    });
    expect(textoTendencia(78.4, 0).texto).toBe('Tendencia: 78,4 kg · 0 kg por semana');
    expect(textoFechaMeta({ estado: 'alcanzada' }, 75)).toBe('Ya estás en tu meta de 75 kg');
    expect(textoFechaMeta({ estado: 'fecha', fecha: '2027-03-14' }, 75)).toBe(
      'A este ritmo llegas a 75 kg hacia el 14 mar 2027'
    );
    expect(textoFechaMeta({ estado: 'lejos' }, 75)).toBe('A este ritmo, tu meta de 75 kg aún queda lejos');
    expect(textoFechaMeta({ estado: 'sentidoContrario' }, 75)).toBe('Ahora te alejas de tu meta de 75 kg');
    expect(textoFechaMeta({ estado: 'estable' }, 75)).toBe('Tu peso está estable');
  });
});
