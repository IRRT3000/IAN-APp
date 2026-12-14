/**
 * Spec 105g: letra grande sin cortes (CA-g1 a CA-g3).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import * as RN from 'react-native';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import TarjetaCheckin from '../src/components/inicio/TarjetaCheckin';
import EstudioConCrono from '../test-utils/EstudioConCrono';
import FilaMetricas from '../src/components/base/FilaMetricas';
import { disposicionAnimo } from '../src/utils/escalaTexto';
import { fijarTamanoTexto } from '../src/utils/estadoPantalla';
import { ETIQUETAS_ANIMO } from '../src/utils/textosCheckin';
import { ALTO_BARRA_ACCION_FIJA, altoBarraPestanas } from '../src/utils/barraPestanas';
import { TOKENS } from '../src/theme/tokens';

const INSET_INFERIOR = 34;
const ventana = (dim = {}) =>
  jest.spyOn(RN.Dimensions, 'get').mockReturnValue({ width: 390, height: 844, scale: 2, fontScale: 1, ...dim });

beforeEach(async () => {
  await AsyncStorage.clear();
  ventana();
});
afterEach(() => {
  fijarTamanoTexto('normal');
  jest.restoreAllMocks();
});

const layout = (width, height = 100) => ({ nativeEvent: { layout: { x: 0, y: 0, width, height } } });
/** Todos los Text de un árbol JSON. */
const textos = (nodo, acc = []) => {
  if (!nodo || typeof nodo !== 'object') return acc;
  if (Array.isArray(nodo)) {
    nodo.forEach((n) => textos(n, acc));
    return acc;
  }
  if (nodo.type === 'Text') acc.push(nodo);
  textos(nodo.children, acc);
  return acc;
};

describe('CA-g1: ánimo en fila o en columna', () => {
  test('disposicionAnimo', () => {
    expect(disposicionAnimo({ ancho: 350, escala: 1 })).toBe('fila');
    expect(disposicionAnimo({ ancho: 288, escala: 1.4 })).toBe('columna');
    expect(disposicionAnimo({ ancho: 0, escala: 1.4 })).toBe('fila');
    expect(disposicionAnimo({ ancho: 340, escala: 1 })).toBe('fila');
  });

  test('anchos reales de la tarjeta (revisión): 316 y 286 con letra normal en fila; 288 con 1,4 en columna', () => {
    // Contenedor del ánimo a 390 px de pantalla: 316; a 360: 286; a 320: 256.
    expect(disposicionAnimo({ ancho: 316, escala: 1 })).toBe('fila');
    expect(disposicionAnimo({ ancho: 286, escala: 1 })).toBe('fila');
    expect(disposicionAnimo({ ancho: 256, escala: 1 })).toBe('fila');
    expect(disposicionAnimo({ ancho: 288, escala: 1.4 })).toBe('columna');
  });

  test('tras un layout de 288 con «Más grande» los cinco botones van en columna, sin numberOfLines', async () => {
    fijarTamanoTexto('muy_grande');
    await render(<TarjetaCheckin checkinHoy={{}} onGuardar={jest.fn()} />);
    const animos = screen.getByTestId('animos');
    expect(StyleSheet.flatten(animos.props.style).flexDirection).toBe('row');
    await fireEvent(animos, 'layout', layout(288));
    expect(StyleSheet.flatten(screen.getByTestId('animos').props.style).flexDirection).toBe('column');
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    ETIQUETAS_ANIMO.forEach((etiqueta) => {
      const nodo = screen.getByText(etiqueta);
      expect(nodo.props.numberOfLines).toBeUndefined();
    });
  });

  test('con letra normal y 350 de ancho siguen en fila', async () => {
    await render(<TarjetaCheckin checkinHoy={{}} onGuardar={jest.fn()} />);
    await fireEvent(screen.getByTestId('animos'), 'layout', layout(350));
    expect(StyleSheet.flatten(screen.getByTestId('animos').props.style).flexDirection).toBe('row');
  });
});

describe('CA-g2: barra de Estudio', () => {
  const montar = async () => {
    await render(
      <EstudioConCrono
        sesionesExternas={[]}
        materiasExternas={[{ id: 'm1', nombre: 'Historia', categoria: 'Escuela' }]}
        datosCargados
        onSesionesActualizadas={jest.fn()}
        onMateriasActualizadas={jest.fn()}
      />
    );
    await act(async () => {});
  };
  const direccion = () => StyleSheet.flatten(screen.getByTestId('fila-barra-estudio').props.style).flexDirection;

  test('con texto grande a 320 px las dos acciones se apilan con sus nombres completos', async () => {
    fijarTamanoTexto('muy_grande');
    await montar();
    await fireEvent(screen.getByTestId('barra-nueva-sesion'), 'layout', layout(320, 130));
    expect(direccion()).toBe('column');
    expect(screen.getByRole('button', { name: 'Nueva sesión de estudio' })).toHaveStyle({
      backgroundColor: TOKENS.colors.maqueta.areas.estudio.acento,
      minHeight: TOKENS.maqueta.botones.altoPrimario,
      borderRadius: TOKENS.maqueta.botones.radio,
    });
    expect(screen.getByRole('button', { name: 'Cronómetro de estudio: iniciar' })).toHaveStyle({
      backgroundColor: TOKENS.colors.maqueta.botonSecundario,
      minHeight: TOKENS.maqueta.botones.altoSecundario,
    });
    expect(screen.getByText('Cronómetro')).toBeTruthy();
  });

  test('con letra normal: a 390 en fila con texto; a 280 en fila con «Crono»', async () => {
    await montar();
    await fireEvent(screen.getByTestId('barra-nueva-sesion'), 'layout', layout(390, 85));
    expect(direccion()).toBe('row');
    expect(screen.getByText('Cronómetro')).toBeTruthy();
    await fireEvent(screen.getByTestId('barra-nueva-sesion'), 'layout', layout(280, 85));
    expect(direccion()).toBe('row');
    expect(screen.queryByText('Cronómetro')).toBeNull();
    const crono = screen.getByRole('button', { name: 'Cronómetro de estudio: iniciar' });
    expect(screen.getByText('Crono')).toBeTruthy();
    expect(crono).toHaveStyle({ minHeight: TOKENS.maqueta.botones.altoSecundario });
  });

  // Spec 304 (CA-2): el aire bajo la barra pasa de spacing.md a spacing.xl.
  test('el hueco de la lista usa el alto medido de la barra', async () => {
    fijarTamanoTexto('muy_grande');
    await montar();
    const relleno = () => StyleSheet.flatten(screen.getByTestId('lista-estudio').props.contentContainerStyle).paddingBottom;
    expect(relleno()).toBe(altoBarraPestanas(INSET_INFERIOR) + ALTO_BARRA_ACCION_FIJA + TOKENS.spacing.xl);
    await fireEvent(screen.getByTestId('barra-nueva-sesion'), 'layout', layout(390, 160));
    expect(relleno()).toBe(altoBarraPestanas(INSET_INFERIOR) + 160 + TOKENS.spacing.xl);
  });
});

describe('CA-g3: FilaMetricas con la escala efectiva', () => {
  const ITEMS = [
    { etiqueta: 'PROTEÍNA', valor: '120', unidad: 'g' },
    { etiqueta: 'Ejercicios', valor: '4' },
    { etiqueta: 'Volumen', valor: '3200', unidad: 'kg' },
  ];
  const fila = () => screen.toJSON();

  test('con fontScale 1 y «Más grande» (1,3) envuelve', async () => {
    fijarTamanoTexto('muy_grande');
    await render(<FilaMetricas items={ITEMS} />);
    expect(StyleSheet.flatten(fila().props.style).flexWrap).toBe('wrap');
  });

  test('con fontScale 1 y letra normal a 340 de ancho envuelve (no parte «EJERCICIOS»)', async () => {
    ventana({ width: 340 });
    await render(<FilaMetricas items={ITEMS} />);
    expect(StyleSheet.flatten(fila().props.style).flexWrap).toBe('wrap');
  });

  test('con fontScale 1 y letra normal no envuelve', async () => {
    await render(<FilaMetricas items={ITEMS} />);
    expect(StyleSheet.flatten(fila().props.style).flexWrap).toBeUndefined();
  });

  test('la etiqueta de Metrica no tiene numberOfLines', async () => {
    fijarTamanoTexto('muy_grande');
    await render(<FilaMetricas items={ITEMS} />);
    const etiquetas = textos(screen.toJSON()).filter((t) => ITEMS.some((i) => i.etiqueta === t.children?.[0]));
    expect(etiquetas).toHaveLength(3);
    etiquetas.forEach((t) => expect(t.props.numberOfLines).toBeUndefined());
  });
});
