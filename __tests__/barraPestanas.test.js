/**
 * Spec 110 (RF-1, CA-1): pestañas solo con icono cuando una etiqueta no cabe; el nombre accesible no cambia.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import * as RN from 'react-native';
import { StyleSheet } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import BarraNavegacionInferior from '../src/components/BarraNavegacionInferior';
import { anchoIndicadorPestana, pestanasSoloIcono } from '../src/utils/barraPestanas';
import { anchoTextoEstimado } from '../src/utils/anchoTexto';
import { fijarTamanoTexto } from '../src/utils/estadoPantalla';

const ETIQUETAS = ['Inicio', 'Entrenos', 'Nutrición', 'Físico', 'Estudio'];

// INC-030: el mock de Dimensions de Jest trae fontScale 2; aquí la letra del sistema está al 100 %.
const ventana = (width, height = 844) =>
  jest.spyOn(RN.Dimensions, 'get').mockReturnValue({ width, height, scale: 2, fontScale: 1 });

afterEach(() => {
  fijarTamanoTexto('normal');
  jest.restoreAllMocks();
});

describe('pestanasSoloIcono', () => {
  test('«Nutrición» a 390 px con escala 1: se ven las etiquetas', () => {
    expect(pestanasSoloIcono({ anchoVentana: 390, escala: 1, etiquetas: ETIQUETAS })).toBe(false);
  });

  test('a 360 y 412 px con escala 1 también se ven', () => {
    [360, 412].forEach((ancho) => expect(pestanasSoloIcono({ anchoVentana: ancho, escala: 1, etiquetas: ETIQUETAS })).toBe(false));
  });

  test('Spec 165: con la etiqueta a 12 px y sin espaciado, a 320 px con letra normal se siguen viendo las etiquetas', () => {
    expect(pestanasSoloIcono({ anchoVentana: 320, escala: 1, etiquetas: ETIQUETAS })).toBe(false);
  });

  test('a 320 px con «Más grande» (1,3, con tope 1,2): solo icono', () => {
    expect(pestanasSoloIcono({ anchoVentana: 320, escala: 1.3, etiquetas: ETIQUETAS })).toBe(true);
  });

  test('con zoom del 200 % (390 → 195 px de CSS): solo icono', () => {
    expect(pestanasSoloIcono({ anchoVentana: 195, escala: 1, etiquetas: ETIQUETAS })).toBe(true);
  });

  test('la escala se limita a compacta (1,2): 1,4 da lo mismo que 1,2', () => {
    [300, 330, 360, 390].forEach((ancho) =>
      expect(pestanasSoloIcono({ anchoVentana: ancho, escala: 1.4, etiquetas: ETIQUETAS })).toBe(
        pestanasSoloIcono({ anchoVentana: ancho, escala: 1.2, etiquetas: ETIQUETAS })
      )
    );
  });

  test('el ancho no pasa de 540 (maxWidth de la app): una ventana de 1200 decide como una de 540', () => {
    const largas = ['Etiqueta larguísima de pestaña', 'Otra', 'Más', 'Y más', 'Fin'];
    expect(pestanasSoloIcono({ anchoVentana: 1200, escala: 1, etiquetas: largas })).toBe(
      pestanasSoloIcono({ anchoVentana: 540, escala: 1, etiquetas: largas })
    );
    expect(pestanasSoloIcono({ anchoVentana: 1200, escala: 1, etiquetas: largas })).toBe(true);
  });

  test('sin ancho o sin etiquetas no oculta nada', () => {
    expect(pestanasSoloIcono({ anchoVentana: 0, escala: 1, etiquetas: ETIQUETAS })).toBe(false);
    expect(pestanasSoloIcono({ anchoVentana: 390, escala: 1, etiquetas: [] })).toBe(false);
    expect(pestanasSoloIcono()).toBe(false);
  });

  test('anchoTextoEstimado crece con la escala y suma el espaciado sin escalarlo', () => {
    expect(anchoTextoEstimado('abcd', { fontSize: 10 })).toBeCloseTo(22);
    expect(anchoTextoEstimado('abcd', { fontSize: 10, escala: 2, letterSpacing: 1 })).toBeCloseTo(48);
    expect(anchoTextoEstimado('', { fontSize: 10 })).toBe(0);
  });

  test('indicador: 56 como mucho y nunca más ancho que la pestaña − 4', () => {
    expect(anchoIndicadorPestana(78)).toBe(56);
    expect(anchoIndicadorPestana(39)).toBe(35);
    expect(anchoIndicadorPestana(undefined)).toBe(56);
  });
});

describe('BarraNavegacionInferior con el ancho y la letra reales', () => {
  test('390 px y letra normal: etiquetas visibles, sin numberOfLines ni «…»', async () => {
    ventana(390);
    await render(<BarraNavegacionInferior vistaActiva="bienvenida" onCambiarVista={jest.fn()} />);
    ETIQUETAS.forEach((t) => {
      const texto = screen.getByText(t);
      expect(texto.props.numberOfLines).toBeUndefined();
    });
  });

  test('320 px con «Más grande»: solo iconos, nombres accesibles intactos e indicador dentro de la pestaña', async () => {
    ventana(320, 568);
    fijarTamanoTexto('muy_grande');
    await render(<BarraNavegacionInferior vistaActiva="nutricion" onCambiarVista={jest.fn()} contadorHoy={3} />);
    ETIQUETAS.forEach((t) => expect(screen.queryByText(t)).toBeNull());
    expect(screen.getAllByRole('tab').map((t) => t.props.accessibilityLabel)).toEqual([
      'Inicio',
      'Entrenos, 3 registros hoy',
      'Nutrición',
      'Físico',
      'Estudio',
    ]);
    expect(screen.getByRole('tab', { name: 'Nutrición' })).toBeSelected();
  });

  test('195 px (zoom 200 %): solo iconos y el indicador mide 35', async () => {
    ventana(195, 422);
    await render(<BarraNavegacionInferior vistaActiva="bienvenida" onCambiarVista={jest.fn()} />);
    ETIQUETAS.forEach((t) => expect(screen.queryByText(t)).toBeNull());
    const indicadores = screen.getAllByTestId('indicador-pestana', { includeHiddenElements: true });
    expect(indicadores).toHaveLength(5);
    indicadores.forEach((n) => expect(StyleSheet.flatten(n.props.style).width).toBe(35));
  });

  test('cambiar a «Más grande» con la barra montada oculta las etiquetas en vivo', async () => {
    ventana(320, 640);
    await render(<BarraNavegacionInferior vistaActiva="bienvenida" onCambiarVista={jest.fn()} />);
    expect(screen.getByText('Nutrición')).toBeTruthy();
    await act(async () => fijarTamanoTexto('muy_grande'));
    expect(screen.queryByText('Nutrición')).toBeNull();
  });
});
