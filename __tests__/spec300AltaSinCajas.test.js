/**
 * Spec 300: el alta sin cajas, CA-1 a CA-9.
 * Lectura de los estilos combinados del alta y render mínimo de los pasos de sexo y objetivo.
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { styles } from '../src/components/onboarding/estilos';
import { crearRenderPasoSexo } from '../src/components/onboarding/renderPasoSexo';
import { crearRenderPaso4Objetivo } from '../src/components/onboarding/renderPaso4Objetivo';
import AvisoError from '../src/components/base/AvisoError';
import { TOKENS } from '../src/theme/tokens';

const C = TOKENS.colors;
const W = TOKENS.borders.widthFocus;
const plano = (nombre) => StyleSheet.flatten(styles[nombre]) || {};
const leer = (relativo) => fs.readFileSync(path.resolve('src/components/onboarding', relativo), 'utf8');

// Fondo, radio o borde completo: lo que hace caja.
const sinCaja = (nombre) => {
  const e = plano(nombre);
  expect(e.backgroundColor).toBeUndefined();
  expect(e.borderRadius).toBeUndefined();
  expect(e.borderColor).toBeUndefined();
  expect(e.borderWidth === undefined || e.borderWidth === 0).toBe(true);
};

describe('Spec 300: estilos del alta sin cajas', () => {
  test('CA-1: los pilares de bienvenida son filas con línea fina inferior y el icono va sin caja', () => {
    sinCaja('heroPilarCard');
    expect(plano('heroPilarCard').borderBottomWidth).toBe(StyleSheet.hairlineWidth);
    expect(plano('heroPilarCard').borderBottomColor).toBe(C.borderSubtle);
    sinCaja('heroPilarIconBox');
  });

  test('CA-2: la sección del nombre no tiene caja', () => {
    sinCaja('inputSectionCard');
  });

  // Spec 303 (CA-3): reescrito a propósito. Sexo y objetivo pasan de raya izquierda al chip de la Spec 302.
  test('CA-3: sexo y objetivo como chips (Spec 303), sin raya izquierda, y radio en círculo', () => {
    ['sexCard', 'objectiveCard'].forEach((n) => {
      expect(plano(n).backgroundColor).toBe(C.surfaceInteractive);
      expect(plano(n).borderRadius).toBe(TOKENS.radii.md);
      expect(plano(n).borderLeftWidth).toBeUndefined();
      expect(plano(n).minHeight).toBeGreaterThanOrEqual(TOKENS.touchTarget.minSize);
    });
    expect(plano('sexCard').minHeight).toBe(108);
    ['sexCardActive', 'objectiveCardActive'].forEach((n) => {
      expect(plano(n)).toEqual({ backgroundColor: C.accentWhite });
    });
    ['sexCardIconCircle', 'sexCardIconCircleActive', 'objectiveIconBox', 'objectiveIconBoxActive'].forEach(sinCaja);
    ['sexCardTitleActive', 'objectiveTitleTextActive'].forEach((n) => {
      expect(plano(n).color).toBe(C.textInverse);
      expect(plano(n).fontWeight).toBe('700');
    });
    ['sexCardMetaActive', 'objectiveSubTextActive'].forEach((n) => {
      expect(plano(n).color).toBe(C.textInverse);
    });
    expect(plano('objectiveRadioOuter').borderRadius).toBe(999);
    expect(plano('objectiveRadioOuter').borderColor).toBe(C.borderStrong);
    expect(plano('objectiveRadioOuterActive')).toEqual({ borderColor: C.textInverse });
    // Sobre el chip blanco, icono y marca de la opción elegida van en textInverse.
    expect(leer('renderPasoSexo.js')).toMatch(/textInverse/);
    expect(leer('renderPasoSexo.js')).toMatch(/name="check-circle"\s+size=\{16\}\s+color=\{TOKENS\.colors\.textInverse\}/);
    expect(leer('renderPaso4Objetivo.js')).toMatch(/name="check"\s+size=\{13\}\s+color=\{TOKENS\.colors\.textInverse\}/);
    expect(leer('renderPasosMeta.js')).toMatch(/name="check" size=\{13\} color=\{TOKENS\.colors\.textInverse\}/);
  });

  test('CA-4: los pasos de días usan sus propios estilos con los valores de antes', () => {
    expect(plano('stepperPillBtnActive')).toEqual({ backgroundColor: C.accentWhite, borderColor: C.accentWhite });
    expect(plano('stepperPillBtnTextActive')).toEqual({ color: C.textInverse });
    expect(plano('stepperPillBtn')).toMatchObject({
      minHeight: 46, borderRadius: 10, backgroundColor: C.surfaceElevated, borderWidth: 1, borderColor: C.borderStrong,
    });
    const meta = leer('renderPasosMeta.js');
    expect(meta).toMatch(/styles\.stepperPillBtn, activo && styles\.stepperPillBtnActive/);
    expect(meta).toMatch(/styles\.stepperPillBtnText, activo && styles\.stepperPillBtnTextActive/);
  });

  test('CA-5: medidas y paneles en vivo sin caja; los avisos llevan raya', () => {
    sinCaja('instrumentCard');
    expect(plano('instrumentCard')).toMatchObject({
      paddingBottom: TOKENS.spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: C.borderSubtle,
    });
    ['anthropometryLiveCard', 'timelineLiveCard', 'liveAgePanel'].forEach(sinCaja);
    ['bioCalibrationBanner', 'geminiCalibrationBox'].forEach((n) => {
      sinCaja(n);
      expect(plano(n).borderLeftWidth).toBe(W);
      expect(plano(n).borderLeftColor).toBe(C.borderStrong);
    });
  });

  test('CA-6: el pasaporte solo tiene líneas arriba y abajo y su estado es texto', () => {
    const p = plano('passportCard');
    expect(p.backgroundColor).toBeUndefined();
    expect(p.borderRadius).toBeUndefined();
    expect(p.borderWidth).toBeUndefined();
    expect(p.borderLeftWidth).toBeUndefined();
    expect(p.borderRightWidth).toBeUndefined();
    expect(p.borderTopWidth).toBe(W);
    expect(p.borderBottomWidth).toBe(W);
    sinCaja('passportStatusBadge');
  });

  test('CA-7: el aviso de error lleva raya izquierda en danger', async () => {
    // Estilo que se pinta de verdad: `banner` de AvisoError combinado con `errorBannerRow`.
    await render(<AvisoError mensaje="Error" style={styles.errorBannerRow} testID="error-alta" />);
    const e = StyleSheet.flatten(screen.getByTestId('error-alta').props.style) || {};
    expect(e.backgroundColor === undefined || e.backgroundColor === 'transparent').toBe(true);
    expect(e.borderRadius === undefined || e.borderRadius === 0).toBe(true);
    expect(e.borderWidth === undefined || e.borderWidth === 0).toBe(true);
    expect(e.borderLeftWidth).toBe(W);
    expect(e.borderLeftColor).toBe(C.danger);
  });

  test('CA-8: sin hex en los estilos del alta', () => {
    ['estilosParte1.js', 'estilosParte2.js', 'estilosParte3.js'].forEach((f) => {
      expect(leer(f)).not.toMatch(/#[0-9A-Fa-f]{3,8}\b/);
    });
  });
});

describe('Spec 300: opciones elegidas siguen siendo radios', () => {
  test('CA-3: sexo elegido es radio marcado', async () => {
    const Paso = crearRenderPasoSexo({ sexo: 'Mujer', seleccionarSexo: jest.fn() });
    await render(<Paso />);
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    expect(screen.getByRole('radio', { name: 'Seleccionar Mujer' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Seleccionar Hombre' })).not.toBeChecked();
  });

  test('CA-3: objetivo elegido es radio marcado', async () => {
    const Paso = crearRenderPaso4Objetivo({ objetivo: 'Volumen', seleccionarObjetivo: jest.fn() });
    await render(<Paso />);
    expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(1);
  });
});
