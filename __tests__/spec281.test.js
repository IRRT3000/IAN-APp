/**
 * Spec 281: el consejo del día no desaparece y los textos de la IA de Inicio cuadran con tus datos.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { render, screen } from '@testing-library/react-native';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as gemini from '../src/services/gemini';
import {
  STORAGE_KEY_CONSEJO_DIARIO,
  __reiniciarConsejoParaTests,
  obtenerConsejoDelDia,
} from '../src/services/consejoDiario';
import {
  construirContextoConsejo,
  construirPromptConsejo,
  corregirTildesComunes,
  validarConsejo,
} from '../src/utils/consejoDiario';
import { datosResumenDia } from '../src/utils/resumenDia';
import { construirContextoResumenDia, construirPromptResumenDia } from '../src/utils/resumenDiaIA';
import TarjetaConsejoDelDia from '../src/components/inicio/TarjetaConsejoDelDia';

const CLAVE = 'CLAVE_DE_PRUEBA_1234567890abcdef';
const HOY = '2026-12-02';
const CONSEJO = { titulo: 'Agua antes de entrenar', consejo: 'Los días que entrenas bebes menos.', area: 'agua', accion: 'agua' };

const contextoConsejo = (extra = {}) =>
  construirContextoConsejo({
    fechaHoy: HOY,
    resumenAnual: { '2026-12-01': { hasWorkout: true, comidasCount: 2, calorias: 1800, aguaMl: 2000 } },
    hoy: { ejercicios: 0, kcal: 600, aguaMl: 0, minutosEstudio: 0 },
    metas: { kcal: 1600, agua: 2000, diasSemana: 4 },
    hora: 10,
    comidasHoy: 1,
    ...extra,
  });

beforeEach(async () => {
  await AsyncStorage.clear();
  __reiniciarConsejoParaTests();
  gemini.__reiniciarEstadoGeminiParaTests();
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('CA-1: agotada la renovación, se queda el consejo guardado', () => {
  test('con otra firma y renovaciones 3 (Spec 313) devuelve el guardado sin pedir ni escribir', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(CLAVE);
    const guardado = { fecha: HOY, franja: 'manana', consejo: CONSEJO, firma: 'firma-A', renovaciones: 3 };
    await AsyncStorage.setItem(STORAGE_KEY_CONSEJO_DIARIO, JSON.stringify(guardado));
    const pedir = jest.fn(async () => ({ consejo: { ...CONSEJO, titulo: 'Nuevo' } }));
    const c = contextoConsejo({ comidasHoy: 3 });
    expect(c.firmaHitos).not.toBe('firma-A');
    await expect(obtenerConsejoDelDia({ fechaHoy: HOY, franja: 'manana', contexto: c, pedir })).resolves.toEqual(CONSEJO);
    expect(pedir).not.toHaveBeenCalled();
    expect(JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_CONSEJO_DIARIO))).toEqual(guardado);
  });
});

describe('CA-2: un consejo de descanso no lleva botón', () => {
  test('descanso con acción semana: sin «Ver tu año»', async () => {
    const consejo = { titulo: 'Descansa', consejo: 'Prioriza tu descanso hoy.', area: 'descanso', accion: 'semana' };
    await render(<TarjetaConsejoDelDia consejo={consejo} fechaHoy={HOY} manejadores={{ semana: jest.fn() }} />);
    expect(screen.getByText('Prioriza tu descanso hoy.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Ver tu año' })).toBeNull();
  });

  test('otra área sigue con su botón', async () => {
    const consejo = { titulo: 'Come bien', consejo: 'Anota tu almuerzo.', area: 'comida', accion: 'comida' };
    await render(<TarjetaConsejoDelDia consejo={consejo} fechaHoy={HOY} manejadores={{ comida: jest.fn() }} />);
    expect(screen.getByRole('button', { name: 'Registrar comida' })).toBeTruthy();
  });
});

describe('CA-3: corregirTildesComunes', () => {
  test('el ejemplo del CA-3', () => {
    expect(corregirTildesComunes('Asi que tomate un descanso y mejora tus habitos')).toBe(
      'Así que tómate un descanso y mejora tus hábitos'
    );
  });

  test('respeta la mayúscula inicial y toda la lista', () => {
    expect(corregirTildesComunes('Habitos')).toBe('Hábitos');
    expect(
      corregirTildesComunes(
        'habito tambien ademas despues dia dias energia proteina proteinas sesion hidratacion musculo musculos rapido facil'
      )
    ).toBe('hábito también además después día días energía proteína proteínas sesión hidratación músculo músculos rápido fácil');
    expect(corregirTildesComunes('Tomate tiempo')).toBe('Tómate tiempo');
  });

  test('no toca palabras que solo contienen una de la lista ni el tomate de comer', () => {
    expect(corregirTildesComunes('Añade tomate a la ensalada')).toBe('Añade tomate a la ensalada');
    expect(corregirTildesComunes('media hora junto al radiador')).toBe('media hora junto al radiador');
    expect(corregirTildesComunes('tomates una vez')).toBe('tomates una vez');
    expect(corregirTildesComunes(null)).toBeNull();
  });

  test('validarConsejo devuelve el texto corregido', () => {
    expect(
      validarConsejo({ titulo: 'Tus habitos', consejo: 'Asi que tomate un vaso de agua.', area: 'agua', accion: 'agua' })
    ).toEqual({ titulo: 'Tus hábitos', consejo: 'Así que tómate un vaso de agua.', area: 'agua', accion: 'agua' });
  });
});

describe('CA-4: sin pedir más comida a quien ya llegó', () => {
  const REGLA = 'Hoy ya llegó a su meta de calorías: no le pidas comer más ni registrar más comida.';

  test('1890 de 1600 kcal: la regla está', () => {
    const c = contextoConsejo({ hoy: { ejercicios: 0, kcal: 1890, aguaMl: 0, minutosEstudio: 0 } });
    expect(construirPromptConsejo(c)).toContain(REGLA);
  });

  test('1200 de 1600 kcal: no está', () => {
    const c = contextoConsejo({ hoy: { ejercicios: 0, kcal: 1200, aguaMl: 0, minutosEstudio: 0 } });
    expect(construirPromptConsejo(c)).not.toContain(REGLA);
  });
});

describe('CA-5 a CA-7: resumen del día según tu objetivo', () => {
  const BASE = { kcal: 1165, metaKcal: 1600, proteinas: 73.4, metaProteinas: 131, objetivo: 'Definición' };
  const REGLA_DEFICIT = 'quedar por debajo de la meta de calorías no es un fallo';
  const REGLA_PROTEINA = 'Si nombras algo que faltó, empieza por la proteína: le faltan 58 g.';
  const REGLA_NOCHE = 'Ya es de noche: no le propongas comer ni hacer nada más hoy';

  test('CA-5: con Comida activa trae proteína, meta y objetivo; sin Comida, 0, null y null', () => {
    const con = datosResumenDia(BASE);
    expect(con).toMatchObject({ proteinas: 73, metaProteinas: 131, objetivo: 'Definición' });
    const sin = datosResumenDia({ ...BASE, areas: ['agua'] });
    expect(sin).toMatchObject({ proteinas: 0, metaProteinas: null, objetivo: null });
    expect(datosResumenDia({ kcal: 1165 }).metaProteinas).toBeNull();
  });

  test('CA-6: el contexto lleva proteína, objetivo y hora válida', () => {
    const c = construirContextoResumenDia(datosResumenDia(BASE), HOY, 21);
    expect(c).toMatchObject({ proteinas: 73, metaProteinas: 131, objetivo: 'Definición', hora: 21 });
    expect(construirContextoResumenDia(datosResumenDia(BASE), HOY, 24).hora).toBeNull();
    expect(construirContextoResumenDia(datosResumenDia(BASE), HOY).hora).toBeNull();
  });

  test('CA-7: el caso de R4-17 tiene la línea de proteína, el objetivo y las tres reglas', () => {
    const prompt = construirPromptResumenDia(construirContextoResumenDia(datosResumenDia(BASE), HOY, 21));
    expect(prompt).toContain('- Calorías: 1165 kcal de una meta de 1600 kcal.\n- Proteína: 73 g de una meta de 131 g.');
    expect(prompt).toContain('- Objetivo: Bajar de peso.');
    expect(prompt).toContain(REGLA_DEFICIT);
    expect(prompt).toContain(REGLA_PROTEINA);
    expect(prompt).toContain(REGLA_NOCHE);
  });

  test('CA-7: con Mantenimiento, proteína cumplida y a las 14, ninguna de las tres', () => {
    const datos = datosResumenDia({ ...BASE, proteinas: 140, objetivo: 'Mantenimiento' });
    const prompt = construirPromptResumenDia(construirContextoResumenDia(datos, HOY, 14));
    expect(prompt).toContain('- Objetivo: Mantener mi peso.');
    expect(prompt).not.toContain(REGLA_DEFICIT);
    expect(prompt).not.toContain('empieza por la proteína');
    expect(prompt).not.toContain(REGLA_NOCHE);
  });
});
