/**
 * Spec 154: la celebración del récord. La franja programa la anticipación y el squash & stretch con las
 * duraciones previstas, la cifra cuenta desde el récord anterior y salen chispas al asentarse; con
 * «Quitar animaciones» no se mueve nada; y hay un solo háptico por récord (también en Live Mode).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import fs from 'fs';
import path from 'path';
import { act, render, screen } from '@testing-library/react-native';
import * as Reanimated from 'react-native-reanimated';
import FranjaMetaCumplida, { CELEBRACION, textoNuevoRecord } from '../src/components/entrenamientos/FranjaMetaCumplida';
import ContadorAnimado from '../src/components/base/ContadorAnimado';
import { fijarQuitarAnimaciones } from '../src/utils/estadoPantalla';
import { mejorPesoAnterior } from '../src/utils/progresoEjercicio';

const TEXTO = textoNuevoRecord('Sentadilla', 70);
const montar = (props = {}) =>
  render(<FranjaMetaCumplida texto={TEXTO} ejercicio="Sentadilla" peso={70} pesoAnterior={60} {...props} />);

let secuencia;
let tiempo;
let resorte;
beforeEach(() => {
  secuencia = jest.spyOn(Reanimated, 'withSequence');
  tiempo = jest.spyOn(Reanimated, 'withTiming');
  resorte = jest.spyOn(Reanimated, 'withSpring');
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
  fijarQuitarAnimaciones(false);
});

describe('CA-1: anticipación y squash & stretch', () => {
  it('programa 0.96 en 80 ms, 1.05 y resorte a 1, sin pasar de 450 ms', async () => {
    await montar();
    expect(secuencia).toHaveBeenCalledTimes(1);
    expect(tiempo).toHaveBeenCalledWith(CELEBRACION.escalaAnticipacion, expect.objectContaining({ duration: 80 }));
    expect(tiempo).toHaveBeenCalledWith(
      CELEBRACION.escalaEstiramiento,
      expect.objectContaining({ duration: CELEBRACION.estiramientoMs })
    );
    expect(resorte).toHaveBeenCalledWith(1, CELEBRACION.resorte);
    expect(CELEBRACION.escalaAnticipacion).toBe(0.96);
    expect(CELEBRACION.escalaEstiramiento).toBe(1.05);
    // La duración real del resorte es 1,5 veces la perceptual (Reanimated).
    const total = CELEBRACION.anticipacionMs + CELEBRACION.estiramientoMs + CELEBRACION.resorte.duration * 1.5;
    expect(total).toBeLessThanOrEqual(450);
    expect(CELEBRACION.entradaMs).toBeLessThanOrEqual(450);
  });
});

describe('CA-2 y CA-3: al asentarse cuenta la cifra, salen chispas y avisa una vez', () => {
  it('a los 450 ms llama a onAsentado una vez, cuenta de 60 a 70 en 400 ms y monta 7 chispas de 600 ms', async () => {
    jest.useFakeTimers();
    const onAsentado = jest.fn();
    await montar({ onAsentado });
    expect(onAsentado).not.toHaveBeenCalled();
    expect(screen.queryByTestId('chispas-record')).toBeNull();
    // Antes de asentarse la cifra está en el récord anterior.
    expect(screen.getByTestId('cifra-record').props.children).toBe('60');

    await act(async () => {
      jest.advanceTimersByTime(CELEBRACION.entradaMs);
    });
    expect(onAsentado).toHaveBeenCalledTimes(1);
    expect(tiempo).toHaveBeenCalledWith(70, expect.objectContaining({ duration: CELEBRACION.contadorMs }));
    expect(CELEBRACION.contadorMs).toBeLessThanOrEqual(400);
    const chispas = screen.getByTestId('chispas-record');
    expect(chispas.children).toHaveLength(CELEBRACION.numChispas);
    expect(CELEBRACION.numChispas).toBeGreaterThanOrEqual(6);
    expect(CELEBRACION.numChispas).toBeLessThanOrEqual(8);
    expect(tiempo).toHaveBeenCalledWith(1, expect.objectContaining({ duration: CELEBRACION.chispasMs }));
    expect(CELEBRACION.chispasMs).toBeLessThanOrEqual(600);

    await act(async () => {
      jest.advanceTimersByTime(2000);
    });
    expect(onAsentado).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText(TEXTO)).toBeTruthy();
  });

  it('la franja de la meta semanal entra igual pero sin cifra ni chispas', async () => {
    jest.useFakeTimers();
    await render(<FranjaMetaCumplida />);
    expect(secuencia).toHaveBeenCalledTimes(1);
    await act(async () => {
      jest.advanceTimersByTime(CELEBRACION.entradaMs);
    });
    expect(screen.queryByTestId('cifra-record')).toBeNull();
    expect(screen.queryByTestId('chispas-record')).toBeNull();
  });
});

describe('CA-4: con «Quitar animaciones»', () => {
  it('no anima, muestra la cifra final, no monta chispas y avisa al montar', async () => {
    fijarQuitarAnimaciones(true);
    const onAsentado = jest.fn();
    await montar({ onAsentado });
    expect(secuencia).not.toHaveBeenCalled();
    expect(resorte).not.toHaveBeenCalled();
    expect(tiempo).not.toHaveBeenCalled();
    expect(onAsentado).toHaveBeenCalledTimes(1);
    expect(screen.getByText(TEXTO)).toBeTruthy();
    expect(screen.queryByTestId('chispas-record')).toBeNull();
  });
});

describe('ContadorAnimado: `desde` y `duracion`', () => {
  it('arranca en `desde` y anima con la duración dada', async () => {
    await render(<ContadorAnimado valor={72.5} desde={60} duracion={300} testID="c" />);
    expect(screen.getByTestId('c').props.children).toBe('60');
    expect(tiempo).toHaveBeenCalledWith(72.5, expect.objectContaining({ duration: 300 }));
  });

  it('con «Quitar animaciones» pinta el valor exacto (con decimales)', async () => {
    fijarQuitarAnimaciones(true);
    await render(<ContadorAnimado valor={72.5} desde={60} formato={(v) => String(v).replace('.', ',')} />);
    expect(screen.getByText('72,5')).toBeTruthy();
  });
});

describe('mejorPesoAnterior', () => {
  const reg = (fecha, peso) => ({
    id: fecha,
    ejercicio: 'Sentadilla',
    fecha,
    seriesDetalle: [{ serie: 1, peso, repeticiones: 5 }],
  });
  it('da el mejor peso de los días anteriores y 0 sin historial', () => {
    const lista = [reg('2026-11-01', 60), reg('2026-11-05', 65), reg('2026-11-10', 80)];
    expect(mejorPesoAnterior(lista, 'Sentadilla', '2026-11-08')).toBe(65);
    expect(mejorPesoAnterior(lista, 'Sentadilla', '2026-11-01')).toBe(0);
    expect(mejorPesoAnterior([], 'Sentadilla', '2026-11-08')).toBe(0);
  });
});

describe('CA-3: un solo háptico por récord (estático)', () => {
  const leer = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
  it('comprobarRecord solo vibra si la franja no se monta; si no, vibra la franja al asentarse y Live Mode omite su háptico', () => {
    const vista = leer('src/components/EntrenamientosView.jsx');
    const inicio = vista.indexOf('const comprobarRecord');
    const fin = vista.indexOf('const cerrarEdicion');
    const cuerpo = vista.slice(inicio, fin);
    expect(cuerpo.match(/vibrar\w*\(/g)).toEqual(['vibrarRecord(']);
    expect(cuerpo).toMatch(/if \(fecha !== fechaVisible\) vibrarRecord\(marca\);/);
    expect(vista).toMatch(/onAsentado=\{\(\) => vibrarRecord\(/);
    const live = leer('src/components/LiveModeModal.jsx');
    expect(live).toMatch(/if \(!hayRecord\) vibrarEjercicioCompletado\(\);/);
  });
});
