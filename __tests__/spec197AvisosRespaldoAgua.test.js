/**
 * Spec 197 (CA-1): en la web, Exportar dice qué archivo se descargó; en nativo, nada nuevo.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { Platform } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as respaldo from '../src/services/respaldo';
import SeccionRespaldo from '../src/components/SeccionRespaldo';

const osOriginal = Platform.OS;
afterEach(() => {
  Platform.OS = osOriginal;
  jest.restoreAllMocks();
});

const exportar = async () => {
  await render(<SeccionRespaldo />);
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Exportar respaldo' }));
  });
};

test('web: «Respaldo descargado: archivo»', async () => {
  Platform.OS = 'web';
  jest.spyOn(respaldo, 'exportarRespaldo').mockResolvedValue({ resumen: {}, fotosOmitidas: 0, nombre: 'respaldo-fitness-2026-12-02.json' });
  await exportar();
  expect(screen.getByText('Respaldo descargado: respaldo-fitness-2026-12-02.json')).toBeTruthy();
});

test('nativo: sin texto nuevo', async () => {
  Platform.OS = 'android';
  jest.spyOn(respaldo, 'exportarRespaldo').mockResolvedValue({ resumen: {}, fotosOmitidas: 0, nombre: 'x.json' });
  await exportar();
  expect(screen.queryByText(/Respaldo descargado/)).toBeNull();
});
