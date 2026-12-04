/**
 * Spec 317: Estudio, la IA a la vista.
 * CA-1: «Con IA» va en la cabecera, antes de «Sesiones de hoy» (lo de «sin desplazar» en 360×740 se verifica a mano).
 * CA-2: hoy, «Resumen de hoy» solo sale con apuntes o con resumen guardado.
 * CA-4: con filtro de materia nada cambia; en días pasados el resumen guardado se ve.
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import EstudioConCrono from '../test-utils/EstudioConCrono';
import { claveResumenDeFecha } from '../src/services/estudioStorage';
import { usarMiercoles } from '../test-utils/relojFijo';
import { pulsarDiaEnTira } from '../test-utils/tiraSemana';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);
jest.mock('../src/components/SesionEstudioModal', () => () => null);
jest.mock('../src/components/GestionMateriasModal', () => () => null);
jest.mock('../src/components/DetalleSesionEstudioModal', () => () => null);

const HOY = '2026-12-02';
const AYER = '2026-12-01';
const MATERIAS = [
  { id: 'm1', nombre: 'Inglés', categoria: 'Personal', creadaEn: 1 },
  { id: 'm2', nombre: 'Física', categoria: 'Escuela', creadaEn: 2 },
];
const sesion = (id, materiaId, fecha, apuntes = '') => ({
  id, materiaId, fecha, minutos: 30, tema: `Tema ${id}`, comprension: 'Bien', apuntes, creadaEn: 1,
});
const TRES_SIN_APUNTES = [sesion('s1', 'm1', HOY), sesion('s2', 'm2', HOY), sesion('s3', 'm1', HOY)];

async function montar(sesiones) {
  await render(
    <EstudioConCrono
      sesionesExternas={sesiones}
      materiasExternas={MATERIAS}
      datosCargados
      metaEstudioMin={60}
      onCambiarMetaEstudio={jest.fn(() => Promise.resolve())}
    />
  );
  await act(async () => {});
}

/** Orden de aparición de los textos en el árbol renderizado. */
const textos = () => {
  const lista = [];
  const recorrer = (nodo) => {
    if (nodo == null) return;
    if (typeof nodo === 'string') {
      lista.push(nodo);
      return;
    }
    if (Array.isArray(nodo)) {
      nodo.forEach(recorrer);
      return;
    }
    (nodo.children || []).forEach(recorrer);
  };
  recorrer(screen.toJSON());
  return lista;
};

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('Spec 317', () => {
  usarMiercoles();

  test('CA-1: «Con IA» y «Resumen de hoy» quedan antes de «Sesiones de hoy»', async () => {
    await montar([...TRES_SIN_APUNTES.slice(0, 2), sesion('s3', 'm1', HOY, 'Phrasal verbs')]);
    const t = textos();
    const iConIA = t.indexOf('Con IA');
    const iSesiones = t.indexOf('Sesiones de hoy');
    const iResumen = t.indexOf('Resumen de hoy');
    expect(iConIA).toBeGreaterThanOrEqual(0);
    expect(iResumen).toBeGreaterThan(iConIA);
    expect(iSesiones).toBeGreaterThan(iResumen);
  });

  test('CA-1 y CA-5 (código): «Con IA» en ListHeaderComponent; «Estadísticas» en el pie', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'src/components/EstudioView.jsx'), 'utf8');
    const iCabecera = src.indexOf('ListHeaderComponent=');
    const iPie = src.indexOf('ListFooterComponent=');
    const iConIA = src.indexOf('<Seccion titulo="Con IA">');
    expect(iConIA).toBeGreaterThan(iCabecera);
    expect(iConIA).toBeLessThan(iPie);
    expect(src.indexOf('<EstadisticasEstudioCard')).toBeGreaterThan(iPie);
  });

  test('CA-2: sin apuntes hoy no sale la fila apagada; queda solo «Plan de repaso»', async () => {
    await montar(TRES_SIN_APUNTES);
    expect(screen.getByRole('header', { name: 'Con IA' })).toBeTruthy();
    expect(screen.queryByText('Resumen de hoy')).toBeNull();
    expect(screen.queryByTestId('boton-analizar-estudio')).toBeNull();
    expect(screen.getByTestId('boton-plan-repaso')).toBeTruthy();
  });

  test('CA-2: con apuntes hoy sale la fila «Resumen de hoy»', async () => {
    await montar([sesion('s1', 'm1', HOY, 'Present perfect')]);
    expect(screen.getByText('Resumen de hoy')).toBeTruthy();
    expect(screen.getByTestId('boton-analizar-estudio')).toBeTruthy();
  });

  test('CA-2: con resumen guardado hoy se ve aunque no haya apuntes', async () => {
    await AsyncStorage.setItem(
      claveResumenDeFecha(HOY),
      JSON.stringify({ hora12h: '9:00 PM', resultado: { resumenSimple: 'Buen día de repaso.', veredicto: 7, minutosTotales: 90 } })
    );
    await montar(TRES_SIN_APUNTES);
    expect(screen.getByText(/Buen día de repaso\./)).toBeTruthy();
  });

  test('CA-4: con filtro de materia no hay «Con IA»', async () => {
    await montar([sesion('s1', 'm1', HOY, 'Present perfect')]);
    await fireEvent.press(screen.getByRole('tab', { name: 'Filtrar por Inglés' }));
    await act(async () => {});
    expect(screen.queryByRole('header', { name: 'Con IA' })).toBeNull();
    expect(screen.queryByText('Resumen de hoy')).toBeNull();
  });

  test('CA-4: día pasado con resumen guardado se ve antes de las sesiones; sin resumen, nada', async () => {
    await AsyncStorage.setItem(
      claveResumenDeFecha(AYER),
      JSON.stringify({ hora12h: '9:00 PM', resultado: { resumenSimple: 'Ayer fue bien.', veredicto: 7, minutosTotales: 30 } })
    );
    await montar([sesion('s4', 'm2', AYER)]);
    await pulsarDiaEnTira(AYER);
    await act(async () => {});
    const t = textos();
    const iResumen = t.findIndex((x) => /Ayer fue bien\./.test(x));
    expect(iResumen).toBeGreaterThanOrEqual(0);
    expect(t.findIndex((x) => /^Sesiones del /.test(x))).toBeGreaterThan(iResumen);
    await screen.unmount();
    await AsyncStorage.clear();
    await montar([sesion('s4', 'm2', AYER, 'Fuerzas')]);
    await pulsarDiaEnTira(AYER);
    await act(async () => {});
    expect(screen.queryByText('Resumen de hoy')).toBeNull();
    expect(screen.queryByTestId('boton-analizar-estudio')).toBeNull();
  });
});
