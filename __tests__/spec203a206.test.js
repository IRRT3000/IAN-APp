/** Specs 203 (Recientes exactos), 204 (primer entreno según experiencia) y 205 (peso del alta sin momento). */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import NutricionView from '../src/components/NutricionView';
import EntrenamientosView from '../src/components/EntrenamientosView';
import CambioFisicoView from '../src/components/CambioFisicoView';
import * as sonidos from '../src/services/sonidos';
import { STORAGE_KEY_COMIDAS, cargarComidas, obtenerFechaLocal } from '../src/services/storage';
import { comidasRecientes } from '../src/utils/comidasRecientes';
import { entrenaDesdeAntes, siguienteAccion } from '../src/utils/siguienteAccion';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);

const HOY = obtenerFechaLocal();
const haceDias = (n) => {
  const d = new Date();
  return obtenerFechaLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n));
};
const PERFIL = { sexo: 'Hombre', pesoKgActual: 80, alturaCm: 180, fechaNacimiento: '1996-01-01', objetivo: 'Mantenimiento', onboardingCompletado: true };

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('Spec 203', () => {
  test('comidasRecientes trae el tipo solo si es válido', () => {
    const r = comidasRecientes(
      [
        { nombre: 'Yogur', tipo: 'Snack', calorias: 150, fecha: haceDias(1) },
        { nombre: 'Pan', tipo: 'Merienda', calorias: 100, fecha: haceDias(1) },
      ],
      HOY
    );
    expect(r.find((p) => p.nombre === 'Yogur').tipo).toBe('Snack');
    expect(r.find((p) => p.nombre === 'Pan')).not.toHaveProperty('tipo');
  });

  test('repetir un Snack con P 15,5 abre en Snack y guarda 15,5; el chip une «kcal»', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_COMIDAS,
      JSON.stringify([{ id: 'y1', nombre: 'Yogur', tipo: 'Snack', calorias: 150, proteinas: 15.5, carbohidratos: 10.2, grasas: 3.4, fecha: haceDias(1), uriFoto: '' }])
    );
    await render(<NutricionView perfilUsuario={PERFIL} />);
    expect(await screen.findByText('Yogur · 150 kcal')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Añadir Yogur, 150 kilocalorías' }));
    expect(screen.getByRole('radio', { name: 'Momento del día: Snack', checked: true })).toBeTruthy();
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Añadir como Snack' }));
    });
    await waitFor(async () => expect((await cargarComidas()).filter((c) => c.fecha === HOY)).toHaveLength(1));
    const nueva = (await cargarComidas()).find((c) => c.fecha === HOY);
    expect(nueva).toMatchObject({ tipo: 'Snack', proteinas: 15.5, carbohidratos: 10.2, grasas: 3.4 });
  });
});

describe('Spec 204', () => {
  test('entrenaDesdeAntes: alta completa y 90 días o más', () => {
    expect(entrenaDesdeAntes({ onboardingCompletado: true, fechaInicioEntreno: '2026-01-01' }, '2026-04-01')).toBe(true);
    expect(entrenaDesdeAntes({ onboardingCompletado: true, fechaInicioEntreno: '2026-01-02' }, '2026-04-01')).toBe(false);
    expect(entrenaDesdeAntes({ onboardingCompletado: false, fechaInicioEntreno: '2020-01-01' }, '2026-04-01')).toBe(false);
    expect(entrenaDesdeAntes({ onboardingCompletado: true }, '2026-04-01')).toBe(false);
    expect(entrenaDesdeAntes(null, '2026-04-01')).toBe(false);
  });

  const BASE = { perfilCompleto: true, hayMeta: true, ejerciciosHoy: 0, totalEntrenos: 0, comidasHoy: 2 };
  test('quien ya entrenaba recibe «Registrar entreno»; el resto, la 176', () => {
    expect(siguienteAccion({ ...BASE, entrenaDesdeAntes: true }, 10)).toEqual({
      id: 'primer-registro',
      texto: 'Anota tu próximo entreno y verás tu progreso aquí.',
      accion: { id: 'entreno', texto: 'Registrar entreno', icono: 'activity' },
    });
    expect(siguienteAccion({ ...BASE, entrenaDesdeAntes: false }, 10).id).toBe('primer-entreno');
    expect(siguienteAccion({ ...BASE }, 10).id).toBe('primer-entreno');
  });

  test('Entrenos vacío: sin «Ver planes en casa» para quien ya entrenaba; con fecha reciente, sí', async () => {
    await render(
      <EntrenamientosView entrenamientos={[]} onEntrenamientosActualizados={jest.fn()} perfilUsuario={{ onboardingCompletado: true, fechaInicioEntreno: haceDias(400) }} />
    );
    expect(await screen.findByText('Aún no hay ejercicios hoy.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Ver planes en casa/ })).toBeNull();
    await screen.rerender(<></>);
    await render(
      <EntrenamientosView entrenamientos={[]} onEntrenamientosActualizados={jest.fn()} perfilUsuario={{ onboardingCompletado: true, fechaInicioEntreno: haceDias(10) }} />
    );
    expect(await screen.findByRole('button', { name: /Ver planes en casa/ })).toBeTruthy();
  });
});

describe('Spec 205', () => {
  test('un peso sin momento muestra solo la hora', async () => {
    const PERFIL_F = { ...PERFIL, nombre: 'P', pesoKgBase: 80, fechaInicioEntreno: '2024-02-01' };
    await render(
      <CambioFisicoView
        cambiosExternos={[
          { id: 'p1', fecha: HOY, creadoEn: 1, hora12h: '08:57', momentoDia: '', pesoKg: 79.6, soloPeso: true, urisFotos: [], cantidadFotos: 0 },
        ]}
        entrenamientosHoy={[]}
        comidasHoy={[]}
        perfilExterno={PERFIL_F}
        perfilUsuario={PERFIL_F}
        onCambioFisicoActualizado={jest.fn()}
        onPerfilActualizado={jest.fn()}
      />
    );
    await act(async () => {});
    const textos = screen.queryAllByText(/08:57/);
    expect(textos.length).toBeGreaterThan(0);
    textos.forEach((t) => expect(String(t.props.children)).not.toMatch(/·\s*$/));
  });
});
