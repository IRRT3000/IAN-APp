/** Spec 088, CA-3: tarjeta de ánimo y sueño y tarjeta de descubrimientos. */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import TarjetaCheckin from '../src/components/inicio/TarjetaCheckin';
import TarjetaDescubrimientos from '../src/components/inicio/TarjetaDescubrimientos';
import { STORAGE_KEY_CHECKIN, guardarCheckin } from '../src/services/checkin';

function ConEstado() {
  const [hoy, setHoy] = useState(undefined);
  return (
    <TarjetaCheckin
      checkinHoy={hoy}
      onGuardar={async (c) => {
        const nuevo = await guardarCheckin('2026-11-28', c);
        setHoy(nuevo['2026-11-28']);
      }}
    />
  );
}

beforeEach(() => AsyncStorage.clear());

it('elegir ánimo y sumar sueño guarda; con ambos se compacta con «Listo» y «Cambiar» la abre', async () => {
  await render(<ConEstado />);
  await fireEvent.press(screen.getByRole('radio', { name: 'Ánimo: 4 de 5, Bien' }));
  expect(await screen.findByRole('radio', { name: 'Ánimo: 4 de 5, Bien', checked: true })).toBeTruthy();
  // El primer toque fija 7 h; el segundo suma media hora.
  await fireEvent.press(screen.getByRole('button', { name: 'Dormir media hora más' }));
  // Spec 136 (I1): la tarjeta sigue abierta hasta «Listo».
  expect(await screen.findByText('7 h')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Listo' }));
  expect(await screen.findByText('Hoy: Bien · 7 h de sueño')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Cambiar ánimo y sueño de hoy' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Dormir media hora más' }));
  expect(await screen.findByText('7,5 h')).toBeTruthy();
  expect(JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_CHECKIN))).toEqual({
    '2026-11-28': { animo: 4, suenoHoras: 7.5 },
  });
});

it('descubrimientos: aparece con datos y no sin ellos', async () => {
  const { rerender } = await render(<TarjetaDescubrimientos descubrimientos={{ dias: 30, lista: [] }} />);
  expect(screen.queryByText('Descubrimientos')).toBeNull();
  await rerender(
    <TarjetaDescubrimientos
      descubrimientos={{ dias: 30, lista: [{ clave: 'a', texto: 'Los días que entrenas estudias 20 min más.', magnitud: 2 }] }}
    />
  );
  expect(screen.getByText('Descubrimientos')).toBeTruthy();
  expect(screen.getByText(/Con tus últimos 30 días/)).toBeTruthy();
});
