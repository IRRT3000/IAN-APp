/**
 * Estudio v2 (Spec 043, CA-1).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import EstudioConCrono from '../test-utils/EstudioConCrono';
import { claveResumenDeFecha } from '../src/services/estudioStorage';
import { obtenerFechaLocal } from '../src/services/storage';
import { pulsarDiaEnTira } from '../test-utils/tiraSemana';

jest.mock('../src/components/SesionEstudioModal', () => () => null);
jest.mock('../src/components/GestionMateriasModal', () => () => null);
jest.mock('../src/components/DetalleSesionEstudioModal', () => () => null);

const HOY = obtenerFechaLocal();
const ayer = () => {
  const d = new Date();
  return obtenerFechaLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
};
const MATERIAS = [{ id: 'm1', nombre: 'Historia', categoria: 'Escuela' }];
const sesion = (id, fecha) => ({ id, fecha, materiaId: 'm1', minutos: 45, comprension: 'Bien', notas: '' });

const montar = async (props = {}) => {
  await render(
    <EstudioConCrono
      sesionesExternas={[]}
      materiasExternas={MATERIAS}
      datosCargados
      onSesionesActualizadas={jest.fn()}
      onMateriasActualizadas={jest.fn()}
      {...props}
    />
  );
  await act(async () => {});
};

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('CA-1: Estudio v2', () => {
  it('sin sesiones: encabezado, vacío, botón y sin resumen con IA', async () => {
    await montar();
    expect(screen.getByRole('header', { name: 'Estudio' })).toBeTruthy();
    expect(screen.getByText(/^[A-ZÁÉÍÓÚ][a-záéíóú]+, \d{1,2} de [a-z]+$/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Abrir gestión de materias' })).toBeTruthy();
    expect(screen.queryByText('HÁBITO DE APRENDIZAJE')).toBeNull();
    // Spec 054: el vacío dice qué hacer. Spec 055: sin botón propio (la acción ya está visible).
    // Spec 100: el vacío también menciona el cronómetro.
    expect(screen.getByText('Aún no hay sesiones hoy.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Registrar sesión' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Nueva sesión de estudio' })).toBeTruthy();
    // Spec 291 (CA-5): el resumen es la fila «Resumen de hoy».
    expect(screen.queryByText('Resumen de hoy')).toBeNull();
  });

  it('con una sesión hoy con apuntes aparece el resumen con IA', async () => {
    // Spec 317 (CA-2): sin apuntes la fila ya no sale; con apuntes, sí.
    await montar({ sesionesExternas: [{ ...sesion('s1', HOY), apuntes: 'Causas de la Revolución' }] });
    expect(screen.getByText('Resumen de hoy')).toBeTruthy();
  });

  it('día pasado: banner y vacío propio; un resumen guardado se ve aunque no haya sesiones', async () => {
    await AsyncStorage.setItem(
      claveResumenDeFecha(ayer()),
      JSON.stringify({ hora12h: '9:00 PM', resultado: { resumenSimple: 'Buen día de repaso.', veredicto: 7, minutosTotales: 45 } })
    );
    await montar();
    // Spec 141: la tira va de lunes a domingo; si ayer cae en la semana anterior, se cambia de semana.
    await pulsarDiaEnTira(ayer());
    await act(async () => {});
    expect(screen.getByText(/^Viendo el /)).toBeTruthy();
    expect(screen.getByText('Sin sesiones este día. Pulsa «Nueva sesión» para registrar una.')).toBeTruthy();
    expect(screen.getByText(/Buen día de repaso\./)).toBeTruthy();
  });
});
