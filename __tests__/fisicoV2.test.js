/**
 * Físico v2 (Spec 042, CA-1).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import CambioFisicoView from '../src/components/CambioFisicoView';
import { obtenerFechaLocal } from '../src/services/storage';
import { pulsarDiaEnTira } from '../test-utils/tiraSemana';

const PERFIL = {
  nombre: 'Prueba',
  sexo: 'Hombre',
  fechaNacimiento: '1996-05-10',
  alturaCm: 178,
  pesoKgBase: 80,
  fechaInicioEntreno: '2024-02-01',
  objetivo: 'Recomposición',
  onboardingCompletado: true,
};

const montar = async (props = {}) => {
  await render(
    <CambioFisicoView
      cambiosExternos={[]}
      entrenamientosHoy={[]}
      comidasHoy={[]}
      perfilExterno={PERFIL}
      perfilUsuario={PERFIL}
      {...props}
    />
  );
  await act(async () => {});
};

describe('CA-1: Físico v2', () => {
  it('encabezado con acción de perfil, «Tu perfil», objetivo, nuevo chequeo y sección', async () => {
    const onPerfil = jest.fn();
    await montar({ onAbrirEdicionPerfil: onPerfil });
    expect(screen.getByRole('header', { name: 'Físico' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Editar perfil' }));
    expect(onPerfil).toHaveBeenCalled();
    expect(screen.getByText('Tu perfil')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Objetivo Perder grasa y ganar músculo' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Objetivo Ganar músculo' })).not.toBeChecked();
    expect(screen.getByText('Nuevas fotos de progreso')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cámara: tomar foto' })).toBeTruthy();
    expect(screen.getByText('Hoy · 0 chequeos')).toBeTruthy();
    // Spec 054: el vacío dice qué hacer y trae «Anotar peso».
    expect(screen.getByText('Sin chequeos hoy. Anota tu peso o haz fotos para seguir tu cambio.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Anotar peso' })).toBeTruthy();
    ['Cambio Físico Editorial', 'PASAPORTE BIOMÉTRICO', 'Editar Perfil'].forEach((t) => expect(screen.queryByText(t)).toBeNull());
    expect(screen.queryByText(/registro\(s\)/)).toBeNull();
    expect(screen.queryByText(new RegExp(obtenerFechaLocal()))).toBeNull();
  });

  it('día pasado: banner con «Volver a hoy» y sin captura', async () => {
    await montar();
    expect(screen.queryByRole('button', { name: 'Editar perfil' })).toBeNull();
    // Spec 141: la tira va de lunes a domingo; si ayer cae en la semana anterior, se cambia de semana.
    const d = new Date();
    await pulsarDiaEnTira(obtenerFechaLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1)));
    expect(screen.getByText(/^Viendo el /)).toBeTruthy();
    expect(screen.queryByText('Nuevas fotos de progreso')).toBeNull();
    expect(screen.getByText('Sin chequeos este día.')).toBeTruthy();
    // Spec 098: en un día pasado se puede anotar el peso.
    expect(screen.getByRole('button', { name: /^Anotar peso del / })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Volver a hoy' }));
    expect(screen.getByText('Nuevas fotos de progreso')).toBeTruthy();
  });
});
