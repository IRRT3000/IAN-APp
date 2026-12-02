/**
 * Specs 213, 214 y 216 (ronda 8): interruptor visible, ejercicios distintos del día y Live Mode en tableta.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { render, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import { textoEntrenoDia } from '../src/utils/cardio';
import { ANCHO_MAX_APP } from '../src/utils/barraPestanas';
import { TOKENS } from '../src/theme/tokens';

const FECHA = '2026-12-02';
const fuerza = (id, ejercicio) => ({ id, ejercicio, fecha: FECHA, creadoEn: 1, series: [{ peso: 10, reps: 8 }] });
const estiloPlano = (nodo) => Object.assign({}, ...[].concat(nodo.props.style).flat(Infinity).filter(Boolean));

describe('Spec 214: el día cuenta ejercicios distintos', () => {
  test('CA-1: el día de Marco dice «4 ejercicios y 30 min de cardio»', () => {
    const dia = [
      fuerza('a', 'Sentadilla'),
      fuerza('b1', 'Press de banca'),
      fuerza('b2', 'press de banca'),
      fuerza('b3', 'Press de banca '),
      fuerza('c', 'Remo con mancuerna'),
      fuerza('d', 'Curl martillo con mancuernas'),
      { id: 'k', tipo: 'cardio', actividad: 'caminar', ejercicio: 'Caminar', minutos: 30, fecha: FECHA, creadoEn: 1 },
    ];
    expect(textoEntrenoDia(dia)).toBe('4 ejercicios y 30 min de cardio');
  });

  test('CA-2: un registro sin nombre cuenta como un ejercicio propio', () => {
    expect(textoEntrenoDia([fuerza('a', ''), fuerza('b', ''), fuerza('c', 'Remo')])).toBe('3 ejercicios');
  });
});

describe('Spec 216: Live Mode centrado en tableta', () => {
  test('CA-3: el ancho máximo es el token de la app', () => {
    expect(TOKENS.layout.anchoMaxApp).toBe(540);
    expect(ANCHO_MAX_APP).toBe(TOKENS.layout.anchoMaxApp);
  });

  test('CA-1: el contenido del Live Mode lleva el ancho máximo y va centrado', async () => {
    await render(
      <LiveModeModal
        visible
        ejercicioActivo={{ nombre: 'Remo con mancuerna', grupoMuscular: 'Espalda' }}
        onTerminarEjercicio={jest.fn()}
        onDescartarEjercicio={jest.fn()}
      />
    );
    const estilo = estiloPlano(screen.getByTestId('teclado-live-mode'));
    expect(estilo).toEqual(expect.objectContaining({ width: '100%', maxWidth: 540, alignSelf: 'center' }));
  });
});
