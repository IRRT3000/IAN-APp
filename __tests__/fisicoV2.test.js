/**
 * Físico v2 (Spec 042, CA-1).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import CambioFisicoView from '../src/components/CambioFisicoView';
import { obtenerFechaLocal } from '../src/services/storage';
import { sumarDias } from '../src/utils/tendenciaPeso';
import { etiquetaFechaConAnioSiOtro } from '../src/utils/etiquetasFecha';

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
  // Spec 290 (CA-6 a CA-8): «Tu perfil» pasa a la sección «Perfil» del final; fotos e historial sin cajas.
  it('encabezado, «Perfil» con sus filas, «Fotos» con «Nuevas» e «Historial»', async () => {
    const onPerfil = jest.fn();
    await montar({ onAbrirEdicionPerfil: onPerfil });
    expect(screen.getByRole('header', { name: 'Físico' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Estatura, 178 cm' }));
    expect(onPerfil).toHaveBeenCalled();
    expect(screen.queryByText('Tu perfil')).toBeNull();
    expect(screen.getByRole('header', { name: 'Perfil' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Objetivo, Perder grasa y ganar músculo' })).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.getByRole('button', { name: 'Nuevas fotos de progreso' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Cámara: tomar foto' })).toBeNull();
    // Spec 168 (CA-3): sin tira de semana, la sección cuenta todos los chequeos (Spec 290: en su nombre).
    expect(screen.getByRole('header', { name: 'Historial, 0 registros' })).toBeTruthy();
    // Spec 054: el vacío dice qué hacer. Spec 290 (CA-9): sin botón propio; «Anotar peso» va en la barra fija.
    expect(screen.getByText('Anota tu peso o haz fotos para seguir tu cambio.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Anotar peso' })).toBeNull();
    expect(screen.getByTestId('barra-anotar-peso')).toBeTruthy();
    ['Cambio Físico Editorial', 'PASAPORTE BIOMÉTRICO', 'Editar Perfil'].forEach((t) => expect(screen.queryByText(t)).toBeNull());
    expect(screen.queryByText(/registro\(s\)/)).toBeNull();
    expect(screen.queryByText(new RegExp(obtenerFechaLocal()))).toBeNull();
  });

  // Spec 168 (CA-3): sin tira de semana no hay días pasados que elegir; los chequeos van agrupados por fecha.
  // Spec 290 (CA-7): la fecha va en la columna izquierda, solo en la primera fila de cada día.
  it('sin tira de semana: chequeos de todas las fechas, del más reciente al más antiguo', async () => {
    const hoy = obtenerFechaLocal();
    const hace30 = sumarDias(hoy, -30);
    const reg = (id, fecha, pesoKg) => ({ id, fecha, hora12h: '', momentoDia: 'En ayunas', pesoKg, soloPeso: true, urisFotos: [], cantidadFotos: 0 });
    await montar({ cambiosExternos: [reg('a', hace30, 80), reg('b', hoy, 79), reg('c', hace30, 81)] });
    expect(screen.queryByRole('button', { name: 'Editar perfil' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Semana anterior' })).toBeNull();
    expect(screen.queryByText(/^Viendo el /)).toBeNull();
    expect(screen.getByRole('button', { name: 'Nuevas fotos de progreso' })).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Historial, 3 registros' })).toBeTruthy();
    expect(screen.getAllByLabelText(etiquetaFechaConAnioSiOtro(hoy, hoy))).toHaveLength(1);
    expect(screen.getAllByLabelText(etiquetaFechaConAnioSiOtro(hace30, hoy))).toHaveLength(1);
    const borrar = screen.getAllByRole('button', { name: /^Borrar peso de / }).map((b) => b.props.accessibilityLabel);
    expect(borrar).toEqual(['Borrar peso de 79 kg', 'Borrar peso de 80 kg', 'Borrar peso de 81 kg']);
  });
});
