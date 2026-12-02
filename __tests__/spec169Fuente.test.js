/**
 * Spec 169 — Fuente propia: Barlow Condensed (≥ 20 px) e Inter Tight (< 20 px) desde base/Texto.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { StyleSheet } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import { Text, TextInput } from '../src/components/base/Texto';
import { FAMILIAS, familiaPara, marcarFuentesListas } from '../src/theme/fuentes';
import { fijarTamanoTexto } from '../src/utils/estadoPantalla';

const plano = (texto) => StyleSheet.flatten(screen.getByText(texto).props.style);

afterEach(async () => {
  marcarFuentesListas(false);
  await act(async () => fijarTamanoTexto('normal'));
});

describe('CA-3: familiaPara', () => {
  test('≥ 20 px → Barlow Condensed; 400 y 600 → 600, 700 y bold → 700', () => {
    expect(familiaPara(20)).toBe(FAMILIAS.cifras[600]);
    expect(familiaPara(32, '600')).toBe(FAMILIAS.cifras[600]);
    expect(familiaPara(32, '700')).toBe(FAMILIAS.cifras[700]);
    expect(familiaPara(24, 'bold')).toBe(FAMILIAS.cifras[700]);
  });

  test('< 20 px → Inter Tight con su peso (undefined y normal = 400)', () => {
    expect(familiaPara(19.9)).toBe(FAMILIAS.texto[400]);
    expect(familiaPara(15, 'normal')).toBe(FAMILIAS.texto[400]);
    expect(familiaPara(13, '600')).toBe(FAMILIAS.texto[600]);
    expect(familiaPara(13, 700)).toBe(FAMILIAS.texto[700]);
    expect(familiaPara(undefined, 'bold')).toBe(FAMILIAS.texto[700]);
  });
});

describe('CA-3 y CA-5: Text y TextInput', () => {
  test('con fuentes listas: ≥ 20 → Barlow, < 20 → Inter, sin fontWeight', async () => {
    marcarFuentesListas();
    await render(
      <>
        <Text style={{ fontSize: 32, fontWeight: '700' }}>cifra</Text>
        <Text style={[{ fontSize: 13 }, { fontWeight: '600' }]}>etiqueta</Text>
      </>
    );
    expect(plano('cifra').fontFamily).toBe(FAMILIAS.cifras[700]);
    expect(plano('cifra').fontWeight).toBeUndefined();
    expect(plano('etiqueta').fontFamily).toBe(FAMILIAS.texto[600]);
    expect(plano('etiqueta').fontWeight).toBeUndefined();
  });

  test('el fontFamily propio se respeta (con su peso)', async () => {
    marcarFuentesListas();
    await render(<Text style={{ fontSize: 13, fontWeight: '700', fontFamily: 'monospace' }}>mono</Text>);
    expect(plano('mono')).toEqual({ fontSize: 13, fontWeight: '700', fontFamily: 'monospace' });
  });

  test('un anidado sin tamaño ni peso hereda (sin familia propia)', async () => {
    marcarFuentesListas();
    await render(
      <Text style={{ fontSize: 24 }}>
        Total <Text style={{ color: 'red' }}>hoy</Text>
      </Text>
    );
    expect(plano('hoy').fontFamily).toBeUndefined();
  });

  test('el umbral usa el tamaño base: 17 px con «Más grande» sigue en Inter', async () => {
    marcarFuentesListas();
    await act(async () => fijarTamanoTexto('muy_grande'));
    await render(<Text style={{ fontSize: 17 }}>texto</Text>);
    expect(plano('texto').fontSize).toBeGreaterThan(20);
    expect(plano('texto').fontFamily).toBe(FAMILIAS.texto[400]);
  });

  test('TextInput también recibe la familia', async () => {
    marcarFuentesListas();
    await render(<TextInput testID="campo" style={{ fontSize: 15, fontWeight: '400' }} />);
    const estilo = StyleSheet.flatten(screen.getByTestId('campo').props.style);
    expect(estilo.fontFamily).toBe(FAMILIAS.texto[400]);
  });

  test('si las fuentes fallaron o no cargaron: estilo intacto (letra del sistema)', async () => {
    const estilo = { fontSize: 32, fontWeight: '700' };
    await render(<Text style={estilo}>sistema</Text>);
    expect(screen.getByText('sistema').props.style).toBe(estilo);
  });
});
