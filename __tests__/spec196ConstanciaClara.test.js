/**
 * Spec 196: «Tu constancia» con su ventana y la meta semanal con verbo (CA-1 a CA-3).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { render, screen } from '@testing-library/react-native';
import MetaSemanalConstancia, { lineaMetaSemanal } from '../src/components/inicio/MetaSemanalConstancia';
import { textoVentanaCorta } from '../src/utils/constancia';

describe('Spec 196', () => {
  test('CA-1: ventana corta', () => {
    expect(textoVentanaCorta({ activos: 2, total: 14, desdeInicio: false })).toBe('Últimos 14 días');
    expect(textoVentanaCorta({ activos: 2, total: 3, desdeInicio: true })).toBe('Desde tu primer registro');
    expect(textoVentanaCorta(null)).toBeNull();
  });

  test('CA-2: verbo según lo que cuenta la meta; singular con 1', () => {
    expect(lineaMetaSemanal({ diasEntrenados: 0, meta: 2, cuenta: 'entreno' })).toBe('Entrenaste 0 de 2 días esta semana');
    expect(lineaMetaSemanal({ diasEntrenados: 3, meta: 2 })).toBe('Entrenaste 3 días esta semana');
    expect(lineaMetaSemanal({ diasEntrenados: 1, meta: 1, cuenta: 'estudio' })).toBe('Estudiaste 1 día esta semana');
    expect(lineaMetaSemanal({ diasEntrenados: 0, meta: 2, cuenta: 'cualquiera' })).toBe('Activo 0 de 2 días esta semana');
  });

  test('CA-3: la lectura es el mismo texto', async () => {
    await render(
      <MetaSemanalConstancia semana={{ diasEntrenados: 0, meta: 2, cuenta: 'estudio' }} meta={2} cargado cambiarMeta={jest.fn()} />
    );
    expect(screen.getByText('Estudiaste 0 de 2 días esta semana')).toBeTruthy();
  });
});
