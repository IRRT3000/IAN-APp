/** Spec 237: los interruptores de recordatorio tienen nombre propio. */
import '../test-utils/setupComponentes';
import React from 'react';
import { render, screen } from '@testing-library/react-native';
import InterruptorFila from '../src/components/base/InterruptorFila';

test('CA-2: con `etiqueta` el nombre es el propio; sin ella, el título', async () => {
  const { rerender } = await render(<InterruptorFila titulo="Agua" etiqueta="Agua: recordatorio" valor={false} onCambiar={jest.fn()} />);
  expect(screen.getByRole('switch', { name: 'Agua: recordatorio' })).toBeTruthy();
  expect(screen.getByText('Agua')).toBeTruthy();
  await rerender(<InterruptorFila titulo="Quitar animaciones" valor onCambiar={jest.fn()} />);
  expect(screen.getByRole('switch', { name: 'Quitar animaciones', checked: true })).toBeTruthy();
});
