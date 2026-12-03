/**
 * Spec 270 (CA-1 y CA-2): la tarjeta del consejo no repite el botón de la tarjeta «Siguiente acción».
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import MenuBienvenida from '../src/components/MenuBienvenida';
import TarjetaConsejoDelDia from '../src/components/inicio/TarjetaConsejoDelDia';
import { obtenerFechaLocal } from '../src/services/storage';
import * as hook from '../src/utils/useConsejoDelDia';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as moduloSiguiente from '../src/utils/siguienteAccion';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const AGUA = { name: '+ 250 ml: sumar un vaso de agua' };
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
const SUGERENCIA_AGUA = {
  id: 'agua',
  texto: 'Te faltan 1 L de agua hoy.',
  accion: { id: 'agua', texto: '+ 250 ml', icono: 'droplet' },
};

afterEach(() => {
  jest.restoreAllMocks();
});

describe('TarjetaConsejoDelDia sola', () => {
  const montarTarjeta = (props) =>
    render(
      <TarjetaConsejoDelDia fechaHoy={obtenerFechaLocal()} manejadores={{ comida: jest.fn() }} {...props} />
    );

  test('CA-1: con la misma acción encima, no pinta su botón y el consejo se sigue viendo', async () => {
    await montarTarjeta({ consejo: consejoCon('agua'), accionVecina: '+ 250 ml' });
    expect(screen.queryByRole('button', AGUA)).toBeNull();
    expect(screen.getByText('Texto del consejo.')).toBeTruthy();
  });

  test('CA-2: con otra acción encima o sin ella, el botón se ve', async () => {
    await montarTarjeta({ consejo: consejoCon('comida'), accionVecina: '+ 250 ml' });
    expect(screen.getByRole('button', { name: 'Registrar comida' })).toBeTruthy();
    // Sin la tarjeta «Siguiente acción» (sin `datosCargados`), Inicio pasa `accionVecina` null. Inicio sin datos
    // cargados tampoco pinta el consejo, así que ese caso solo se prueba aquí.
    await montarTarjeta({ consejo: consejoCon('agua') });
    expect(screen.getByRole('button', AGUA)).toBeTruthy();
  });
});

describe('Inicio', () => {
  const montar = async (props = {}) => {
    const h = { onIrANutricion: jest.fn(), onIrAEstudio: jest.fn(), onIrAFitnessTracker: jest.fn(), onRegistrar: jest.fn() };
    await render(
      <MenuBienvenida fechaHoy={obtenerFechaLocal()} entrenamientos={[]} resumenAnual={{}} perfilUsuario={PERFIL} datosCargados {...h} {...props} />
    );
    await act(async () => {});
  };
  const conConsejo = (accion) =>
    jest.spyOn(hook, 'useEstadoConsejoDelDia').mockReturnValue({
      consejo: consejoCon(accion),
      cargando: false,
      sinConexion: false,
      vacio: false,
    });

  beforeEach(async () => {
    await AsyncStorage.clear();
    // Con el check-in de hoy guardado, la tarjeta del día es el consejo (Spec 263, CA-4).
    await AsyncStorage.setItem(
      '@fitness_tracker_checkin_v1',
      JSON.stringify({ [obtenerFechaLocal()]: { animo: 4, suenoHoras: 7 } })
    );
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('clave-de-prueba');
    jest.spyOn(moduloSiguiente, 'siguienteAccion').mockReturnValue(SUGERENCIA_AGUA);
  });

  test('CA-1: siguiente acción y consejo de agua dejan un solo «+ 250 ml»', async () => {
    conConsejo('agua');
    await montar();
    expect(screen.getAllByRole('button', AGUA)).toHaveLength(1);
    expect(screen.getByText('Texto del consejo.')).toBeTruthy();
  });

  test('CA-2: con el consejo de comida se ven los dos botones', async () => {
    conConsejo('comida');
    await montar();
    expect(screen.getAllByRole('button', AGUA)).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Registrar comida' })).toBeTruthy();
  });
});
