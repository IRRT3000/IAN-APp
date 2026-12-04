/**
 * Spec 288: quitar texto repetido y de relleno.
 * CA-1 «de {meta} kcal» · CA-2 «de {meta} g» (sin meta, sin pie) · CA-3 «({n} días)» · CA-4 «Constancia»
 * CA-5 Estadísticas de Estudio sin «lun a dom» ni «por semana» · CA-6 Entrenos con 0 ejercicios dice solo la fecha.
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import NutricionView from '../src/components/NutricionView';
import EstadisticasEstudioCard from '../src/components/EstadisticasEstudioCard';
import { TITULO_CONSTANCIA } from '../src/components/inicio/TarjetaConstancia';
import * as sonidos from '../src/services/sonidos';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import { STORAGE_KEY_COMIDAS, STORAGE_KEY_META_NUTRICION } from '../src/services/storage';

const PERFIL = { sexo: 'Hombre', pesoKgActual: 80, alturaCm: 180, fechaNacimiento: '1996-01-01', objetivo: 'Mantenimiento' };
const comida = (id, fecha, calorias, proteinas, carbohidratos = 0, grasas = 0) => ({
  id,
  fecha,
  tipo: 'Comida',
  nombre: `Plato ${id}`,
  calorias,
  proteinas,
  carbohidratos,
  grasas,
  uriFoto: '',
});
const sembrar = (comidas) => AsyncStorage.setItem(STORAGE_KEY_COMIDAS, JSON.stringify(comidas));
const fijarMeta = () =>
  AsyncStorage.setItem(
    STORAGE_KEY_META_NUTRICION,
    JSON.stringify({ modo: 'manual', calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 })
  );
const montar = async (perfil = PERFIL) => {
  await render(<NutricionView perfilUsuario={perfil} />);
  await act(async () => {});
};

describe('Nutrición (CA-1, CA-2, CA-3)', () => {
  beforeEach(async () => {
    // Solo se finge la fecha (miércoles 25/11/2026); los temporizadores siguen siendo reales.
    jest.useFakeTimers({
      doNotFake: [
        'nextTick',
        'setImmediate',
        'clearImmediate',
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'queueMicrotask',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'requestIdleCallback',
        'cancelIdleCallback',
        'hrtime',
        'performance',
      ],
    });
    jest.setSystemTime(new Date(2026, 10, 25, 12, 0, 0));
    await AsyncStorage.clear();
    jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(null);
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('CA-1 y CA-2: «de {meta} kcal» y «de {meta} g», sin «{total} / {meta}»; etiquetas accesibles intactas', async () => {
    await fijarMeta();
    await sembrar([comida('a', '2026-11-25', 500, 40, 30, 10)]);
    await montar();
    // Spec 293 (CA-1 y CA-2): «de N kcal» pasa a «Comiste X de N» y los macros a una línea «40/150».
    expect(screen.getByText('Comiste 500 de 2000')).toBeTruthy();
    expect(screen.queryByText('500 / 2000 kcal')).toBeNull();
    // Spec 302 (CA-6): las columnas se leen con la etiqueta del contenedor, así que su texto va oculto.
    expect(screen.getByText('40/150', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('30/200', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('10/60', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText(/^\d+(,\d+)? \/ \d+ g$/, { includeHiddenElements: true })).toBeNull();
    expect(screen.getByLabelText(/^Proteína 40 de 150 g/)).toBeTruthy();
  });

  it('CA-2: sin meta no hay texto de pie en los macros', async () => {
    await sembrar([comida('a', '2026-11-25', 500, 40, 30, 10)]);
    await montar({});
    expect(screen.getByText('Sin meta de calorías')).toBeTruthy();
    // Spec 293 (CA-2): sin meta, solo los gramos («Proteína 40 g»), sin «de N g».
    // Spec 302 (CA-6): las columnas se leen con la etiqueta del contenedor, así que su texto va oculto.
    expect(screen.getByText('40 g', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText(/^de \d+ g$/, { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByText(/\d+\/\d+/, { includeHiddenElements: true })).toBeNull();
    expect(screen.getByLabelText('Proteína 40 g, Carbos 30 g, Grasa 10 g')).toBeTruthy();
  });

  it('CA-3: la media semanal termina en «({n} días)»', async () => {
    await fijarMeta();
    await sembrar([comida('a', '2026-11-23', 1800, 120), comida('b', '2026-11-24', 2400, 120)]);
    await montar();
    expect(screen.getByText('Media de esta semana: 2100 kcal y 120 g de proteína (2 días)')).toBeTruthy();
    expect(screen.queryByText(/días completos/)).toBeNull();
  });
});

describe('Inicio (CA-4)', () => {
  it('el título de la constancia es «Constancia»', () => {
    expect(TITULO_CONSTANCIA).toBe('Constancia');
  });
});

describe('Estudio (CA-5)', () => {
  it('sin «lun a dom» ni «por semana»; «Media semanal» y la etiqueta accesible completa', async () => {
    await render(
      <EstadisticasEstudioCard
        sesiones={[{ id: 's1', fecha: '2026-11-28', minutos: 60, materiaId: 'm1' }]}
        obtenerMateriaPorId={(id) => ({ id, nombre: 'Matemáticas' })}
        fechaHoy="2026-11-28"
      />
    );
    expect(screen.queryByText('lun a dom')).toBeNull();
    expect(screen.queryByText('por semana')).toBeNull();
    // Spec 314 (CA-3): con una sola semana de datos no hay «Media semanal».
    expect(screen.queryByText('Media semanal')).toBeNull();
  });

  it('con dos semanas de datos, «Media semanal» y la etiqueta accesible completa', async () => {
    await render(
      <EstadisticasEstudioCard
        sesiones={[
          { id: 's0', fecha: '2026-11-18', minutos: 60, materiaId: 'm1' },
          { id: 's1', fecha: '2026-11-28', minutos: 60, materiaId: 'm1' },
        ]}
        obtenerMateriaPorId={(id) => ({ id, nombre: 'Matemáticas' })}
        fechaHoy="2026-11-28"
      />
    );
    expect(screen.getByText('Media semanal')).toBeTruthy();
    expect(screen.getByLabelText('Media: 1 hora por semana')).toBeTruthy();
  });
});

describe('Entrenos (CA-6)', () => {
  it('con 0 ejercicios el encabezado es solo la fecha; con 1 o más añade el conteo', () => {
    const fuente = fs.readFileSync('src/components/EntrenamientosView.jsx', 'utf8');
    expect(fuente).toMatch(/entrenamientosFecha\.length === 0 \? '' : ` · \$\{textoEntrenoDia\(entrenamientosFecha\)\}`/);
  });
});
