/**
 * Spec 103: tamaño de texto de la app (CA-1 escala pura, CA-2 texto en vivo) y escala efectiva
 * compartida con la Spec 104.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { StyleSheet } from 'react-native';
import * as RN from 'react-native';
import { act, render, renderHook, screen } from '@testing-library/react-native';
import { Text, TextInput } from '../src/components/base/Texto';
import { escalaEfectiva, escalarEstilo, topeEscala, useEscalaEfectiva } from '../src/utils/escalaTexto';
import { fijarTamanoTexto, obtenerEstadoPantalla } from '../src/utils/estadoPantalla';
import { TOKENS } from '../src/theme/tokens';

afterEach(() => jest.restoreAllMocks());

describe('CA-1: escalarEstilo', () => {
  test('con factor 1 devuelve el mismo objeto y el mismo tope de hoy (1,4)', () => {
    const estilo = { fontSize: 15, lineHeight: 20 };
    const r = escalarEstilo(estilo, 1, undefined);
    expect(r.style).toBe(estilo);
    expect(r.maxFontSizeMultiplier).toBe(TOKENS.escalaTexto.max);
    const arreglo = [estilo, { color: 'red' }];
    expect(escalarEstilo(arreglo, 1, 1.2).style).toBe(arreglo);
    expect(escalarEstilo(arreglo, 1, 1.2).maxFontSizeMultiplier).toBe(1.2);
  });

  test('un tope inválido (≤ 0, NaN, texto) se normaliza a 1,4', () => {
    [0, -1, NaN, '2', null].forEach((v) => expect(topeEscala(v)).toBe(TOKENS.escalaTexto.max));
    expect(escalarEstilo({ fontSize: 10 }, 1, 0).maxFontSizeMultiplier).toBe(1.4);
  });

  test('{ fontSize: 15, lineHeight: 20 } con 1,3 y sin tope', () => {
    const r = escalarEstilo({ fontSize: 15, lineHeight: 20 }, 1.3, undefined);
    expect(r.style.fontSize).toBeCloseTo(19.5);
    expect(r.style.lineHeight).toBeCloseTo(26);
    expect(r.maxFontSizeMultiplier).toBeCloseTo(1.4 / 1.3);
  });

  test('con tope 1,2 y factor 1,3 el factor efectivo es 1,2 y el del sistema 1', () => {
    const r = escalarEstilo({ fontSize: 10 }, 1.3, 1.2);
    expect(r.style.fontSize).toBeCloseTo(12);
    expect(r.maxFontSizeMultiplier).toBeCloseTo(1);
  });

  test('con tope 1 no cambia nada', () => {
    const estilo = { fontSize: 10 };
    const r = escalarEstilo(estilo, 1.3, 1);
    expect(r.style).toBe(estilo);
    expect(r.maxFontSizeMultiplier).toBe(1);
  });

  test('acepta arreglos y undefined, y nunca da NaN', () => {
    const r = escalarEstilo([{ fontSize: 12 }, null, [{ lineHeight: 16 }]], 1.15, undefined);
    expect(r.style.fontSize).toBeCloseTo(13.8);
    expect(r.style.lineHeight).toBeCloseTo(18.4);
    const vacio = escalarEstilo(undefined, 1.3, undefined);
    expect(vacio.style).toBeUndefined();
    expect(Number.isNaN(vacio.maxFontSizeMultiplier)).toBe(false);
    const raro = escalarEstilo({ fontSize: 'x', lineHeight: NaN }, NaN, undefined);
    expect(Number.isNaN(raro.maxFontSizeMultiplier)).toBe(false);
    expect(raro.style.fontSize).toBe('x');
  });

  test('Text anidado sin fontSize no gana fontSize; solo escala su lineHeight', () => {
    const sinNada = { fontWeight: '700' };
    const r = escalarEstilo(sinNada, 1.3, undefined);
    expect(r.style).toBe(sinNada);
    expect(r.style.fontSize).toBeUndefined();
    const conAltura = escalarEstilo({ fontWeight: '700', lineHeight: 10 }, 1.3, undefined);
    expect(conAltura.style.fontSize).toBeUndefined();
    expect(conAltura.style.lineHeight).toBeCloseTo(13);
  });
});

describe('CA-2: Text de base/Texto en vivo', () => {
  test('«Más grande» lo vuelve a pintar con 19,5 y «Normal» deja el estilo original', async () => {
    const estilo = { fontSize: 15, lineHeight: 20 };
    await render(<Text style={estilo}>Hola</Text>);
    const nodo = () => screen.getByText('Hola');
    expect(nodo().props.style).toBe(estilo);
    expect(nodo().props.maxFontSizeMultiplier).toBe(1.4);
    await act(async () => fijarTamanoTexto('muy_grande'));
    expect(StyleSheet.flatten(nodo().props.style).fontSize).toBeCloseTo(19.5);
    expect(nodo().props.maxFontSizeMultiplier).toBeCloseTo(1.4 / 1.3);
    await act(async () => fijarTamanoTexto('normal'));
    expect(nodo().props.style).toBe(estilo);
    expect(nodo().props.maxFontSizeMultiplier).toBe(1.4);
  });

  test('un Text anidado sin fontSize hereda (no recibe fontSize propio)', async () => {
    await act(async () => fijarTamanoTexto('grande'));
    await render(
      <Text style={{ fontSize: 20 }}>
        Antes <Text style={{ fontWeight: '700' }}>negrita</Text>
      </Text>
    );
    const hijo = screen.getByText('negrita');
    expect(StyleSheet.flatten(hijo.props.style).fontSize).toBeUndefined();
  });

  test('TextInput también se escala y el tope 1 de la tarjeta de compartir no cambia', async () => {
    await act(async () => fijarTamanoTexto('muy_grande'));
    await render(
      <>
        <TextInput testID="campo" style={{ fontSize: 16 }} />
        <Text maxFontSizeMultiplier={1} style={{ fontSize: 16 }}>
          Fijo
        </Text>
      </>
    );
    expect(StyleSheet.flatten(screen.getByTestId('campo').props.style).fontSize).toBeCloseTo(20.8);
    expect(StyleSheet.flatten(screen.getByText('Fijo').props.style).fontSize).toBe(16);
    expect(screen.getByText('Fijo').props.maxFontSizeMultiplier).toBe(1);
  });

  test('fijarTamanoTexto sanea valores desconocidos a «normal»', () => {
    fijarTamanoTexto('gigante');
    expect(obtenerEstadoPantalla().tamanoTexto).toBe('normal');
  });
});

describe('Escala efectiva (Spec 103 ↔ Spec 104)', () => {
  test('sistema × app con tope 1,4 y valores inválidos como 1', () => {
    expect(escalaEfectiva(1, 1.3)).toBeCloseTo(1.3);
    expect(escalaEfectiva(1.2, 1.3)).toBe(1.4);
    expect(escalaEfectiva(2, 1)).toBe(1.4);
    expect(escalaEfectiva(NaN, undefined)).toBe(1);
    // CA compartido con la 104: (ancho 358, fs 1, «Más grande») → celdas de 96 × 1,3 → caben 2 por fila.
    const escala = escalaEfectiva(1, 1.3);
    expect(358 / 3 >= 96 * escala).toBe(false);
    expect(358 / 2 >= 96 * escala).toBe(true);
  });

  test('useEscalaEfectiva sigue la letra del sistema y el tamaño de la app', async () => {
    jest.spyOn(RN.Dimensions, 'get').mockReturnValue({ width: 390, height: 844, scale: 2, fontScale: 1.1 });
    const { result } = await renderHook(() => useEscalaEfectiva());
    expect(result.current).toBeCloseTo(1.1);
    await act(async () => fijarTamanoTexto('grande'));
    expect(result.current).toBeCloseTo(1.265);
    await act(async () => fijarTamanoTexto('muy_grande'));
    expect(result.current).toBe(1.4);
  });
});
