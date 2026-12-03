/**
 * Spec 298: Físico con historial corto (CA-1) y «Borrar» sin caja en las filas de solo peso (CA-2, CA-3).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import CambioFisicoView from '../src/components/CambioFisicoView';
import BotonBorrar, { __reiniciarDobleToqueParaTests } from '../src/components/base/BotonBorrar';
import { FILAS_HISTORIAL_CORTO } from '../src/components/cambioFisico/useEstadoCambioFisico';
import { __encenderGuardasParaTests } from '../src/utils/guardaToqueFantasma';
import { TOKENS } from '../src/theme/tokens';

// Pesos de días distintos, del 1 al n de noviembre: 70,1 kg, 70,2 kg…
const pesos = (n) =>
  Array.from({ length: n }, (_, i) => ({
    id: `p${i + 1}`,
    fecha: `2026-11-${String(i + 1).padStart(2, '0')}`,
    pesoKg: 70 + (i + 1) / 10,
    soloPeso: true,
    creadoEn: i + 1,
  }));
const filas = () => screen.queryAllByLabelText(/^Peso: .* kilogramos$/);
const toque = (timestamp) => ({ nativeEvent: { timestamp } });
const plano = (boton) => StyleSheet.flatten(boton.props.style) || {};
const PRESION = { nativeEvent: { timestamp: 0, touches: [], changedTouches: [], pageX: 0, pageY: 0, locationX: 0, locationY: 0 }, persist() {}, currentTarget: { measure() {} } };

const montar = async (registros) => {
  await render(
    <CambioFisicoView cambiosExternos={registros} onCambioFisicoActualizado={jest.fn()} onPerfilActualizado={jest.fn()} />
  );
  await act(async () => {});
};

beforeEach(async () => {
  await AsyncStorage.clear();
  __reiniciarDobleToqueParaTests();
  __encenderGuardasParaTests(false);
});

describe('CA-1: historial corto', () => {
  test('el corte es de 5 filas', () => {
    expect(FILAS_HISTORIAL_CORTO).toBe(5);
  });

  test('con 7 registros: 5 filas y «Ver todo el historial (7)»; tocar alterna 7 / 5', async () => {
    await montar(pesos(7));
    expect(filas()).toHaveLength(5);
    // Las más recientes primero.
    expect(screen.getByLabelText('Peso: 70,7 kilogramos')).toBeTruthy();
    expect(screen.queryByLabelText('Peso: 70,2 kilogramos')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Ver todo el historial (7)' }));
    expect(filas()).toHaveLength(7);
    const menos = screen.getByRole('button', { name: 'Ver menos' });
    expect(screen.queryByRole('button', { name: /Ver todo el historial/ })).toBeNull();
    await fireEvent.press(menos);
    expect(filas()).toHaveLength(5);
    expect(screen.getByRole('button', { name: 'Ver todo el historial (7)' })).toBeTruthy();
  });

  test.each([3, 5])('con %i registros no hay fila «Ver todo»', async (n) => {
    await montar(pesos(n));
    expect(filas()).toHaveLength(n);
    expect(screen.queryByRole('button', { name: /Ver todo el historial|Ver menos/ })).toBeNull();
  });
});

describe('CA-2: BotonBorrar con soloIcono', () => {
  test('sin texto visible, sin fondo en reposo, 44 × 44 y al presionar surfaceInteractive', async () => {
    await render(<BotonBorrar que="peso de 79,6 kg" onBorrar={jest.fn()} soloIcono />);
    const boton = screen.getByRole('button', { name: 'Borrar peso de 79,6 kg' });
    expect(screen.queryByText('Borrar')).toBeNull();
    const reposo = plano(boton);
    expect(reposo.backgroundColor).toBeUndefined();
    expect(reposo.width).toBeGreaterThanOrEqual(TOKENS.touchTarget.minSize);
    expect(reposo.height).toBeGreaterThanOrEqual(TOKENS.touchTarget.minSize);
    // Al presionar (como en spec286PiezasSinCaja).
    await fireEvent(boton, 'responderGrant', PRESION);
    expect(plano(boton).backgroundColor).toBe(TOKENS.colors.surfaceInteractive);
  });

  test('conserva el doble toque: dos toques a menos del margen borran una vez', async () => {
    __encenderGuardasParaTests();
    const borrar = jest.fn(async () => {});
    await render(<BotonBorrar que="peso de 79,6 kg" onBorrar={borrar} soloIcono />);
    const boton = screen.getByRole('button', { name: 'Borrar peso de 79,6 kg' });
    await fireEvent.press(boton, toque(10000));
    await fireEvent.press(boton, toque(10120));
    expect(borrar).toHaveBeenCalledTimes(1);
    await fireEvent.press(boton, toque(11000));
    expect(borrar).toHaveBeenCalledTimes(2);
  });

  // Spec 295 (CA-7): la variante normal pasó a botón de texto rojo sin fondo.
  test('sin soloIcono: texto «Borrar» en danger y sin fondo', async () => {
    await render(<BotonBorrar que="Pollo" onBorrar={jest.fn()} />);
    const boton = screen.getByRole('button', { name: 'Borrar Pollo' });
    expect(StyleSheet.flatten(screen.getByText('Borrar').props.style).color).toBe(TOKENS.colors.danger);
    expect(Array.isArray(boton.props.style)).toBe(true);
    expect(plano(boton).backgroundColor).toBeUndefined();
  });
});

describe('CA-3: solo las filas de solo peso usan soloIcono', () => {
  test('en Físico las filas de solo peso no pintan el texto «Borrar»', async () => {
    await montar(pesos(3));
    expect(screen.getAllByRole('button', { name: /^Borrar peso de / })).toHaveLength(3);
    expect(screen.queryByText('Borrar')).toBeNull();
  });

  // Spec 293 (CA-6): las filas de comida de Nutrición también usan la papelera sola.
  test('estático: <BotonBorrar soloIcono> solo en las filas de solo peso y en las de comida', () => {
    const raiz = path.join(process.cwd(), 'src');
    const usos = [];
    const recorrer = (dir) => {
      for (const nombre of fs.readdirSync(dir)) {
        const ruta = path.join(dir, nombre);
        if (fs.statSync(ruta).isDirectory()) recorrer(ruta);
        else if (/\.(js|jsx)$/.test(nombre)) {
          const bloques = fs.readFileSync(ruta, 'utf8').match(/<BotonBorrar\b[\s\S]*?\/>/g) || [];
          bloques.filter((b) => /\bsoloIcono\b/.test(b)).forEach(() => usos.push(path.relative(raiz, ruta)));
        }
      }
    };
    recorrer(raiz);
    expect(usos.sort()).toEqual([path.join('components', 'NutricionView.jsx'), path.join('components', 'cambioFisico', 'renderizarTarjetaCambio.js')].sort());
  });
});
