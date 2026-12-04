/**
 * Spec 163: mismo estado presionado y foco en todo lo tocable.
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { Tocable } from '../src/components/base';
import { OPACIDAD_DESACTIVADO, OPACIDAD_PRESIONADO } from '../src/components/base/Tocable';

const listar = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = path.join(dir, e.name);
    if (e.isDirectory()) return listar(ruta);
    return /\.(js|jsx)$/.test(e.name) ? [ruta] : [];
  });
const COMPONENTES = path.resolve('src', 'components');
const fuentes = listar(COMPONENTES).map((f) => ({ f, texto: fs.readFileSync(f, 'utf8') }));

const montar = async (props) => {
  await render(
    <Tocable accessibilityRole="button" accessibilityLabel="Probar" {...props}>
      <Text>Probar</Text>
    </Tocable>,
  );
  return screen.getByRole('button', { name: 'Probar' });
};

describe('Spec 163', () => {
  test('CA-1: opacidad al presionar 0.72, exportado en base', () => {
    expect(OPACIDAD_PRESIONADO).toBe(0.72);
    expect(typeof Tocable).toBe('object');
  });

  test('CA-2: en src/components nadie usa TouchableOpacity directo ni activeOpacity suelto', () => {
    const conTouchable = fuentes
      .filter(({ f }) => !f.endsWith(`${path.sep}base${path.sep}Tocable.jsx`))
      .filter(({ texto }) => /<TouchableOpacity\b|from 'react-native';[^\n]*TouchableOpacity|^\s*TouchableOpacity,$/m.test(texto));
    expect(conTouchable.map(({ f }) => f)).toEqual([]);
    const conOpacidad = fuentes
      .filter(({ f }) => !f.endsWith(`${path.sep}base${path.sep}Tocable.jsx`))
      .filter(({ texto }) => /activeOpacity/.test(texto));
    // Los componentes base (Pulsable, Boton…) llevan su propia presión: solo se mira fuera de base.
    expect(conOpacidad.map(({ f }) => f).filter((f) => !f.includes(`${path.sep}base${path.sep}`))).toEqual([]);
  });

  test('CA-4: desactivado baja a 0.4 sin aplanar el estilo', async () => {
    const boton = await montar({ disabled: true, style: [{ padding: 4 }] });
    expect(StyleSheet.flatten(boton.props.style).opacity).toBe(OPACIDAD_DESACTIVADO);
  });

  test('CA-4: con estiloDesactivado={false} no se toca la opacidad', async () => {
    const boton = await montar({ disabled: true, estiloDesactivado: false, style: { padding: 4 } });
    expect(StyleSheet.flatten(boton.props.style).opacity).not.toBe(OPACIDAD_DESACTIVADO);
  });

  test('CA-4: activo no cambia la opacidad', async () => {
    const boton = await montar({ onPress: () => {}, style: { padding: 4 } });
    expect(StyleSheet.flatten(boton.props.style).opacity).not.toBe(OPACIDAD_DESACTIVADO);
  });

  test('CA-3: anillo de foco común solo con teclado en public/index.html', () => {
    const html = fs.readFileSync(path.resolve('public', 'index.html'), 'utf8');
    ['[role="button"]', '[role="link"]', '[role="tab"]', '[role="switch"]', '[role="checkbox"]', '[role="radio"]', 'a', 'button'].forEach(
      (sel) => expect(html).toContain(`${sel}:focus-visible`),
    );
    // input y textarea fuera a propósito: :focus-visible también se activa al tocarlos y ya tienen borde de foco.
    ['input', 'textarea'].forEach((sel) => expect(html).not.toContain(`${sel}:focus-visible`));
    // Spec 314 (CA-2): anillo de dos tonos.
    expect(html).toMatch(/outline:\s*2px solid #1A1917;\s*outline-offset:\s*2px;\s*box-shadow:\s*0 0 0 2px #EDEBE6;/);
    // Spec 137 sigue igual.
    expect(html).toMatch(/\[role="heading"\]\[tabindex="-1"\]:focus \{\s*outline: none;/);
  });
});
