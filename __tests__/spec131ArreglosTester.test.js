/**
 * Spec 131: arreglos de los fallos que encontró el tester que intentó romper la app.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import {
  STORAGE_KEY,
  STORAGE_KEY_COMIDAS,
  STORAGE_KEY_CAMBIOS_FISICOS,
  cargarEntrenamientos,
  cargarComidas,
  cargarCambiosFisicos,
  __reiniciarCopiasDanadasParaTests,
} from '../src/services/storage';
import { cargarSesionesEstudio, claveSesionesDeMes } from '../src/services/estudioStorage';
import { restaurarRespaldo } from '../src/services/respaldo';
import { suscribirCambioHabitos } from '../src/utils/avisoHabitos';
import {
  MARGEN_TOQUE_FANTASMA_MS,
  __encenderGuardasParaTests,
  esToqueDemasiadoPronto,
  guardasActivas,
} from '../src/utils/guardaToqueFantasma';
import BotonBorrar, {
  __reiniciarDobleToqueParaTests,
  esDobleToqueBorrado,
} from '../src/components/base/BotonBorrar';
import ModalAnotarPeso from '../src/components/cambioFisico/ModalAnotarPeso';
import { fechaEncabezado } from '../src/utils/etiquetasFecha';

const toque = (timestamp) => ({ nativeEvent: { timestamp } });

beforeEach(async () => {
  await AsyncStorage.clear();
  __reiniciarCopiasDanadasParaTests();
  __reiniciarDobleToqueParaTests();
  __encenderGuardasParaTests(false);
});

afterEach(() => {
  jest.restoreAllMocks();
  __encenderGuardasParaTests(false);
});

const copiasDanadas = async (clave) =>
  (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(`${clave}:corrupto:`));

describe('A1: una clave de historial dañada no se pierde al guardar', () => {
  test.each([
    ['entrenamientos', STORAGE_KEY, cargarEntrenamientos],
    ['comidas', STORAGE_KEY_COMIDAS, cargarComidas],
    ['cambios físicos', STORAGE_KEY_CAMBIOS_FISICOS, cargarCambiosFisicos],
  ])('%s: un JSON truncado se aparta como copia y la lectura da []', async (_n, clave, cargar) => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const crudo = '[{"id":"a1","fecha":"2026-11-20"},{"id":"a2","fe';
    await AsyncStorage.setItem(clave, crudo);
    expect(await cargar()).toEqual([]);
    const copias = await copiasDanadas(clave);
    expect(copias).toHaveLength(1);
    expect(await AsyncStorage.getItem(copias[0])).toBe(crudo);
    // Leer otra vez lo mismo no crea otra copia.
    await cargar();
    expect(await copiasDanadas(clave)).toHaveLength(1);
  });

  test('un valor que no es un arreglo también se aparta', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await AsyncStorage.setItem(STORAGE_KEY_COMIDAS, '{"id":"x"}');
    expect(await cargarComidas()).toEqual([]);
    expect(await copiasDanadas(STORAGE_KEY_COMIDAS)).toHaveLength(1);
  });

  test('un null dentro del arreglo se descarta y no tumba el resto', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const entreno = { id: 'e1', fecha: '2026-11-20', ejercicio: 'Sentadilla', series: 1, repeticiones: 5, peso: 100 };
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([null, 7, 'x', [], entreno]));
    const lista = await cargarEntrenamientos();
    expect(lista).toHaveLength(1);
    expect(lista[0].id).toBe('e1');
    expect(await copiasDanadas(STORAGE_KEY)).toHaveLength(0);
  });
});

describe('B7: un null en un mes de Estudio no oculta todas las sesiones', () => {
  test('las sesiones legibles siguen saliendo', async () => {
    const s1 = { id: 's1', fecha: '2026-11-20', materiaId: 'm1', minutos: 30, creadaEn: 1 };
    const s2 = { id: 's2', fecha: '2026-11-21', materiaId: 'm1', minutos: 20, creadaEn: 2 };
    await AsyncStorage.setItem(claveSesionesDeMes('2026-11-01'), JSON.stringify([null, s1, { id: 'sinFecha' }, s2]));
    const sesiones = await cargarSesionesEstudio();
    expect(sesiones.map((s) => s.id)).toEqual(['s2', 's1']);
  });
});

describe('Guardas de toque fantasma', () => {
  test('en Jest van apagadas salvo que una prueba las encienda', () => {
    expect(guardasActivas()).toBe(false);
    expect(esToqueDemasiadoPronto(1000, 1100)).toBe(false);
    __encenderGuardasParaTests();
    expect(guardasActivas()).toBe(true);
    expect(esToqueDemasiadoPronto(1000, 1100)).toBe(true);
    expect(esToqueDemasiadoPronto(1000, 1000 + MARGEN_TOQUE_FANTASMA_MS)).toBe(false);
    expect(esToqueDemasiadoPronto(null, 1100)).toBe(false);
  });

  test('A2: dos toques de Borrar a menos de 400 ms son un doble toque', () => {
    __encenderGuardasParaTests();
    expect(esDobleToqueBorrado(toque(5000))).toBe(false);
    expect(esDobleToqueBorrado(toque(5150))).toBe(true);
    expect(esDobleToqueBorrado(toque(5600))).toBe(false);
    // Sin hora en el evento (o 0) no se bloquea nada.
    expect(esDobleToqueBorrado({})).toBe(false);
    expect(esDobleToqueBorrado(toque(0))).toBe(false);
  });

  test('A2: el segundo toque cae en otro «Borrar» y no borra otra fila', async () => {
    __encenderGuardasParaTests();
    const borrarA = jest.fn(async () => {});
    const borrarB = jest.fn(async () => {});
    await render(
      <>
        <BotonBorrar que="Pollo" onBorrar={borrarA} />
        <BotonBorrar que="Arroz" onBorrar={borrarB} />
      </>
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar Pollo' }), toque(10000));
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar Arroz' }), toque(10120));
    expect(borrarA).toHaveBeenCalledTimes(1);
    expect(borrarB).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar Arroz' }), toque(11000));
    expect(borrarB).toHaveBeenCalledTimes(1);
  });

  test('M1: un toque justo al abrir «Anotar peso» no guarda; uno después, sí', async () => {
    __encenderGuardasParaTests();
    let ahora = 50000;
    jest.spyOn(Date, 'now').mockImplementation(() => ahora);
    const onGuardar = jest.fn(async () => {});
    await render(<ModalAnotarPeso visible pesoInicial={79.6} onCerrar={() => {}} onGuardar={onGuardar} />);
    ahora += 120;
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar peso' }));
    expect(onGuardar).not.toHaveBeenCalled();
    ahora += MARGEN_TOQUE_FANTASMA_MS;
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar peso' }));
    // Spec 168: el tercer argumento es el día elegido (sin `fecha`, ninguno).
    expect(onGuardar).toHaveBeenCalledWith(79.6, expect.any(String), undefined);
  });
});

describe('B1: restaurar un respaldo avisa a quien lee sus datos por su cuenta', () => {
  test('restaurarRespaldo avisa del cambio', async () => {
    const oyente = jest.fn();
    const quitar = suscribirCambioHabitos(oyente);
    await restaurarRespaldo({ ok: true, datos: {}, fotos: [] });
    quitar();
    expect(oyente).toHaveBeenCalled();
  });
});

describe('B5: fecha de las tarjetas de Estudio', () => {
  test('mes en minúscula y sin el año en curso', () => {
    expect(fechaEncabezado('2026-11-20', '2026-11-30')).toBe('Viernes, 20 de noviembre');
    expect(fechaEncabezado('2025-11-21', '2026-11-30')).toBe('Viernes, 21 de noviembre de 2025');
  });
});

describe('B1: la revisión semanal relee los pesos al avisar', () => {
  test('un aviso de cambio vuelve a leer los cambios físicos', async () => {
    const storage = require('../src/services/storage');
    const { avisarCambioHabitos } = require('../src/utils/avisoHabitos');
    const TarjetaRevisionSemanal = require('../src/components/nutricion/TarjetaRevisionSemanal').default;
    const espia = jest.spyOn(storage, 'cargarCambiosFisicos');
    const { act } = require('@testing-library/react-native');
    const vista = await render(
      <TarjetaRevisionSemanal comidas={[]} perfil={{}} metaActiva={{ calorias: 2000 }} fechaHoy="2026-11-30" />
    );
    expect(espia).toHaveBeenCalledTimes(1);
    await act(async () => {
      avisarCambioHabitos();
    });
    expect(espia).toHaveBeenCalledTimes(2);
    await vista.unmount();
    avisarCambioHabitos();
    expect(espia).toHaveBeenCalledTimes(2);
  });
});

describe('A1: la copia dañada no se repite entre sesiones', () => {
  test('con la misma copia ya guardada no se escribe otra', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const crudo = '[{"id":"p1"';
    await AsyncStorage.setItem(STORAGE_KEY_CAMBIOS_FISICOS, crudo);
    await cargarCambiosFisicos();
    __reiniciarCopiasDanadasParaTests(); // como si se abriera la app otra vez
    const ahora = Date.now();
    jest.spyOn(Date, 'now').mockReturnValue(ahora + 60000);
    await cargarCambiosFisicos();
    expect(await copiasDanadas(STORAGE_KEY_CAMBIOS_FISICOS)).toHaveLength(1);
  });
});
