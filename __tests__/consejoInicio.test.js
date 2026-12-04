/**
 * Spec 079 (CA-4): la tarjeta «Consejo del día» dentro de Inicio, con el hook simulado.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import MenuBienvenida from '../src/components/MenuBienvenida';
import { obtenerFechaLocal } from '../src/services/storage';
import * as hook from '../src/utils/useConsejoDelDia';
import * as apiKeyStorage from '../src/services/apiKeyStorage';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const PERFIL = {
  nombre: 'Ian',
  alturaCm: 180,
  pesoKgActual: 80,
  pesoKgBase: 80,
  sexo: 'Hombre',
  objetivo: 'Mantenimiento',
  fechaNacimiento: '1996-01-01',
  diasEntrenoSemana: 4,
  nivelActividad: 'ligera',
  onboardingCompletado: true,
};
const consejoCon = (accion) => ({ titulo: 'Título', consejo: 'Texto del consejo.', area: 'agua', accion });

const montar = async (props = {}) => {
  const h = { onIrANutricion: jest.fn(), onIrAEstudio: jest.fn(), onIrAFitnessTracker: jest.fn(), onRegistrar: jest.fn() };
  await render(
    <MenuBienvenida fechaHoy={obtenerFechaLocal()} entrenamientos={[]} resumenAnual={{}} perfilUsuario={PERFIL} datosCargados {...h} {...props} />
  );
  await act(async () => {});
  return h;
};

beforeEach(async () => {
  await AsyncStorage.clear();
  // Spec 115 (B2): el consejo es el flujo con clave (falsa; el hook está simulado). Sin clave sale otra tarjeta.
  jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('clave-de-prueba');
});
afterEach(() => {
  jest.restoreAllMocks();
});

const SIN_CONSEJO = { consejo: null, cargando: false, sinConexion: false, vacio: true };
const guardarCheckinHoy = () =>
  AsyncStorage.setItem('@fitness_tracker_checkin_v1', JSON.stringify({ [obtenerFechaLocal()]: { animo: 4, suenoHoras: 7 } }));

test('sin consejo, Inicio no muestra la tarjeta', async () => {
  jest.spyOn(hook, 'useEstadoConsejoDelDia').mockReturnValue(SIN_CONSEJO);
  await montar();
  expect(screen.queryByText('Consejo del día')).toBeNull();
});

test('se habilita solo con los datos cargados', async () => {
  // Spec 263 (CA-4): con el check-in registrado, la tarjeta del día es el consejo.
  await guardarCheckinHoy();
  const espia = jest.spyOn(hook, 'useEstadoConsejoDelDia').mockReturnValue({ ...SIN_CONSEJO, vacio: false });
  await montar({ datosCargados: false });
  expect(espia.mock.calls.every(([args]) => args.habilitado === false)).toBe(true);
  await montar({ datosCargados: true });
  expect(espia.mock.calls.some(([args]) => args.habilitado === true)).toBe(true);
});

test('comida y estudio van por onRegistrar; sin él, a su pestaña', async () => {
  // Spec 158: con el check-in de hoy ya registrado, la tarjeta del día es el consejo (el check-in pendiente gana).
  await guardarCheckinHoy();
  const espia = jest.spyOn(hook, 'useEstadoConsejoDelDia').mockReturnValue({
    consejo: consejoCon('comida'),
    cargando: false,
    sinConexion: false,
    vacio: false,
  });
  const h = await montar();
  await fireEvent.press(screen.getByRole('button', { name: 'Registrar comida' }));
  expect(h.onRegistrar).toHaveBeenCalledWith('comida');

  espia.mockReturnValue({ consejo: consejoCon('estudio'), cargando: false, sinConexion: false, vacio: false });
  const h2 = await montar({ onRegistrar: undefined });
  await fireEvent.press(screen.getByRole('button', { name: 'Registrar estudio' }));
  expect(h2.onIrAEstudio).toHaveBeenCalled();
});

// Spec 263 (CA-4): el consejo solo se pide cuando es la tarjeta del día que se ve.
// Spec 301 (CA-1): el check-in pendiente ya no va delante; el consejo es la tarjeta del día y se habilita.
test('con el check-in pendiente, el consejo es la tarjeta del día y se habilita', async () => {
  const espia = jest.spyOn(hook, 'useEstadoConsejoDelDia').mockReturnValue({ ...SIN_CONSEJO, vacio: false });
  await montar();
  expect(espia.mock.calls.length).toBeGreaterThan(0);
  expect(espia.mock.calls.some(([args]) => args.habilitado === true)).toBe(true);
});
