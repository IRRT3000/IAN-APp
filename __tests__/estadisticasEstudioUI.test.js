/**
 * Tarjeta «Estadísticas» de Estudio (Spec 033, CA-3).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import React from 'react';
import { render, screen } from '@testing-library/react-native';
import EstadisticasEstudioCard from '../src/components/EstadisticasEstudioCard';

const HOY = '2026-11-28'; // sábado; la semana empieza el lunes 23
const MATERIAS = { m1: 'Matemáticas', m2: 'Historia', m3: 'Inglés', m4: 'Física', m5: 'Química', m6: 'Arte' };
const obtenerMateriaPorId = (id) =>
  MATERIAS[id] ? { id, nombre: MATERIAS[id] } : { id, nombre: 'Sin materia', categoria: 'Personal' };
const s = (fecha, minutos, materiaId = 'm1') => ({ id: `${fecha}-${minutos}-${materiaId}`, fecha, minutos, materiaId });

const montar = (sesiones) =>
  render(<EstadisticasEstudioCard sesiones={sesiones} obtenerMateriaPorId={obtenerMateriaPorId} fechaHoy={HOY} />);

describe('EstadisticasEstudioCard', () => {
  it('muestra cifras, gráfica y materias con sus etiquetas accesibles', async () => {
    await montar([
      s(HOY, 120, 'm1'),
      s('2026-11-27', 80, 'm2'),
      s('2026-11-26', 30, 'm1'),
      s('2026-11-16', 300, 'huerfana'),
    ]);
    expect(screen.getByLabelText('Esta semana: 3 horas 50 minutos')).toBeTruthy();
    expect(screen.getByLabelText('Racha: 3 días seguidos. Mejor racha: 3 días')).toBeTruthy();
    // 530 minutos en 8 semanas: media 66.
    expect(screen.getByLabelText('Media: 1 hora 6 minutos por semana')).toBeTruthy();
    expect(screen.getByRole('image').props.accessibilityLabel).toBe(
      'Estudio por semana en las últimas 8 semanas: esta semana 3 horas 50 minutos, la mejor 5 horas'
    );
    expect(screen.getByLabelText('Sin materia: 5 horas, 1 sesión')).toBeTruthy();
    expect(screen.getByLabelText('Matemáticas: 2 horas 30 minutos, 2 sesiones')).toBeTruthy();
    expect(screen.getByLabelText('Historia: 1 hora 20 minutos, 1 sesión')).toBeTruthy();
    expect(screen.queryAllByTestId(/^barra-semana-/)).toHaveLength(0);
    expect(screen.getAllByTestId(/^barra-semana-/, { includeHiddenElements: true })).toHaveLength(8);
  });

  it('plural de un día y nota con más de 5 materias', async () => {
    await montar(['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'x'].map((m, i) => s(HOY, 10 + i, m)));
    expect(screen.getByLabelText('Racha: 1 día seguido. Mejor racha: 1 día')).toBeTruthy();
    expect(screen.getByText('y 2 materias más')).toBeTruthy();
  });

  it('aparece aunque hoy no haya sesiones y desaparece sin sesiones válidas', async () => {
    await montar([s('2026-11-20', 45)]);
    expect(screen.getByText('ESTADÍSTICAS')).toBeTruthy();
    expect(screen.getByLabelText('Racha: 0 días seguidos. Mejor racha: 1 día')).toBeTruthy();
    screen.unmount();
    await montar([s(HOY, 0), s('2026-12-01', 30)]);
    expect(screen.queryByText('ESTADÍSTICAS')).toBeNull();
  });

  it('no usa accessibilityState', () => {
    const codigo = fs.readFileSync('src/components/EstadisticasEstudioCard.jsx', 'utf8');
    expect(codigo).not.toMatch(/accessibilityState/);
  });
});
