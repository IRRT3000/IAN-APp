/**
 * Spec 149: el análisis de la sesión se entiende en 1 segundo.
 * CA-1 (prompt con los nuevos límites), CA-2 (veredicto con estilo de título y «Próxima vez» destacada),
 * CA-3 (análisis largos guardados siguen siendo válidos y se recortan con «…») y CA-4 (validación a 90).
 * Spec 264: la validación tolera hasta 240/160 y la tarjeta muestra el texto entero.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import TarjetaAnalisisSesion from '../src/components/entrenamientos/TarjetaAnalisisSesion';
import { obtenerFechaLocal } from '../src/services/storage';
import { claveAnalisisSesion, __reiniciarAnalisisSesionParaTests } from '../src/services/analisisSesion';
import {
  LARGO_PUNTO_CORTO_SESION,
  LARGO_VEREDICTO_SESION,
  construirContextoSesion,
  construirPromptAnalisisSesion,
  esAnalisisSesionValido,
  validarAnalisisSesion,
} from '../src/utils/analisisSesion';
import { TOKENS } from '../src/theme/tokens';

const HOY = obtenerFechaLocal();
const REGISTROS = [
  { id: 'e1', ejercicio: 'Sentadilla', fecha: HOY, creadoEn: 1, grupoMuscular: 'Piernas', series: 1, repeticiones: 8, pesoMaximo: 80, seriesDetalle: [{ serie: 1, peso: 80, repeticiones: 8 }] },
];

const vaciar = async () => {
  await act(async () => {});
  await act(async () => {});
};

beforeEach(async () => {
  await AsyncStorage.clear();
  __reiniciarAnalisisSesionParaTests();
});

describe('CA-1 y CA-4: generación corta', () => {
  test('los límites de generación son 90', () => {
    expect(LARGO_VEREDICTO_SESION).toBe(90);
    expect(LARGO_PUNTO_CORTO_SESION).toBe(90);
  });

  test('el prompt pide un veredicto de una frase citable, sin emojis, y puntos de 90', () => {
    const prompt = construirPromptAnalisisSesion(construirContextoSesion(REGISTROS, REGISTROS, HOY));
    expect(prompt).toContain('UNA sola frase citable, máximo 90 caracteres, sin emojis');
    expect(prompt).toContain('máximo 90 caracteres cada una');
    expect(prompt).not.toMatch(/240|160/);
  });

  // Spec 264 (CA-4, CA-9): la validación tolera hasta los límites de lectura (240/160).
  test('la validación recorta veredicto y puntos a 240/160 con «…» y deja 3 puntos', () => {
    const v = validarAnalisisSesion(
      { resumen: 'a'.repeat(300), puntos: ['b'.repeat(200), '2', '3', '4'], sugerencia: null },
      ['Sentadilla']
    );
    expect(v.resumen).toHaveLength(240);
    expect(v.resumen.endsWith('…')).toBe(true);
    expect(v.puntos).toHaveLength(3);
    expect(v.puntos[0]).toHaveLength(160);
  });
});

describe('CA-2 y CA-3: la tarjeta', () => {
  const guardar = (analisis) =>
    AsyncStorage.setItem(claveAnalisisSesion(HOY), JSON.stringify({ fecha: HOY, analisis, creadoEn: 1 }));

  test('el veredicto usa la tipografía de título y la «Próxima vez» va destacada con acento', async () => {
    await guardar({
      resumen: 'Sesión sólida: mantienes 80 kg.',
      puntos: ['Igualas la última vez.'],
      sugerencia: { ejercicio: 'Sentadilla', texto: 'Sube a 82,5 kg.' },
    });
    await render(<TarjetaAnalisisSesion fecha={HOY} registrosDelDia={REGISTROS} entrenamientos={REGISTROS} />);
    await vaciar();
    const veredicto = StyleSheet.flatten(screen.getByTestId('analisis-sesion-veredicto').props.style);
    expect(veredicto.fontSize).toBe(TOKENS.typography.title2.fontSize);
    expect(veredicto.fontWeight).toBe(TOKENS.typography.title2.fontWeight);
    const proxima = StyleSheet.flatten(screen.getByTestId('analisis-sesion-proxima').props.style);
    expect(proxima.borderLeftColor).toBe(TOKENS.colors.accent);
    // Spec 292 (CA-5): «Próxima vez» sin fondo, con raya de acento a la izquierda.
    expect(proxima.backgroundColor).toBeUndefined();
    expect(proxima.borderLeftWidth).toBe(TOKENS.borders.widthFocus);
    expect(screen.getByText('Próxima vez · Sentadilla')).toBeTruthy();
  });

  // Spec 264 (CA-4, CA-9): lo guardado ya cabe en los límites de lectura y se muestra entero.
  test('un análisis largo guardado antes sigue siendo válido y se muestra entero', async () => {
    const largo = {
      resumen: `Sesión larga ${'x'.repeat(200)}`,
      puntos: [`Punto largo ${'y'.repeat(140)}`],
      sugerencia: null,
    };
    expect(esAnalisisSesionValido({ fecha: HOY, analisis: largo, creadoEn: 1 })).toBe(true);
    await guardar(largo);
    await render(<TarjetaAnalisisSesion fecha={HOY} registrosDelDia={REGISTROS} entrenamientos={REGISTROS} />);
    await vaciar();
    expect(screen.getByTestId('analisis-sesion-veredicto').props.children).toBe(largo.resumen);
    expect(screen.getByText(largo.puntos[0])).toBeTruthy();
  });
});
