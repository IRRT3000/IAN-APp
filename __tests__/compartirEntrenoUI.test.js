/** Spec 085, CA-2 y CA-3: acción «Compartir» en Entrenos y envío de la imagen. */
import '../test-utils/setupComponentes';
import React from 'react';
import { Platform } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import EntrenamientosView from '../src/components/EntrenamientosView';
import ModalCompartirEntreno, { AVISO_ERROR_COMPARTIR } from '../src/components/entrenamientos/ModalCompartirEntreno';
import { obtenerFechaLocal } from '../src/utils/dateUtilsLocal';
import { resumenParaCompartir } from '../src/utils/tarjetaCompartir';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/LiveModeModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);

const hoy = obtenerFechaLocal();
const reg = (id, ejercicio, peso, repeticiones) => ({
  id,
  ejercicio,
  fecha: hoy,
  creadoEn: 1,
  grupoMuscular: 'Pecho',
  implemento: 'Barra',
  series: 1,
  repeticiones,
  pesoMaximo: peso,
  seriesDetalle: [{ serie: 1, peso, repeticiones }],
});
const ENTRENOS = [reg('a', 'Press banca', 100, 5)];
const NOMBRE_ACCION = 'Compartir entreno del día como imagen';
const esperar = () =>
  act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });

afterEach(() => {
  Platform.OS = 'ios';
});

describe('acción «Compartir» en Entrenos (CA-2)', () => {
  it('aparece con ejercicios y menú de compartir disponible', async () => {
    Sharing.isAvailableAsync.mockResolvedValueOnce(true);
    await render(<EntrenamientosView entrenamientos={ENTRENOS} diasConActividad={[]} />);
    await esperar();
    await fireEvent.press(screen.getByRole('link', { name: NOMBRE_ACCION }));
    expect(await screen.findByText('Compartir entreno')).toBeTruthy();
  });

  it('no aparece sin ejercicios', async () => {
    Sharing.isAvailableAsync.mockResolvedValueOnce(true);
    await render(<EntrenamientosView entrenamientos={[]} diasConActividad={[]} />);
    await esperar();
    expect(screen.queryByRole('link', { name: NOMBRE_ACCION })).toBeNull();
  });

  it('no aparece si el sistema no puede compartir o falla la comprobación', async () => {
    Sharing.isAvailableAsync.mockRejectedValueOnce(new Error('x'));
    await render(<EntrenamientosView entrenamientos={ENTRENOS} diasConActividad={[]} />);
    await esperar();
    expect(screen.queryByRole('link', { name: NOMBRE_ACCION })).toBeNull();
  });

  it('no aparece en la web', async () => {
    Platform.OS = 'web';
    Sharing.isAvailableAsync.mockResolvedValueOnce(true);
    await render(<EntrenamientosView entrenamientos={ENTRENOS} diasConActividad={[]} />);
    await esperar();
    expect(screen.queryByRole('link', { name: NOMBRE_ACCION })).toBeNull();
  });
});

describe('modal de compartir', () => {
  const resumen = resumenParaCompartir({ registros: ENTRENOS, idsRecord: new Set(['a']), racha: 3 });
  const montar = () => render(<ModalCompartirEntreno visible fecha="2026-11-28" resumen={resumen} onCerrar={jest.fn()} />);

  it('captura la tarjeta y la comparte como PNG', async () => {
    await montar();
    await fireEvent.press(screen.getByRole('button', { name: 'Compartir imagen del entreno' }));
    await esperar();
    expect(captureRef).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ format: 'png', width: 1080, height: 1350 }));
    expect(Sharing.shareAsync).toHaveBeenCalledWith('file://captura.png', expect.objectContaining({ mimeType: 'image/png' }));
    expect(screen.queryByText(AVISO_ERROR_COMPARTIR)).toBeNull();
  });

  it('un fallo al capturar muestra el aviso', async () => {
    captureRef.mockRejectedValueOnce(new Error('falló'));
    await montar();
    await fireEvent.press(screen.getByRole('button', { name: 'Compartir imagen del entreno' }));
    expect(await screen.findByText(AVISO_ERROR_COMPARTIR)).toBeTruthy();
  });

  it('la tarjeta muestra el entreno y nada del perfil (CA-3)', async () => {
    await montar();
    const etiqueta = screen.getByRole('image').props.accessibilityLabel;
    expect(etiqueta).toContain('Sábado, 28 de noviembre de 2026');
    expect(etiqueta).toContain('Press banca: 100 kilos × 5, récord');
    expect(etiqueta).toContain('Racha de 3 días');
    expect(screen.getByText('100 kg × 5')).toBeTruthy();
    // La tarjeta no recibe el perfil: ni nombre, ni peso corporal, ni fecha de nacimiento.
    const textos = screen.toJSON() ? JSON.stringify(screen.toJSON()) : '';
    expect(textos).not.toMatch(/pesoKgActual|fechaNacimiento|kg corporal/);
  });
});
