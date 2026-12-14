import '../test-utils/setupComponentes';
import React from 'react';
import { Dimensions, Platform, StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import BarraNavegacionInferior from '../src/components/BarraNavegacionInferior';
import { useSafeInsets } from '../src/utils/useSafeInsets';

jest.mock('../src/utils/useSafeInsets', () => ({ useSafeInsets: jest.fn() }));

afterEach(() => {
  jest.restoreAllMocks();
});

test.each([
  { width: 225, left: 0, right: 0 },
  { width: 236, left: 8, right: 3 },
])('Spec 327: la barra compacta a $width px reserva solo los insets laterales', async ({ width, left, right }) => {
  jest.replaceProperty(Platform, 'OS', 'web');
  jest.spyOn(Dimensions, 'get').mockReturnValue({ width, height: 422, scale: 1, fontScale: 1 });
  useSafeInsets.mockReturnValue({ left, right, bottom: 20 });

  await render(<BarraNavegacionInferior vistaActiva="bienvenida" onCambiarVista={jest.fn()} />);

  const pestanas = screen.getAllByRole('tab');
  expect(pestanas).toHaveLength(5);
  const barra = pestanas[0].parent;
  expect(barra).toHaveStyle({ paddingLeft: left, paddingRight: right });
  const { height, borderTopWidth, paddingTop, paddingBottom } = StyleSheet.flatten(barra.props.style);
  expect((width - left - right) / pestanas.length).toBe(45);
  expect(height - borderTopWidth - paddingTop - paddingBottom).toBe(44);
  expect(screen.queryByText('Inicio')).toBeNull();
});
