/**
 * Spec 077: el mapa de calor cuenta entreno, comida, agua y estudio (CA-2, CA-3 y CA-4).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, renderHook, screen } from '@testing-library/react-native';
import DaySummaryModal from '../src/components/heatmap/DaySummaryModal';
import {
  STORAGE_KEY,
  STORAGE_KEY_AGUA,
  STORAGE_KEY_COMIDAS,
  guardarMetaNutricion,
  obtenerResumenAnualHabitos,
  sumarAgua,
} from '../src/services/storage';
import { claveSesionesDeMes } from '../src/services/estudioStorage';
import { guardarMetaAgua } from '../src/services/preferenciaMetaAgua';
import { avisarCambioHabitos, suscribirCambioHabitos } from '../src/utils/avisoHabitos';
import { useRefrescoHabitos } from '../src/utils/useRefrescoHabitos';

const sesion = (fecha, minutos) => ({ id: `s-${fecha}-${minutos}`, fecha, minutos, materiaId: 'm1', creadaEn: 1 });

const sembrar = async ({ agua = {}, sesiones = [], entrenos = [], comidas = [] } = {}) => {
  await AsyncStorage.setItem(STORAGE_KEY_AGUA, JSON.stringify(agua));
  const porMes = {};
  sesiones.forEach((s) => {
    const clave = claveSesionesDeMes(s.fecha);
    porMes[clave] = [...(porMes[clave] || []), s];
  });
  await Promise.all(Object.entries(porMes).map(([k, v]) => AsyncStorage.setItem(k, JSON.stringify(v))));
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(entrenos));
  await AsyncStorage.setItem(STORAGE_KEY_COMIDAS, JSON.stringify(comidas));
};

beforeEach(async () => {
  await AsyncStorage.clear();
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('CA-2: obtenerResumenAnualHabitos', () => {
  test('agua y estudio cuentan desde su primer registro; antes se mide con menos áreas', async () => {
    await sembrar({
      agua: { '2026-03-10': 1000, '2026-03-12': 2000 },
      sesiones: [sesion('2026-03-11', 30), sesion('2026-03-11', 15), sesion('2025-06-01', 0)],
    });
    const r = await obtenerResumenAnualHabitos(2026, { metaAgua: 2000, metaKcal: 2000 });

    // Solo agua, antes del primer estudio: entreno, comida y agua (0,5 / 3).
    expect(r['2026-03-10']).toMatchObject({ aguaMl: 1000, areas: { agua: 0.5, estudio: null } });
    expect(r['2026-03-10'].score).toBe(0.17);
    // Solo estudio: dos sesiones suman minutos.
    expect(r['2026-03-11']).toMatchObject({ minutosEstudio: 45, sesionesEstudioCount: 2, areas: { agua: 0, estudio: 1 } });
    expect(r['2026-03-11'].score).toBe(0.25);
    expect(r['2026-03-12'].areas).toMatchObject({ agua: 1, estudio: 0 });
    // Una sesión de 0 minutos no crea el día.
    expect(r['2025-06-01']).toBeUndefined();
  });

  test('un entreno anterior a la primera agua se mide sin el agua', async () => {
    await sembrar({
      agua: { '2026-06-01': 2000 },
      entrenos: [
        { id: 'e1', fecha: '2026-05-31', ejercicio: 'Press', series: 3, repeticiones: 8, peso: 60 },
        { id: 'e2', fecha: '2026-06-02', ejercicio: 'Press', series: 3, repeticiones: 8, peso: 60 },
      ],
    });
    const r = await obtenerResumenAnualHabitos(2026, { metaAgua: 2000 });
    expect(r['2026-05-31']).toMatchObject({ areas: { agua: null }, score: 0.5 });
    expect(r['2026-06-02']).toMatchObject({ areas: { agua: 0 }, score: 0.33 });
  });

  test('sin agua ni estudio en el historial, entreno y comida siguen al 50 %', async () => {
    await sembrar({ entrenos: [{ id: 'e1', fecha: '2026-04-02', ejercicio: 'Press', series: 3, repeticiones: 8, peso: 60 }] });
    const r = await obtenerResumenAnualHabitos(2026, { metaAgua: 2000 });
    expect(r['2026-04-02']).toMatchObject({ hasWorkout: true, score: 0.5, nivelColor: 2 });
  });

  test('usa la meta de kcal que recibe y deja fuera las fechas de otro año', async () => {
    await sembrar({
      comidas: [{ id: 'c1', fecha: '2026-05-05', calorias: 1800, nombre: 'Comida' }],
      agua: { '2025-05-05': 2000 },
      sesiones: [sesion('2027-01-01', 20)],
    });
    const r = await obtenerResumenAnualHabitos(2026, { metaAgua: 2000, metaKcal: 2000 });
    expect(r['2026-05-05'].areas.comida).toBe(1);
    expect(Object.keys(r).every((f) => f.startsWith('2026-'))).toBe(true);
    const sinMeta = await obtenerResumenAnualHabitos(2026, { metaAgua: 2000 });
    expect(sinMeta['2026-05-05'].areas.comida).toBeCloseTo(1 / 3);
  });
});

describe('CA-3: resumen del día', () => {
  const montar = (resumen) =>
    render(<DaySummaryModal visible fechaStr="2026-03-12" fechaHoy="2026-11-28" resumen={resumen} onClose={jest.fn()} />);

  test('las áreas con sus textos y lo que aporta cada una', async () => {
    await montar({
      hasWorkout: true,
      entrenamientos: [{}, {}, {}],
      comidasCount: 2,
      calorias: 1800,
      aguaMl: 1500,
      metaAgua: 3000,
      minutosEstudio: 45,
      areas: { entreno: 1, comida: 1, agua: 0.5, estudio: 1 },
      score: 0.88,
      nivelColor: 3,
    });
    expect(screen.getByText('Día completo')).toBeTruthy();
    expect(screen.getByLabelText('Entreno: 3 ejercicios, aporta 25 %')).toBeTruthy();
    expect(screen.getByLabelText('Comida: 2 de 3 comidas · 1800 kcal, aporta 25 %')).toBeTruthy();
    expect(screen.getByLabelText('Agua: 1,5 L de 3 L, aporta 13 %')).toBeTruthy();
    expect(screen.getByLabelText('Estudio: 45 min, aporta 25 %')).toBeTruthy();
  });

  test('un día vacío posterior al corte muestra agua y estudio a +0 %', async () => {
    const contexto = { primeraFechaAgua: '2026-03-01', primeraFechaEstudio: '2026-04-01', metaAgua: 3000, metaKcal: null };
    await render(
      <DaySummaryModal visible fechaStr="2026-03-12" fechaHoy="2026-11-28" resumen={null} contextoHabitos={contexto} onClose={jest.fn()} />
    );
    expect(screen.getByLabelText('Agua: Sin agua, aporta 0 %')).toBeTruthy();
    // El estudio empieza a contar en abril.
    expect(screen.getByLabelText('Estudio: Sin estudio, aún no cuenta')).toBeTruthy();
  });

  test('un área que aún no cuenta lo dice y no muestra porcentaje', async () => {
    await montar({ isRestDay: true, areas: { entreno: 1, comida: 0, agua: null, estudio: null }, score: 0.5, nivelColor: 2 });
    expect(screen.getByLabelText('Entreno: Día de descanso, aporta 50 %')).toBeTruthy();
    expect(screen.getByLabelText('Agua: Sin agua, aún no cuenta')).toBeTruthy();
    expect(screen.getAllByText('Aún no cuenta')).toHaveLength(4); // Spec 090: agua, estudio, ánimo y sueño.
  });
});

describe('CA-4: el mapa se actualiza al momento', () => {
  test('sumarAgua, guardarMetaAgua y guardarMetaNutricion avisan tras guardar', async () => {
    const oyente = jest.fn();
    const quitar = suscribirCambioHabitos(oyente);
    await sumarAgua('2026-11-28', 250);
    await guardarMetaAgua(2500);
    await guardarMetaNutricion({ modo: 'auto' });
    expect(oyente).toHaveBeenCalledTimes(3);
    quitar();
  });

  test('si falla la escritura no avisa', async () => {
    const oyente = jest.fn();
    const quitar = suscribirCambioHabitos(oyente);
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disco'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(sumarAgua('2026-11-28', 250)).rejects.toThrow('disco');
    expect(oyente).not.toHaveBeenCalled();
    quitar();
  });

  test('useRefrescoHabitos refresca con cada aviso y se desuscribe al desmontar', async () => {
    const refrescar = jest.fn().mockResolvedValue();
    const { unmount } = await renderHook(() => useRefrescoHabitos(refrescar));
    await act(async () => {
      avisarCambioHabitos();
    });
    expect(refrescar).toHaveBeenCalledTimes(1);
    await unmount();
    await act(async () => {
      avisarCambioHabitos();
    });
    expect(refrescar).toHaveBeenCalledTimes(1);
  });

  test('un oyente que falla no rompe a los demás', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const bueno = jest.fn();
    const q1 = suscribirCambioHabitos(() => {
      throw new Error('x');
    });
    const q2 = suscribirCambioHabitos(bueno);
    avisarCambioHabitos();
    expect(bueno).toHaveBeenCalled();
    q1();
    q2();
  });
});

describe('cargarMetasMapaCalor', () => {
  const { cargarMetasMapaCalor } = require('../src/services/metasMapaCalor');
  const storage = require('../src/services/storage');
  const PERFIL = {
    nombre: 'Ian', alturaCm: 180, pesoKgActual: 80, pesoKgBase: 80, sexo: 'Hombre', objetivo: 'Mantenimiento',
    fechaNacimiento: '1996-01-01', diasEntrenoSemana: 4, nivelActividad: 'ligera', onboardingCompletado: true,
  };

  test('sin perfil completo ni meta propia: sin meta de kcal y agua a 2 L', async () => {
    await expect(cargarMetasMapaCalor()).resolves.toEqual({ metaKcal: null, metaAgua: 2000 });
  });

  test('con meta propia de agua la usa aunque falte el perfil', async () => {
    await guardarMetaAgua(3500);
    expect((await cargarMetasMapaCalor()).metaAgua).toBe(3500);
  });

  test('con perfil completo usa las metas automáticas', async () => {
    jest.spyOn(storage, 'cargarPerfilUsuario').mockResolvedValue(PERFIL);
    const metas = await cargarMetasMapaCalor();
    expect(metas.metaKcal).toBeGreaterThan(0);
    expect(metas.metaAgua).toBe(2500);
  });

  test('si falla la lectura devuelve los valores por defecto', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(storage, 'cargarPerfilUsuario').mockRejectedValue(new Error('disco'));
    await expect(cargarMetasMapaCalor()).resolves.toEqual({ metaKcal: null, metaAgua: 2000 });
  });
});
