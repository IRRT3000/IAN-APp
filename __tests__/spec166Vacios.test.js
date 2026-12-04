/**
 * Spec 166: estados vacíos con carácter (CA-1, CA-2, CA-4) y anillo en cero con pista punteada (CA-3).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import fs from 'fs';
import path from 'path';
import { StyleSheet, processColor } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import EstadoVacio, { filasVistaPrevia } from '../src/components/base/EstadoVacio';
import AnilloProgreso from '../src/components/base/AnilloProgreso';
import { TOKENS } from '../src/theme/tokens';

const C = TOKENS.colors;

const pista = () => screen.getByTestId('anillo-pista', { includeHiddenElements: true });
const mismoColor = (valor, esperado) =>
  expect(typeof valor === 'string' ? valor : valor.payload).toBe(typeof valor === 'string' ? esperado : processColor(esperado));

describe('EstadoVacio (CA-1, CA-4)', () => {
  // Spec 295 (CA-3): el bloque ya no lleva borde discontinuo ni radio.
  test('bloque sin borde ni radio y frase en textSecondary', async () => {
    await render(<EstadoVacio icono="activity" frase="Aún no hay ejercicios hoy." />);
    const frase = screen.getByText('Aún no hay ejercicios hoy.');
    expect(StyleSheet.flatten(frase.props.style).color).toBe(C.textSecondary);
    const json = screen.toJSON();
    const estilo = StyleSheet.flatten(json.props.style);
    expect(estilo.borderWidth).toBeUndefined();
    expect(estilo.borderStyle).toBeUndefined();
    expect(estilo.borderColor).toBeUndefined();
    expect(estilo.borderRadius).toBeUndefined();
    expect(estilo.alignItems).not.toBe('center');
  });

  test('sin vista previa no dibuja filas fantasma', async () => {
    await render(<EstadoVacio frase="Sin chequeos este día." />);
    expect(screen.queryByTestId('estado-vacio-vista-previa', { includeHiddenElements: true })).toBeNull();
  });

  test('con vista previa dibuja N filas ocultas al lector y la frase sigue legible', async () => {
    await render(<EstadoVacio frase="Aún no hay comidas hoy." vistaPrevia={2} />);
    const previa = screen.getByTestId('estado-vacio-vista-previa', { includeHiddenElements: true });
    expect(previa.props['aria-hidden']).toBe(true);
    expect(previa.props.accessibilityElementsHidden).toBe(true);
    expect(previa.props.importantForAccessibility).toBe('no-hide-descendants');
    expect(screen.getAllByTestId('estado-vacio-fila', { includeHiddenElements: true })).toHaveLength(2);
    expect(screen.queryByTestId('estado-vacio-vista-previa')).toBeNull();
    expect(screen.getByText('Aún no hay comidas hoy.')).toBeTruthy();
  });

  test('la vista previa se limita a 0–3 filas', () => {
    expect(filasVistaPrevia(5)).toBe(3);
    expect(filasVistaPrevia(-1)).toBe(0);
    expect(filasVistaPrevia(undefined)).toBe(0);
    expect(filasVistaPrevia('x')).toBe(0);
    expect(filasVistaPrevia(1)).toBe(1);
  });

  test('el botón opcional sigue funcionando', async () => {
    const onPress = jest.fn();
    await render(<EstadoVacio frase="Sin rutinas." boton={{ texto: 'Crear rutina', onPress }} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Crear rutina' }));
    expect(onPress).toHaveBeenCalled();
  });
});

describe('Uso de la vista previa (CA-2)', () => {
  const leer = (archivo) => fs.readFileSync(path.join('src', 'components', archivo), 'utf8');
  test.each([
    ['NutricionView.jsx', /Aún no hay comidas hoy\.[^\n]*\n\s*vistaPrevia=\{2\}/],
    ['EstudioView.jsx', /vistaPrevia=\{!materiaFiltro && esHoy \? 2 : 0\}/],
  ])('%s pasa la vista previa en el vacío del día', (archivo, patron) => {
    expect(leer(archivo)).toMatch(patron);
  });

  // Spec 302 (CA-8): Entrenos vacío ya no pinta filas fantasma.
  test.each(['EntrenamientosView.jsx', 'CambioFisicoView.jsx', path.join('entrenamientos', 'ModalRutinas.jsx')])('%s no usa vista previa', (archivo) => {
    expect(leer(archivo)).not.toMatch(/vistaPrevia/);
  });
});

describe('AnilloProgreso en cero (CA-3, CA-4)', () => {
  test('valor 0: pista punteada 2 6 en borderControl, mismo aria-valuenow', async () => {
    await render(<AnilloProgreso valor={0} meta={60} />);
    expect(pista().props.strokeDasharray).toBeDefined();
    expect(String(pista().props.strokeDasharray).replace(/,/g, ' ')).toMatch(/^2\s+6$/);
    mismoColor(pista().props.stroke, C.borderControl);
    expect(screen.getByTestId('anillo-progreso', { includeHiddenElements: true }).props['aria-valuenow']).toBe(0);
  });

  test('sin dato (sin valor ni meta): pista punteada', async () => {
    await render(<AnilloProgreso />);
    expect(pista().props.strokeDasharray).toBeDefined();
  });

  test('valor > 0: pista sólida', async () => {
    await render(<AnilloProgreso valor={30} meta={60} />);
    expect(pista().props.strokeDasharray).toBeUndefined();
    expect(screen.getByTestId('anillo-progreso', { includeHiddenElements: true }).props['aria-valuenow']).toBe(50);
  });

  test('meta 0 con valor > 0: la pista sigue sólida', async () => {
    await render(<AnilloProgreso valor={20} meta={0} />);
    expect(pista().props.strokeDasharray).toBeUndefined();
  });

  test('el punteado no cambia el nombre accesible', async () => {
    await render(<AnilloProgreso valor={0} meta={60} etiqueta="Estudio: 0 de 60 minutos" />);
    expect(screen.getByTestId('anillo-progreso').props['aria-label']).toBe('Estudio: 0 de 60 minutos');
  });
});
