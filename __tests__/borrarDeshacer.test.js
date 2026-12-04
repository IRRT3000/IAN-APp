/**
 * Spec 094: borrar con un toque y «Deshacer» (CA-1 a CA-6).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React, { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as fotosStorage from '../src/services/fotosStorage';
import * as alertUtils from '../src/utils/alertUtils';
import * as sonidos from '../src/services/sonidos';
import * as estudioStorage from '../src/services/estudioStorage';
import * as accesibilidad from '../src/utils/accesibilidad';
import { restaurarRespaldo } from '../src/services/respaldo';
import { etiquetaFecha } from '../src/utils/etiquetasFecha';
import BotonBorrar from '../src/components/base/BotonBorrar';
import {
  STORAGE_KEY,
  STORAGE_KEY_CAMBIOS_FISICOS,
  STORAGE_KEY_COMIDAS,
  STORAGE_KEY_META_NUTRICION,
  cargarCambiosFisicos,
  cargarComidas,
  cargarEntrenamientos,
  eliminarCambioFisico,
  eliminarComida,
  eliminarEntrenamiento,
  obtenerFechaLocal,
  restaurarCambioFisico,
  restaurarComida,
  restaurarEntrenamiento,
} from '../src/services/storage';
import {
  claveSesionesDeMes,
  eliminarSesionEstudio,
  restaurarSesionEstudio,
} from '../src/services/estudioStorage';
import {
  confirmarPendiente,
  deshacerPendiente,
  ofrecerDeshacer,
  reiniciarDeshacerParaTests,
} from '../src/utils/deshacer';
import AvisoDeshacer from '../src/components/base/AvisoDeshacer';
import EntrenamientosView from '../src/components/EntrenamientosView';
import NutricionView from '../src/components/NutricionView';
import CambioFisicoView from '../src/components/CambioFisicoView';
import DetalleSesionEstudioModal from '../src/components/DetalleSesionEstudioModal';
import { useEstudio } from '../src/utils/useEstudio';

const HOY = obtenerFechaLocal();
const CHEQUEO_HOY = `Borrar chequeo del ${etiquetaFecha(HOY, { conAnio: false, conDiaSemana: false })}`;
// Spec 290 (CA-7): el borrar de un chequeo está en su detalle; se abre tocando la fila.
const abrirChequeo = () => fireEvent.press(screen.getByRole('button', { name: /, 1 foto, nota 7 de 10$/ }));

let espiaFotos;
let espiaAlerta;
beforeEach(async () => {
  reiniciarDeshacerParaTests();
  await AsyncStorage.clear();
  espiaFotos = jest.spyOn(fotosStorage, 'eliminarFotos').mockResolvedValue(undefined);
  espiaAlerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const vaciar = () =>
  act(async () => {
    for (let i = 0; i < 20; i += 1) await Promise.resolve();
  });
const avanzar = (ms) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

const entreno = (id, ejercicio) => ({
  id,
  ejercicio,
  fecha: HOY,
  creadoEn: 1,
  grupoMuscular: 'Pecho',
  implemento: 'Barra',
  series: 1,
  repeticiones: 8,
  pesoMaximo: 50,
  seriesDetalle: [{ serie: 1, peso: 50, repeticiones: 8 }],
});
const comida = (id, nombre, uriFoto = '') => ({
  id,
  fecha: HOY,
  tipo: 'Comida',
  nombre,
  calorias: 500,
  proteinas: 30,
  carbohidratos: 50,
  grasas: 10,
  uriFoto,
});

describe('Storage: alBorrar, conservarFotos y restaurar (Spec 094 §1)', () => {
  test('entrenamiento: alBorrar da el registro y su índice; restaurar lo devuelve a su sitio sin duplicar', async () => {
    const lista = [entreno('a', 'Uno'), entreno('b', 'Dos'), entreno('c', 'Tres')];
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
    const alBorrar = jest.fn();
    const tras = await eliminarEntrenamiento('b', { alBorrar });
    expect(tras.map((r) => r.id)).toEqual(['a', 'c']);
    expect(alBorrar).toHaveBeenCalledWith({ item: expect.objectContaining({ id: 'b' }), indice: 1 });
    const { item, indice } = alBorrar.mock.calls[0][0];
    expect((await restaurarEntrenamiento(item, indice)).map((r) => r.id)).toEqual(['a', 'b', 'c']);
    expect((await restaurarEntrenamiento(item, indice)).map((r) => r.id)).toEqual(['a', 'b', 'c']);
    expect((await cargarEntrenamientos())[1]).toEqual(lista[1]);
  });

  test('sin opciones el retorno no cambia y un id inexistente no llama a alBorrar', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([entreno('a', 'Uno')]));
    const alBorrar = jest.fn();
    await eliminarEntrenamiento('zzz', { alBorrar });
    expect(alBorrar).not.toHaveBeenCalled();
    expect(await eliminarEntrenamiento('a')).toEqual([]);
  });

  test('comida: conservarFotos no borra la foto; sin la opción, sí', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_COMIDAS,
      JSON.stringify([comida('a', 'Uno', 'file:///a.jpg'), comida('b', 'Dos', 'file:///b.jpg')])
    );
    const alBorrar = jest.fn();
    await eliminarComida('a', { conservarFotos: true, alBorrar });
    expect(espiaFotos).not.toHaveBeenCalled();
    expect(alBorrar.mock.calls[0][0].indice).toBe(0);
    await eliminarComida('b');
    expect(espiaFotos).toHaveBeenCalledWith(['file:///b.jpg', undefined]);
    // índice mayor que la lista: va al final
    await restaurarComida(comida('b', 'Dos'), 7);
    await restaurarComida(alBorrar.mock.calls[0][0].item, 0);
    expect((await cargarComidas()).map((c) => c.id)).toEqual(['a', 'b']);
  });

  test('cambio físico: alBorrar con índice, conservarFotos y restaurar', async () => {
    const r = (id) => ({ id, fecha: HOY, pesoKg: 80, urisFotos: [`file:///${id}.jpg`], cantidadFotos: 1 });
    await AsyncStorage.setItem(STORAGE_KEY_CAMBIOS_FISICOS, JSON.stringify([r('a'), r('b')]));
    const alBorrar = jest.fn();
    await eliminarCambioFisico('b', { conservarFotos: true, alBorrar });
    expect(espiaFotos).not.toHaveBeenCalled();
    const { item, indice } = alBorrar.mock.calls[0][0];
    expect(indice).toBe(1);
    await restaurarCambioFisico(item, indice);
    const tras = await cargarCambiosFisicos();
    expect(tras.map((x) => x.id)).toEqual(['a', 'b']);
    expect(tras[1].urisFotos).toEqual(['file:///b.jpg']);
  });

  test('estudio: eliminar devuelve { id, sesion, indice } y restaurar la reinserta sin duplicar', async () => {
    const s = (id) => ({ id, fecha: '2026-11-10', materiaId: 'm', tema: 't', minutos: 10, creadaEn: 1 });
    const clave = claveSesionesDeMes('2026-11-10');
    await AsyncStorage.setItem(clave, JSON.stringify([s('a'), s('b'), s('c')]));
    const res = await eliminarSesionEstudio('b', '2026-11-10');
    expect(res).toEqual({ id: 'b', sesion: s('b'), indice: 1 });
    await restaurarSesionEstudio(res.sesion, res.indice);
    await restaurarSesionEstudio(res.sesion, res.indice);
    expect(JSON.parse(await AsyncStorage.getItem(clave)).map((x) => x.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('Emisor deshacer (Spec 094 §2)', () => {
  test('un borrado nuevo confirma el anterior; deshacer solo recupera el actual', async () => {
    const primero = { onDeshacer: jest.fn(), onConfirmar: jest.fn() };
    const segundo = { onDeshacer: jest.fn(), onConfirmar: jest.fn() };
    ofrecerDeshacer({ texto: 'Uno', ...primero });
    const id2 = ofrecerDeshacer({ texto: 'Dos', ...segundo });
    await Promise.resolve();
    expect(primero.onConfirmar).toHaveBeenCalledTimes(1);
    expect(await deshacerPendiente(id2 - 1)).toBe(false);
    expect(await deshacerPendiente(id2)).toBe(true);
    expect(segundo.onDeshacer).toHaveBeenCalledTimes(1);
    expect(segundo.onConfirmar).not.toHaveBeenCalled();
    await confirmarPendiente();
    expect(primero.onDeshacer).not.toHaveBeenCalled();
  });
});

describe('Deshacer que falla (RF-5)', () => {
  test('si restaurar falla: el borrado queda definitivo y el aviso muestra mostrarAlerta', async () => {
    jest.useFakeTimers();
    const onConfirmar = jest.fn();
    await render(<AvisoDeshacer />);
    await act(async () => {
      ofrecerDeshacer({ texto: 'Comida borrada', onDeshacer: () => Promise.reject(new Error('lleno')), onConfirmar });
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Deshacer' }));
    await vaciar();
    expect(onConfirmar).toHaveBeenCalledTimes(1);
    expect(espiaAlerta).toHaveBeenCalledWith('No se pudo deshacer', 'lleno', expect.any(Array));
  });
});

function Entrenos({ inicial }) {
  const [lista, setLista] = useState(inicial);
  return (
    <>
      <EntrenamientosView entrenamientos={lista} onEntrenamientosActualizados={setLista} />
      <AvisoDeshacer />
    </>
  );
}

const montarNutricion = async (comidas) => {
  await AsyncStorage.setItem(STORAGE_KEY_COMIDAS, JSON.stringify(comidas));
  await AsyncStorage.setItem(
    STORAGE_KEY_META_NUTRICION,
    JSON.stringify({ modo: 'manual', calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 })
  );
  await render(
    <>
      <NutricionView perfilUsuario={null} />
      <AvisoDeshacer />
    </>
  );
  await vaciar();
};

describe('CA-1 a CA-3 en Entrenos', () => {
  test('un toque borra sin alerta; «Deshacer» lo recupera con el mismo id y en el mismo índice', async () => {
    jest.useFakeTimers();
    const lista = [entreno('e1', 'Sentadilla'), entreno('e2', 'Press banca'), entreno('e3', 'Remo')];
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
    await render(<Entrenos inicial={lista} />);
    await vaciar();

    await fireEvent.press(screen.getByRole('button', { name: 'Más opciones de Press banca' })); // Spec 152: menú «…»
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar Press banca' }));
    await vaciar();
    expect((await cargarEntrenamientos()).map((r) => r.id)).toEqual(['e1', 'e3']);
    expect(screen.queryByText('Press banca')).toBeNull();
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(screen.getByText('Ejercicio borrado')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Deshacer' }));
    await vaciar();
    const tras = await cargarEntrenamientos();
    expect(tras.map((r) => r.id)).toEqual(['e1', 'e2', 'e3']);
    expect(tras[1]).toEqual(lista[1]);
    expect(screen.getByText('Press banca')).toBeTruthy();
    expect(screen.queryByText('Ejercicio borrado')).toBeNull();
  });

  test('a los 5 s el aviso desaparece y el borrado queda', async () => {
    jest.useFakeTimers();
    const lista = [entreno('e1', 'Sentadilla')];
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
    await render(<Entrenos inicial={lista} />);
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Más opciones de Sentadilla' })); // Spec 152: menú «…»
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar Sentadilla' }));
    await vaciar();
    await avanzar(4900);
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeTruthy();
    await avanzar(100);
    expect(screen.queryByRole('button', { name: 'Deshacer' })).toBeNull();
    expect(await cargarEntrenamientos()).toEqual([]);
  });
});

describe('CA-5 en Entrenos', () => {
  test('dos borrados seguidos: «Deshacer» recupera solo el segundo', async () => {
    jest.useFakeTimers();
    const lista = [entreno('e1', 'Sentadilla'), entreno('e2', 'Remo')];
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
    await render(<Entrenos inicial={lista} />);
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Más opciones de Sentadilla' })); // Spec 152: menú «…»
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar Sentadilla' }));
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Más opciones de Remo' })); // Spec 152: menú «…»
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar Remo' }));
    await vaciar();
    expect(screen.getAllByRole('button', { name: 'Deshacer' })).toHaveLength(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Deshacer' }));
    await vaciar();
    expect((await cargarEntrenamientos()).map((r) => r.id)).toEqual(['e2']);
    expect(screen.queryByText('Sentadilla')).toBeNull();
  });
});

describe('Doble toque (bloqueante de la revisión)', () => {
  test('BotonBorrar no vuelve a llamar a onBorrar mientras dura el borrado', async () => {
    let terminar;
    const onBorrar = jest.fn(() => new Promise((r) => { terminar = r; }));
    await render(<BotonBorrar que="Pollo" onBorrar={onBorrar} />);
    const boton = screen.getByRole('button', { name: 'Borrar Pollo' });
    await fireEvent.press(boton);
    await fireEvent.press(boton);
    expect(onBorrar).toHaveBeenCalledTimes(1);
    await act(async () => terminar());
    await fireEvent.press(boton);
    expect(onBorrar).toHaveBeenCalledTimes(2);
  });

  test('dos eliminarComida simultáneos del mismo id: un solo alBorrar (cola de storage)', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_COMIDAS, JSON.stringify([comida('c1', 'Pollo', 'file:///p.jpg')]));
    const alBorrar = jest.fn();
    await Promise.all([
      eliminarComida('c1', { conservarFotos: true, alBorrar }),
      eliminarComida('c1', { conservarFotos: true, alBorrar }),
    ]);
    expect(alBorrar).toHaveBeenCalledTimes(1);
  });

  test('dos toques sobre la misma comida con foto: un solo aviso y la foto no se borra', async () => {
    jest.useFakeTimers();
    const espiaAnuncio = jest.spyOn(accesibilidad, 'anunciar');
    await montarNutricion([comida('c1', 'Pollo', 'file:///pollo.jpg')]);
    const boton = screen.getByRole('button', { name: 'Borrar Pollo' });
    await fireEvent.press(boton);
    await fireEvent.press(boton);
    await vaciar();
    expect(espiaFotos).not.toHaveBeenCalled();
    expect(espiaAnuncio.mock.calls.filter(([m]) => /Deshacer disponible/.test(m))).toHaveLength(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Deshacer' }));
    await vaciar();
    expect((await cargarComidas())[0]).toMatchObject({ id: 'c1', uriFoto: 'file:///pollo.jpg' });
  });
});

describe('Aviso: anuncio, desmontaje y confirmación desde fuera', () => {
  test('anuncia una sola vez «Comida borrada. Deshacer disponible»', async () => {
    jest.useFakeTimers();
    const espiaAnuncio = jest.spyOn(accesibilidad, 'anunciar');
    await montarNutricion([comida('c1', 'Pollo')]);
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar Pollo' }));
    await vaciar();
    await avanzar(5000);
    expect(espiaAnuncio.mock.calls.filter(([m]) => m === 'Comida borrada. Deshacer disponible')).toHaveLength(1);
  });

  test('desmontar el aviso confirma el pendiente (borra la foto)', async () => {
    jest.useFakeTimers();
    await montarNutricion([comida('c1', 'Pollo', 'file:///pollo.jpg')]);
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar Pollo' }));
    await vaciar();
    expect(espiaFotos).not.toHaveBeenCalled();
    await act(async () => screen.unmount());
    await vaciar();
    expect(espiaFotos).toHaveBeenCalledWith(['file:///pollo.jpg', undefined]);
  });

  test('restaurarRespaldo confirma el pendiente antes de empezar y el aviso se oculta', async () => {
    const onConfirmar = jest.fn();
    await render(<AvisoDeshacer />);
    await act(async () => {
      ofrecerDeshacer({ texto: 'Comida borrada', onDeshacer: jest.fn(), onConfirmar });
    });
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeTruthy();
    await act(async () => {
      await restaurarRespaldo({ ok: true, datos: {}, fotos: [] }).catch(() => {});
    });
    expect(onConfirmar).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Deshacer' })).toBeNull();
  });
});

describe('CA-1 a CA-5 en Nutrición', () => {
  test('CA-3: la foto se borra al expirar, no antes', async () => {
    jest.useFakeTimers();
    await montarNutricion([comida('c1', 'Pollo', 'file:///pollo.jpg')]);
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar Pollo' }));
    await vaciar();
    expect(await cargarComidas()).toEqual([]);
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(screen.getByText('Comida borrada')).toBeTruthy();
    await avanzar(4900);
    expect(espiaFotos).not.toHaveBeenCalled();
    await avanzar(100);
    expect(espiaFotos).toHaveBeenCalledWith(['file:///pollo.jpg', undefined]);
    expect(screen.queryByText('Comida borrada')).toBeNull();
  });

  test('CA-2/CA-3: si se deshace, la foto no se borra nunca', async () => {
    jest.useFakeTimers();
    await montarNutricion([comida('c1', 'Avena'), comida('c2', 'Pollo', 'file:///pollo.jpg')]);
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar Pollo' }));
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Deshacer' }));
    await vaciar();
    const tras = await cargarComidas();
    expect(tras.map((c) => c.id)).toEqual(['c1', 'c2']);
    expect(tras[1].uriFoto).toBe('file:///pollo.jpg');
    await avanzar(20000);
    expect(espiaFotos).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Borrar Pollo' })).toBeTruthy();
  });

  test('CA-4: con lector de pantalla sigue a los 10 s y se va a los 15 s', async () => {
    jest.useFakeTimers();
    AccessibilityInfo.isScreenReaderEnabled.mockResolvedValue(true);
    await montarNutricion([comida('c1', 'Pollo')]);
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar Pollo' }));
    await vaciar();
    await avanzar(10000);
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeTruthy();
    await avanzar(5000);
    expect(screen.queryByRole('button', { name: 'Deshacer' })).toBeNull();
  });

  test('CA-5: dos borrados seguidos; el primero queda definitivo y «Deshacer» recupera solo el segundo', async () => {
    jest.useFakeTimers();
    await montarNutricion([comida('c1', 'Avena', 'file:///avena.jpg'), comida('c2', 'Pollo', 'file:///pollo.jpg')]);
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar Avena' }));
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar Pollo' }));
    await vaciar();
    expect(espiaFotos).toHaveBeenCalledTimes(1);
    expect(espiaFotos).toHaveBeenCalledWith(['file:///avena.jpg', undefined]);
    await fireEvent.press(screen.getByRole('button', { name: 'Deshacer' }));
    await vaciar();
    expect((await cargarComidas()).map((c) => c.id)).toEqual(['c2']);
    await avanzar(20000);
    expect(espiaFotos).toHaveBeenCalledTimes(1);
  });

  test('pausa: con el dedo o el foco en «Deshacer» no se cierra', async () => {
    jest.useFakeTimers();
    await montarNutricion([comida('c1', 'Pollo')]);
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar Pollo' }));
    await vaciar();
    const boton = screen.getByRole('button', { name: 'Deshacer' });
    await fireEvent(boton, 'focus');
    await avanzar(8000);
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeTruthy();
    await fireEvent(boton, 'blur');
    await avanzar(5000);
    expect(screen.queryByRole('button', { name: 'Deshacer' })).toBeNull();
  });
});

describe('CA-1 a CA-3 en Físico', () => {
  const PERFIL = {
    nombre: 'Prueba',
    sexo: 'Hombre',
    fechaNacimiento: '1996-05-10',
    alturaCm: 178,
    pesoKgBase: 80,
    fechaInicioEntreno: '2024-02-01',
    objetivo: 'Recomposición',
    onboardingCompletado: true,
  };
  const base = { fecha: HOY, creadoEn: 1, hora12h: '08:00 AM', momentoDia: 'En ayunas', veredicto: 7 };

  function Fisico({ inicial }) {
    const [lista, setLista] = useState(inicial);
    return (
      <>
        <CambioFisicoView
          cambiosExternos={lista}
          entrenamientosHoy={[]}
          comidasHoy={[]}
          perfilExterno={PERFIL}
          perfilUsuario={PERFIL}
          onCambioFisicoActualizado={setLista}
          onPerfilActualizado={jest.fn()}
        />
        <AvisoDeshacer />
      </>
    );
  }

  test('borra el chequeo, conserva las fotos hasta expirar y «Deshacer» lo devuelve a su sitio', async () => {
    jest.useFakeTimers();
    const lista = [
      { ...base, id: 'p1', pesoKg: 79.6, soloPeso: true, urisFotos: [], cantidadFotos: 0 },
      { ...base, id: 'f1', pesoKg: 80, urisFotos: ['file:///f1.jpg'], cantidadFotos: 1 },
    ];
    await AsyncStorage.setItem(STORAGE_KEY_CAMBIOS_FISICOS, JSON.stringify(lista));
    await render(<Fisico inicial={lista} />);
    await vaciar();

    await abrirChequeo();
    await fireEvent.press(screen.getByRole('button', { name: CHEQUEO_HOY }));
    await vaciar();
    expect((await cargarCambiosFisicos()).map((r) => r.id)).toEqual(['p1']);
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(screen.getByText('Chequeo borrado')).toBeTruthy();
    expect(espiaFotos).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Deshacer' }));
    await vaciar();
    expect((await cargarCambiosFisicos()).map((r) => r.id)).toEqual(['p1', 'f1']);

    await fireEvent.press(screen.getByRole('button', { name: CHEQUEO_HOY }));
    await vaciar();
    await avanzar(5000);
    expect(espiaFotos).toHaveBeenCalledWith(['file:///f1.jpg']);
    expect(screen.queryByText('Chequeo borrado')).toBeNull();
  });

  test('deshacer el borrado de un peso suelto lo devuelve con el mismo id', async () => {
    jest.useFakeTimers();
    const lista = [{ ...base, id: 'p1', pesoKg: 79.6, soloPeso: true, urisFotos: [], cantidadFotos: 0 }];
    await AsyncStorage.setItem(STORAGE_KEY_CAMBIOS_FISICOS, JSON.stringify(lista));
    await render(<Fisico inicial={lista} />);
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar peso de 79,6 kg' }));
    await vaciar();
    expect(await cargarCambiosFisicos()).toEqual([]);
    expect(screen.getByText('Peso borrado')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Deshacer' }));
    await vaciar();
    const tras = await cargarCambiosFisicos();
    expect(tras.map((r) => [r.id, r.pesoKg, r.soloPeso])).toEqual([['p1', 79.6, true]]);
    expect(screen.getByRole('button', { name: 'Borrar peso de 79,6 kg' })).toBeTruthy();
  });

  test('CA-5: dos chequeos seguidos; las fotos del primero se borran y «Deshacer» recupera solo el segundo', async () => {
    jest.useFakeTimers();
    const lista = [
      { ...base, id: 'f2', fecha: HOY, pesoKg: 79, urisFotos: ['file:///f2.jpg'], cantidadFotos: 1 },
      { ...base, id: 'p1', pesoKg: 79.6, soloPeso: true, urisFotos: [], cantidadFotos: 0 },
    ];
    await AsyncStorage.setItem(STORAGE_KEY_CAMBIOS_FISICOS, JSON.stringify(lista));
    await render(<Fisico inicial={lista} />);
    await vaciar();
    await abrirChequeo();
    await fireEvent.press(screen.getByRole('button', { name: CHEQUEO_HOY }));
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar peso de 79,6 kg' }));
    await vaciar();
    expect(espiaFotos).toHaveBeenCalledTimes(1);
    expect(espiaFotos).toHaveBeenCalledWith(['file:///f2.jpg']);
    await fireEvent.press(screen.getByRole('button', { name: 'Deshacer' }));
    await vaciar();
    expect((await cargarCambiosFisicos()).map((r) => r.id)).toEqual(['p1']);
  });
});

describe('CA-1 y CA-2 en Estudio', () => {
  const sesion = {
    id: 's2',
    fecha: HOY,
    materiaId: 'm1',
    tema: 'Derivadas',
    comprension: 'Bien',
    minutos: 30,
    apuntes: 'Regla de la cadena.',
    creadaEn: 2,
  };
  const otra = { ...sesion, id: 's1', tema: 'Límites', creadaEn: 1 };

  function Estudio({ onLista }) {
    const [sesiones, setSesiones] = useState([sesion, otra]);
    const { borrarSesion } = useEstudio({
      sesionesExternas: sesiones,
      materiasExternas: [],
      onSesionesActualizadas: (sig) => {
        setSesiones(sig);
        onLista(sig);
      },
    });
    return (
      <>
        <DetalleSesionEstudioModal
          visible
          sesion={sesion}
          materia={{ id: 'm1', nombre: 'Cálculo', categoria: 'Escuela' }}
          onCerrar={jest.fn()}
          onBorrar={borrarSesion}
        />
        <AvisoDeshacer />
      </>
    );
  }

  test('un toque borra la sesión y «Deshacer» la recupera en su índice del mes', async () => {
    jest.useFakeTimers();
    const clave = claveSesionesDeMes(HOY);
    await AsyncStorage.setItem(clave, JSON.stringify([otra, sesion]));
    const onLista = jest.fn();
    await render(<Estudio onLista={onLista} />);
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar sesión de Cálculo' }));
    await vaciar();
    expect(JSON.parse(await AsyncStorage.getItem(clave)).map((s) => s.id)).toEqual(['s1']);
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(screen.getByText('Sesión borrada')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Deshacer' }));
    await vaciar();
    expect(JSON.parse(await AsyncStorage.getItem(clave)).map((s) => s.id)).toEqual(['s1', 's2']);
    // La lista se relee del almacenamiento: orden por fecha y creadaEn descendente.
    expect(onLista.mock.calls.at(-1)[0].map((s) => s.id)).toEqual(['s2', 's1']);
  });

  test('si el borrado falla se muestra la alerta y no hay «Deshacer»', async () => {
    jest.useFakeTimers();
    jest.spyOn(estudioStorage, 'eliminarSesionEstudio').mockRejectedValueOnce(new Error('disco'));
    await render(<Estudio onLista={jest.fn()} />);
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar sesión de Cálculo' }));
    await vaciar();
    expect(espiaAlerta).toHaveBeenCalledWith('Error al eliminar', expect.any(String), expect.any(Array));
    expect(screen.queryByRole('button', { name: 'Deshacer' })).toBeNull();
  });
});

describe('CA-6: ya no queda la mantención de 1 s', () => {
  const leerTodo = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const ruta = path.join(dir, e.name);
      if (e.isDirectory()) return leerTodo(ruta);
      return /\.(js|jsx)$/.test(e.name) ? [[ruta, fs.readFileSync(ruta, 'utf8')]] : [];
    });

  test('src/ no contiene «Mantén pulsado/presionado», DURACION_PULSACION_BORRADO_MS ni capsulaBorradoFill', () => {
    const culpables = leerTodo(path.join(process.cwd(), 'src'))
      .filter(([, texto]) => /Mantén (pulsado|presionado)|DURACION_PULSACION_BORRADO_MS|capsulaBorradoFill/.test(texto))
      .map(([ruta]) => ruta);
    expect(culpables).toEqual([]);
  });
});
