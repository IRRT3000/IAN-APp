/**
 * Spec 276: la porción parte de lo corregido (CA-1, CA-2), pregunta ante macros imposibles (CA-3, CA-4) y
 * «Lo que más comes» en «Buscar plato» (CA-5 a CA-7).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import ModalComidaManual from '../src/components/ModalComidaManual';
import HojaBuscarPlato, { etiquetaResultado } from '../src/components/nutricion/HojaBuscarPlato';
import * as alertas from '../src/utils/alertUtils';
import { macrosImposibles } from '../src/utils/validacionComida';
import { comidasRecientes } from '../src/utils/comidasRecientes';
import { buscarPlatos } from '../src/utils/buscarPlatos';

const TORTA = { id: 'c1', nombre: 'Torta de milanesa', tipo: 'Comida', calorias: 650, proteinas: 30, carbohidratos: 60, grasas: 20, porcion: 1 };

const montar = (props = {}) =>
  render(<ModalComidaManual visible tipoInicial="Comida" onCerrar={jest.fn()} onGuardar={jest.fn()} {...props} />);

const valor = (etiqueta) => screen.getByLabelText(etiqueta).props.value;
const campos = () => [
  valor('Calorías en kilocalorías'),
  valor('Proteínas en gramos'),
  valor('Carbohidratos en gramos'),
  valor('Grasas en gramos'),
];
const escribir = (etiqueta, texto) => fireEvent.changeText(screen.getByLabelText(etiqueta), texto);
const porcion = (nombre) => fireEvent.press(screen.getByRole('radio', { name: nombre }));

let espiaAlerta;
beforeEach(() => {
  espiaAlerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
});
afterEach(() => {
  espiaAlerta.mockRestore();
});

describe('CA-1 y CA-2: la porción parte de lo que ves', () => {
  test('macros corregidos y «1», «2», «½»; guardar tras «1» guarda lo corregido', async () => {
    const onGuardar = jest.fn();
    await montar({ comidaInicial: TORTA, onGuardar });
    await escribir('Proteínas en gramos', '45');
    await escribir('Calorías en kilocalorías', '710');
    await porcion('1 porción');
    expect(campos()).toEqual(['710', '45', '60', '20']);
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(onGuardar).toHaveBeenCalledWith(
      expect.objectContaining({ calorias: 710, proteinas: 45, carbohidratos: 60, grasas: 20, porcion: 1 }),
      'Comida'
    );
    await porcion('2 porciones');
    expect(campos()).toEqual(['1420', '90', '120', '40']);
    await porcion('½ porción');
    expect(campos()).toEqual(['355', '22,5', '30', '10']);
  });

  test('kcal cambiadas tras una porción: se divide por esa escala, no por la porción anterior', async () => {
    await montar({ comidaInicial: TORTA });
    await escribir('Proteínas en gramos', '45');
    await escribir('Calorías en kilocalorías', '710');
    await porcion('1 porción');
    await escribir('Calorías en kilocalorías', '1420');
    expect(campos()).toEqual(['1420', '90', '120', '40']);
    await escribir('Proteínas en gramos', '100');
    await porcion('1 porción');
    expect(campos()).toEqual(['710', '50', '60', '20']);
  });

  test('kcal vacías, macro a mano, porción y luego kcal: sin NaN ni Infinity', async () => {
    await montar({ comidaInicial: TORTA });
    await escribir('Calorías en kilocalorías', '');
    await escribir('Proteínas en gramos', '45');
    await porcion('1 porción');
    await escribir('Calorías en kilocalorías', '500');
    expect(campos()).toEqual(['500', '45', '60', '20']);
    expect(campos().join(' ')).not.toMatch(/NaN|Infinity/);
  });

  test('CA-2: solo kcal cambiadas, «1» vuelve a lo guardado', async () => {
    await montar({ comidaInicial: TORTA });
    await escribir('Calorías en kilocalorías', '1300');
    expect(campos()).toEqual(['1300', '60', '120', '40']);
    await porcion('1 porción');
    expect(campos()).toEqual(['650', '30', '60', '20']);
  });
});

describe('CA-3: macrosImposibles', () => {
  test('ejemplos', () => {
    const r = macrosImposibles({ calorias: '100', proteinas: '500', carbohidratos: '30', grasas: '12,5' });
    expect(Math.abs(r - 2233)).toBeLessThanOrEqual(1);
    expect(macrosImposibles({ calorias: '600', proteinas: '100', carbohidratos: '100', grasas: '5,6' })).toBeNull();
    expect(macrosImposibles({ calorias: '', proteinas: '500' })).toBeNull();
  });
});

describe('CA-4: pregunta antes de guardar', () => {
  const crear = async (kcal, p, c, g) => {
    const onGuardar = jest.fn();
    await montar({ onGuardar });
    await escribir('Nombre del plato, obligatorio', 'Batido');
    await escribir('Calorías en kilocalorías', kcal);
    await escribir('Proteínas en gramos', p);
    await escribir('Carbohidratos en gramos', c);
    await escribir('Grasas en gramos', g);
    const boton = screen.getByRole('button', { name: 'Guardar en mi día' });
    return { onGuardar, boton };
  };
  const botonDialogo = (texto) => espiaAlerta.mock.calls.at(-1)[2].find((b) => b.text === texto);

  test('diálogo con sus textos; «Revisar» no guarda y suelta el candado', async () => {
    const { onGuardar, boton } = await crear('100', '500', '30', '12,5');
    await fireEvent.press(boton);
    await fireEvent.press(boton);
    expect(espiaAlerta).toHaveBeenCalledTimes(1);
    expect(espiaAlerta).toHaveBeenCalledWith(
      'Las calorías no cuadran',
      'Escribiste 100 kcal, pero tus macros suman unas 2233 kcal.',
      expect.any(Array)
    );
    expect(espiaAlerta.mock.calls[0][2].map((b) => b.text)).toEqual(['Revisar', 'Usar 2233 kcal', 'Guardar igual']);
    await act(async () => botonDialogo('Revisar').onPress());
    expect(onGuardar).not.toHaveBeenCalled();
    await fireEvent.press(boton);
    expect(espiaAlerta).toHaveBeenCalledTimes(2);
  });

  test('«Usar 2233 kcal» y «Guardar igual»', async () => {
    const { onGuardar, boton } = await crear('100', '500', '30', '12,5');
    await fireEvent.press(boton);
    await act(async () => botonDialogo('Usar 2233 kcal').onPress());
    expect(onGuardar).toHaveBeenLastCalledWith(expect.objectContaining({ calorias: 2233, proteinas: 500 }), 'Comida');
    await fireEvent.press(boton);
    await act(async () => botonDialogo('Guardar igual').onPress());
    expect(onGuardar).toHaveBeenLastCalledWith(expect.objectContaining({ calorias: 100, proteinas: 500 }), 'Comida');
  });

  test('sin desvío grande se guarda directo', async () => {
    const { onGuardar, boton } = await crear('600', '100', '100', '5,6');
    await fireEvent.press(boton);
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(onGuardar).toHaveBeenCalledWith(expect.objectContaining({ calorias: 600 }), 'Comida');
  });
});

const HOY = '2026-12-03';
const comida = (nombre, fecha, creadoEn) => ({ nombre, fecha, creadoEn, calorias: 300, proteinas: 12, carbohidratos: 40, grasas: 8 });
const COMIDAS = [
  comida('Avena con leche', '2026-12-02', 1),
  comida('Torta', '2026-12-02', 2),
  comida('Avena con leche', '2026-12-01', 3),
  comida('avena con  leche', '2026-11-30', 4),
  comida('Torta', '2026-11-29', 5),
  comida('Pizza', '2026-11-28', 6),
];

describe('CA-5: contarVeces', () => {
  test('con la opción añade veces; sin ella la salida no cambia', () => {
    const sin = comidasRecientes(COMIDAS, HOY, { dias: 180, max: 500, macrosExactas: true });
    expect(sin.every((r) => !('veces' in r))).toBe(true);
    const con = comidasRecientes(COMIDAS, HOY, { dias: 180, max: 500, macrosExactas: true, contarVeces: true });
    expect(con.map((r) => [r.nombre, r.veces])).toEqual([
      ['Torta', 2],
      ['Avena con leche', 3],
      ['Pizza', 1],
    ]);
    expect(con.map(({ veces, ...resto }) => resto)).toEqual(sin);
  });
});

describe('CA-6: buscarPlatos sin texto', () => {
  const historial = comidasRecientes(COMIDAS, HOY, { dias: 180, max: 500, macrosExactas: true, contarVeces: true });

  test('primero lo que más comes, por veces', () => {
    const r = buscarPlatos('', { historial });
    expect(r.slice(0, 2).map((x) => [x.nombre, x.origen])).toEqual([
      ['Avena con leche', 'frecuente'],
      ['Torta', 'frecuente'],
    ]);
    expect(r.filter((x) => x.origen === 'comun')).toHaveLength(8);
  });

  test('con Mis comidas llenas el total sigue en max: 9 mias, 3 frecuentes, 8 destacados', () => {
    const misComidas = Array.from({ length: 30 }, (_, i) => ({ id: `m${i}`, nombre: `Mía ${i}`, kcal: 100, proteinas: 1, carbohidratos: 1, grasas: 1 }));
    const tres = [
      { nombre: 'Uno', calorias: 100, veces: 2 },
      { nombre: 'Dos', calorias: 100, veces: 4 },
      { nombre: 'Tres', calorias: 100, veces: 3 },
      { nombre: 'Cuatro', calorias: 100, veces: 2 },
    ];
    const r = buscarPlatos('', { misComidas, historial: tres });
    expect(r).toHaveLength(20);
    expect(r.filter((x) => x.origen === 'mias')).toHaveLength(9);
    expect(r.filter((x) => x.origen === 'frecuente').map((x) => x.nombre)).toEqual(['Dos', 'Tres', 'Uno']);
    expect(r.filter((x) => x.origen === 'comun')).toHaveLength(8);
  });

  test('los de Mis comidas no se repiten como frecuentes', () => {
    const r = buscarPlatos('', { misComidas: [{ id: 'a', nombre: 'Avena con leche', kcal: 300 }], historial });
    expect(r.filter((x) => x.origen === 'frecuente').map((x) => x.nombre)).toEqual(['Torta']);
  });
});

describe('CA-7: la hoja', () => {
  test('«Lo que más comes» antes de «Platos frecuentes», con la avena arriba', async () => {
    const historial = comidasRecientes(COMIDAS, HOY, { dias: 180, max: 500, macrosExactas: true, contarVeces: true });
    await render(<HojaBuscarPlato visible misComidas={[]} historial={historial} onCerrar={jest.fn()} onElegir={jest.fn()} />);
    await act(async () => {});
    const encabezados = screen.getAllByRole('header').map((n) => n.props.children);
    expect(encabezados.indexOf('Lo que más comes')).toBeGreaterThanOrEqual(0);
    expect(encabezados.indexOf('Lo que más comes')).toBeLessThan(encabezados.indexOf('Platos frecuentes'));
    expect(screen.getByRole('button', { name: 'Avena con leche, 300 kilocalorías, de lo que más comes' })).toBeTruthy();
  });

  test('nombre accesible de un frecuente', () => {
    const etiqueta = etiquetaResultado({ nombre: 'Avena', kcal: 300, origen: 'frecuente' });
    expect(etiqueta.endsWith(', de lo que más comes')).toBe(true);
    expect(etiqueta).not.toMatch(/aproximado/);
  });
});
