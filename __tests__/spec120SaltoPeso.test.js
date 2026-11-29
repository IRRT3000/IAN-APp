/**
 * Spec 120 (CA-3): «¿Seguro?» al anotar el peso corporal con un salto de más de 5 kg.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import CambioFisicoView from '../src/components/CambioFisicoView';
import * as alertUtils from '../src/utils/alertUtils';
import { cargarCambiosFisicos, guardarPerfilCompletoUsuario, obtenerFechaLocal } from '../src/services/storage';
import { registroAnteriorPeso, saltoPesoCorporal } from '../src/utils/saltoPeso';
import { sumarDias } from '../src/utils/tendenciaPeso';

const NBSP = ' ';
const registro = (id, fecha, pesoKg, creadoEn = 1) => ({
  id,
  fecha,
  hora12h: '08:00',
  momentoDia: 'En ayunas',
  pesoKg,
  alturaCm: 178,
  soloPeso: true,
  urisFotos: [],
  cantidadFotos: 0,
  creadoEn,
});

describe('saltoPesoCorporal', () => {
  const registros = [registro('a', '2026-11-28', 72.2), registro('b', '2026-11-20', 75)];

  test('con un registro anterior de 72,2 devuelve el texto del RF-3', () => {
    expect(saltoPesoCorporal(78.4, registros, '2026-11-29')).toEqual({
      titulo: '¿Seguro que es correcto?',
      mensaje: `78,4${NBSP}kg son 6,2${NBSP}kg más que tu último registro (72,2${NBSP}kg).`,
    });
  });

  test('«menos» si baja; 4,9 kg y 5,0 kg exactos no preguntan; sin registros, null', () => {
    expect(saltoPesoCorporal(66, registros, '2026-11-29').mensaje).toContain('6,2 kg menos');
    expect(saltoPesoCorporal(77.1, registros, '2026-11-29')).toBeNull();
    expect(saltoPesoCorporal(77.2, registros, '2026-11-29')).toBeNull();
    expect(saltoPesoCorporal(78.4, [], '2026-11-29')).toBeNull();
    expect(saltoPesoCorporal(78.4, undefined, '2026-11-29')).toBeNull();
  });

  test('compara con el registro más cercano en o antes de la fecha (y el más nuevo del mismo día)', () => {
    // Un día pasado: el del 28 queda después y no cuenta.
    expect(registroAnteriorPeso(registros, '2026-11-25').id).toBe('b');
    expect(saltoPesoCorporal(78.4, registros, '2026-11-25')).toBeNull();
    expect(registroAnteriorPeso(registros, '2026-11-10')).toBeNull();
    const mismoDia = [registro('x', '2026-11-28', 70, 1), registro('y', '2026-11-28', 80, 5)];
    expect(registroAnteriorPeso(mismoDia, '2026-11-28').id).toBe('y');
  });
});

describe('En Físico', () => {
  const PERFIL = {
    nombre: 'Prueba',
    sexo: 'Hombre',
    fechaNacimiento: '1996-05-10',
    alturaCm: 178,
    pesoKgBase: 72,
    fechaInicioEntreno: '2024-02-01',
    objetivo: 'Recomposición',
    onboardingCompletado: true,
  };
  let espiaAlerta;
  beforeEach(async () => {
    await AsyncStorage.clear();
    espiaAlerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
    await guardarPerfilCompletoUsuario(PERFIL);
  });
  afterEach(() => espiaAlerta.mockRestore());

  const montarYAnotar = async (kgTexto) => {
    const ayer = sumarDias(obtenerFechaLocal(), -1);
    await render(
      <CambioFisicoView
        cambiosExternos={[registro('a', ayer, 72.2)]}
        entrenamientosHoy={[]}
        comidasHoy={[]}
        perfilExterno={PERFIL}
        perfilUsuario={PERFIL}
        onCambioFisicoActualizado={jest.fn()}
        onPerfilActualizado={jest.fn()}
      />
    );
    await act(async () => {});
    await fireEvent.press(screen.getByRole('button', { name: 'Anotar peso sin fotos' }));
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos'), kgTexto);
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar peso' }));
    await act(async () => {});
  };

  test('con un salto, «Revisar» no guarda y «Guardar igual» sí', async () => {
    await montarYAnotar('78,4');
    expect(espiaAlerta).toHaveBeenCalledTimes(1);
    const [titulo, mensaje, botones] = espiaAlerta.mock.calls[0];
    expect(titulo).toBe('¿Seguro que es correcto?');
    expect(mensaje).toBe(`78,4${NBSP}kg son 6,2${NBSP}kg más que tu último registro (72,2${NBSP}kg).`);
    expect(botones.map((b) => b.text)).toEqual(['Revisar', 'Guardar igual']);
    expect(botones[0].style).toBe('cancel');
    expect(botones[0].onPress).toBeUndefined();
    expect(await cargarCambiosFisicos()).toEqual([]);
    // El modal sigue abierto para revisar.
    expect(screen.getByLabelText('Peso en kilogramos')).toBeTruthy();
    await act(async () => botones[1].onPress());
    const guardados = await cargarCambiosFisicos();
    expect(guardados).toHaveLength(1);
    expect(guardados[0].pesoKg).toBe(78.4);
    expect(screen.queryByLabelText('Peso en kilogramos')).toBeNull();
  });

  test('sin salto guarda sin preguntar', async () => {
    await montarYAnotar('74');
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect((await cargarCambiosFisicos())[0].pesoKg).toBe(74);
  });
});
