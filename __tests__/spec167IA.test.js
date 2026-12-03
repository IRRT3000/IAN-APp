/**
 * Spec 167: las funciones con IA se ven como algo deseable, no como un error.
 * CA-1 sin clave (destello, marca «IA», variante secundaria, sin nota), CA-2 aviso y nombre accesible,
 * CA-3 con clave el mismo destello, CA-4 «sin datos» conserva su nota, CA-5 Foto y Galería caben a 320 px.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { StyleSheet, processColor } from 'react-native';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import BotonIA from '../src/components/base/BotonIA';
import Boton from '../src/components/base/Boton';
import DestelloIA from '../src/components/base/DestelloIA';
import * as alertas from '../src/utils/alertUtils';
import { NOTA_SIN_CLAVE_IA, TITULO_SIN_CLAVE_IA, etiquetaSinClave } from '../src/utils/textosIA';
import { anchoTextoEstimado } from '../src/utils/anchoTexto';
import { TOKENS } from '../src/theme/tokens';

const C = TOKENS.colors;
const OCULTOS = { includeHiddenElements: true };

let espiaAlerta;
beforeEach(() => {
  espiaAlerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

const estiloDe = (nodo) => {
  const s = nodo.props.style;
  return StyleSheet.flatten(typeof s === 'function' ? s({ pressed: false }) : s);
};

describe('Sin clave (CA-1, CA-2)', () => {
  test('destello en accent y marca «IA», sin candado ni nota', async () => {
    await render(<BotonIA texto="Analizar mi sesión" disponible={false} onPress={jest.fn()} />);
    const boton = screen.getByRole('button', { name: etiquetaSinClave('Analizar mi sesión') });
    const destello = within(boton).getByTestId('destello-ia', OCULTOS);
    expect(destello.props['aria-hidden']).toBe(true);
    expect(destello.props.importantForAccessibility).toBe('no-hide-descendants');
    const marca = within(boton).getByTestId('marca-ia', OCULTOS);
    expect(marca.props.children).toBe('IA');
    expect(marca.props['aria-hidden']).toBe(true);
    const estiloMarca = StyleSheet.flatten(marca.props.style);
    expect(estiloMarca.color).toBe(C.accent);
    expect(estiloMarca.fontSize).toBe(TOKENS.typography.caption.fontSize);
    expect(screen.queryByText(NOTA_SIN_CLAVE_IA)).toBeNull();
    expect(JSON.stringify(screen.toJSON())).not.toMatch(/"lock"/);
  });

  test('mismo alto, radio y colores que el Boton secundario', async () => {
    await render(<BotonIA texto="Analizar" disponible={false} tamano="grande" />);
    const estilo = estiloDe(screen.getByRole('button'));
    expect(estilo.minHeight).toBe(TOKENS.touchTarget.ctaHeight);
    expect(estilo.borderRadius).toBe(TOKENS.radii.md);
    // Spec 286: el secundario ya no tiene borde visible (fondo y borde surfaceInteractive).
    expect(estilo.backgroundColor).toBe(C.surfaceInteractive);
    expect(estilo.borderColor).toBe(C.surfaceInteractive);
    expect(estilo.borderStyle).toBeUndefined();
  });

  test('al tocarlo explica qué falta, ofrece «Ir a Configuración» y no llama a la IA', async () => {
    const onPress = jest.fn();
    await render(<BotonIA texto="Plan de repaso" disponible={false} onPress={onPress} onIrAConfiguracion={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
    expect(espiaAlerta.mock.calls[0][0]).toBe(TITULO_SIN_CLAVE_IA);
    expect(espiaAlerta.mock.calls[0][2].some((b) => b.text === 'Ir a Configuración')).toBe(true);
  });
});

describe('Con clave (CA-3)', () => {
  test('usa el destello, no el icono «cpu», con el color del texto del botón', async () => {
    await render(<BotonIA texto="Analizar mi sesión" disponible onPress={jest.fn()} />);
    const boton = screen.getByRole('button', { name: 'Analizar mi sesión' });
    const destello = within(boton).getByTestId('destello-ia', OCULTOS);
    expect(destello).toBeTruthy();
    expect(JSON.stringify(screen.toJSON())).not.toMatch(/"cpu"/);
    expect(within(boton).queryByTestId('marca-ia', OCULTOS)).toBeNull();
  });

  test('Boton con iconoNodo le pasa tamaño y color si no los fija', async () => {
    await render(<Boton variante="secundario" texto="IA" iconoNodo={<DestelloIA />} />);
    const destello = screen.getByTestId('destello-ia', OCULTOS);
    expect(StyleSheet.flatten(destello.props.style)).toEqual(expect.objectContaining({ width: 16, height: 16 }));
    const rellenos = [];
    const recorrer = (n) => {
      if (!n || typeof n !== 'object') return;
      if (n.props && n.props.fill !== undefined && n.props.d) rellenos.push(n.props.fill);
      (n.children || []).forEach(recorrer);
    };
    recorrer(destello);
    expect(rellenos).toHaveLength(1);
    const f = rellenos[0];
    expect(typeof f === 'string' ? f : f.payload).toBe(typeof f === 'string' ? C.textPrimary : processColor(C.textPrimary));
  });
});

describe('Con clave pero sin datos (CA-4)', () => {
  test('conserva su nota de motivo y el aspecto apagado', async () => {
    await render(<BotonIA texto="Analizar" disponible motivoNoDisponible="Registra algo hoy para analizarlo." />);
    expect(screen.getByText('Registra algo hoy para analizarlo')).toBeTruthy();
    const estilo = estiloDe(screen.getByRole('button'));
    expect(estilo.backgroundColor).toBe(C.accentDisabled);
    expect(screen.queryByTestId('marca-ia', OCULTOS)).toBeNull();
  });
});

describe('320 px (CA-5)', () => {
  test('«Foto» y «Galería» sin clave caben en media fila', () => {
    const disponible = (320 - TOKENS.layout.screenMargin * 2 - TOKENS.spacing.sm) / 2;
    ['Foto', 'Galería'].forEach((texto) => {
      const ancho =
        TOKENS.borders.width * 2 +
        TOKENS.spacing.md * 2 +
        16 +
        TOKENS.spacing.sm * 2 +
        anchoTextoEstimado(texto, { fontSize: TOKENS.typography.callout.fontSize }) +
        anchoTextoEstimado('IA', { fontSize: TOKENS.typography.caption.fontSize });
      expect([texto, ancho <= disponible]).toEqual([texto, true]);
    });
  });
});
