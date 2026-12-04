/**
 * Estudio en semanas anteriores (Spec 098, CA-7 a CA-9).
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import EstudioConCrono from '../test-utils/EstudioConCrono';
import EstadisticasEstudioCard from '../src/components/EstadisticasEstudioCard';
import { claveSesionesDeMes, STORAGE_KEY_MATERIAS } from '../src/services/estudioStorage';
import { obtenerFechaLocal } from '../src/services/storage';
import { validarSesionEstudio } from '../src/utils/validacionEstudio';
import { sumarDias } from '../src/utils/tendenciaPeso';
import { etiquetaFecha, etiquetaFechaConAnioSiOtro } from '../src/utils/etiquetasFecha';
import { usarMiercoles } from '../test-utils/relojFijo';

jest.mock('../src/components/GestionMateriasModal', () => () => null);
jest.mock('../src/components/DetalleSesionEstudioModal', () => () => null);

const MATERIAS = [{ id: 'm1', nombre: 'Historia', categoria: 'Escuela', color: '#fff' }];

beforeEach(async () => {
  await AsyncStorage.clear();
  // Spec 135 (D1): la materia se valida con la lista guardada, no con la que se pasa.
  await AsyncStorage.setItem(STORAGE_KEY_MATERIAS, JSON.stringify(MATERIAS));
});

function Envoltorio() {
  const [sesiones, setSesiones] = useState([]);
  return (
    <EstudioConCrono
      sesionesExternas={sesiones}
      materiasExternas={MATERIAS}
      datosCargados
      onSesionesActualizadas={(f) => setSesiones((prev) => (typeof f === 'function' ? f(prev) : f))}
      onMateriasActualizadas={jest.fn()}
    />
  );
}

describe('CA-7: registrar una sesión de hace 8 días', () => {
  // Spec 141: reloj fijo (solo `Date`) en miércoles 2/12/2026: hace 8 días es el martes 24/11, de la semana anterior.
  usarMiercoles();

  it('se guarda con esa fecha y en su clave mensual', async () => {
    const hoy = obtenerFechaLocal();
    const hace8 = sumarDias(hoy, -8);
    const legible = etiquetaFecha(hace8, { conAnio: false });
    await render(<Envoltorio />);
    await act(async () => {});

    await fireEvent.press(screen.getByRole('button', { name: 'Semana anterior' }));
    await fireEvent.press(screen.getByRole('radio', { name: new RegExp(`^${legible}`) }));
    expect(screen.getByText(`Viendo el ${legible}`)).toBeTruthy();
    expect(screen.getByText('Puedes añadir o corregir sesiones de este día.')).toBeTruthy();

    // Spec 100 (ajuste de la 098): con el año si hace 8 días cae en el año anterior.
    const conAnio = etiquetaFechaConAnioSiOtro(hace8, hoy);
    await fireEvent.press(screen.getByRole('button', { name: `Nueva sesión de estudio el ${conAnio}` }));
    expect(screen.getByText(`Fecha: ${conAnio}`)).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: '45 minutos' }));
    await fireEvent.changeText(screen.getByLabelText('Tema estudiado'), 'Revolución francesa');
    await fireEvent.press(screen.getByRole('radio', { name: 'Comprensión: Bien' }));
    await fireEvent.changeText(screen.getByLabelText('Apuntes de la sesión'), 'Causas, etapas y consecuencias.');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar sesión de estudio' }));

    await waitFor(async () => {
      const guardadas = JSON.parse((await AsyncStorage.getItem(claveSesionesDeMes(hace8))) || '[]');
      expect(guardadas).toHaveLength(1);
      expect(guardadas[0]).toMatchObject({ fecha: hace8, minutos: 45 });
    });
  });

  it('hoy, el modal dice «Fecha: Hoy» y el botón conserva su nombre', async () => {
    await render(<Envoltorio />);
    await act(async () => {});
    await fireEvent.press(screen.getByRole('button', { name: 'Nueva sesión de estudio' }));
    expect(screen.getByText('Fecha: Hoy')).toBeTruthy();
  });
});

describe('CA-8: estadísticas de la semana elegida', () => {
  const HOY = '2026-11-29';
  const obtenerMateriaPorId = (id) => ({ id, nombre: 'Historia' });
  const s = (fecha, minutos) => ({ id: `${fecha}-${minutos}`, fecha, minutos, materiaId: 'm1' });

  it('con fechaReferencia en la semana del 16, la cifra y la última barra son de esa semana', async () => {
    await render(
      <EstadisticasEstudioCard
        sesiones={[s('2026-11-17', 60), s('2026-11-25', 30)]}
        obtenerMateriaPorId={obtenerMateriaPorId}
        fechaHoy={HOY}
        fechaReferencia="2026-11-18"
      />
    );
    expect(screen.getByLabelText('Semana del lunes 16 de noviembre: 1 hora')).toBeTruthy();
    expect(screen.getByText('Sem. del 16/11')).toBeTruthy();
    expect(screen.queryByText('Esta semana')).toBeNull();
    // Spec 107 (RF-9): solo cuenta la semana del 16 (la del primer registro); la del 25 queda fuera.
    // Spec 314 (CA-3): con una sola semana contada, la media repetiría la cifra y no se pinta.
    expect(screen.queryByText('Media semanal')).toBeNull();
    // «Últimos 30 días» sigue contando desde hoy (90 minutos).
    expect(screen.getByLabelText('Historia: 1 hora 30 minutos, 2 sesiones')).toBeTruthy();
    expect(screen.getByRole('image').props.accessibilityLabel).toMatch(/hasta la del lunes 16 de noviembre/);
  });

  it('con fechaReferencia en la semana actual es «ESTA SEMANA»', async () => {
    await render(
      <EstadisticasEstudioCard
        sesiones={[s('2026-11-25', 30)]}
        obtenerMateriaPorId={obtenerMateriaPorId}
        fechaHoy={HOY}
        fechaReferencia="2026-11-24"
      />
    );
    expect(screen.getByLabelText('Esta semana: 30 minutos')).toBeTruthy();
  });
});

describe('CA-9: sin futuro', () => {
  it('validarSesionEstudio rechaza mañana', () => {
    const hoy = '2026-11-29';
    const { errores } = validarSesionEstudio(
      {
        materiaId: 'm1',
        tema: 'Tema',
        comprension: 'Bien',
        minutos: 30,
        apuntes: 'Apuntes suficientes para validar.',
        fecha: '2026-11-30',
      },
      { fechaHoy: hoy, materiasExistentes: MATERIAS }
    );
    expect(errores.fecha).toBe('No se pueden registrar sesiones en fechas futuras.');
  });
});
