/** Spec 087, CA-3: sección «Recordatorios» de Configuración. */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as N from 'expo-notifications';
import SeccionRecordatorios, { TEXTO_SIN_PERMISO } from '../src/components/configuracion/SeccionRecordatorios';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';
import { __reiniciarRecordatoriosParaTests } from '../src/services/recordatorios';
import { mostrarAlerta } from '../src/utils/alertUtils';

jest.mock('../src/utils/alertUtils', () => ({ mostrarAlerta: jest.fn() }));

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  __reiniciarRecordatoriosParaTests();
  N.getPermissionsAsync.mockResolvedValue({ granted: false });
});

const montar = async (props = {}) => {
  const onCambio = jest.fn();
  await render(<SeccionRecordatorios horaAutomatica={19} onCambio={onCambio} {...props} />);
  await screen.findByText('Recordatorio diario');
  return onCambio;
};

it('apagado por defecto; al encender con permiso muestra la hora automática', async () => {
  N.requestPermissionsAsync.mockResolvedValueOnce({ granted: true });
  const onCambio = await montar();
  const interruptor = screen.getByRole('switch', { name: 'Recordatorio diario' });
  expect(screen.getByRole('switch', { name: 'Recordatorio diario', checked: false })).toBeTruthy();
  await fireEvent.press(interruptor); // Spec 105c: la fila es el interruptor
  expect(await screen.findByLabelText('Hora del recordatorio: 19:00')).toBeTruthy();
  expect(screen.getByText(/A las 19:00 \(tu hora habitual\)/)).toBeTruthy();
  expect(onCambio).toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Atrasar una hora' }));
  expect(await screen.findByLabelText('Hora del recordatorio: 20:00')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Usar la hora automática' })).toBeTruthy();
});

it('permiso denegado: avisa y sigue apagado', async () => {
  await montar();
  await fireEvent.press(screen.getByRole('switch', { name: 'Recordatorio diario' }));
  await screen.findByText('Recordatorio diario');
  expect(mostrarAlerta).toHaveBeenCalledWith('Sin permiso para avisos', expect.any(String));
  expect(screen.getByRole('switch', { name: 'Recordatorio diario', checked: false })).toBeTruthy();
});

it('activo pero sin permiso (respaldo de otro teléfono): interruptor apagado y aviso', async () => {
  await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ recordatorioDiario: { activo: true, hora: 7 } }));
  await montar();
  expect(screen.getByText(TEXTO_SIN_PERMISO)).toBeTruthy();
  expect(screen.getByRole('switch', { name: 'Recordatorio diario', checked: false })).toBeTruthy();
});

it('en la web el recordatorio diario solo aparece en Configuración con avisos del navegador (ES_WEB es constante de módulo)', () => {
  const fuente = require('fs').readFileSync(require('path').resolve('src/components/PanelConfiguracionLateral.jsx'), 'utf8');
  // Spec 118: el encabezado y los de cada hábito sí se ven en la web. Spec 143: el diario, solo con avisos web.
  expect(fuente).toMatch(
    /<EncabezadoSeccion etiqueta="Recordatorios"[^>]*\/>\s*\{!ES_WEB \|\| avisosWebDisponibles\(\) \? \(\s*<SeccionRecordatorios\s/
  );
});

it('dos toques rápidos en «+» suman dos horas', async () => {
  N.requestPermissionsAsync.mockResolvedValueOnce({ granted: true });
  await montar();
  await fireEvent.press(screen.getByRole('switch', { name: 'Recordatorio diario' }));
  await screen.findByLabelText('Hora del recordatorio: 19:00');
  const mas = screen.getByRole('button', { name: 'Atrasar una hora' });
  fireEvent.press(mas);
  await fireEvent.press(mas);
  expect(await screen.findByLabelText('Hora del recordatorio: 21:00')).toBeTruthy();
});
