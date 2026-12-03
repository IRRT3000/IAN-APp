/**
 * Spec 134: arreglos de Entrenos y del plan «Empiezo de cero» (testers Carla y Ramón).
 * E1 copia sin tocar al guardar, E2 reps objetivo de la rutina, E3 área Entreno al empezar un plan,
 * E4 «Cómo va» y «Ver ejercicios» de «Caminar y movilidad», E5 tarjeta del plan con la sesión de hoy hecha.
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import { AccessibilityInfo, Keyboard } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import EntrenamientosView from '../src/components/EntrenamientosView';
import ModalRutinas from '../src/components/entrenamientos/ModalRutinas';
import HojaComoVaPlan from '../src/components/entrenamientos/HojaComoVaPlan';
import TarjetaPlanCero from '../src/components/entrenamientos/TarjetaPlanCero';
import TarjetaPlanActivo from '../src/components/entrenamientos/TarjetaPlanActivo';
import * as alertUtils from '../src/utils/alertUtils';
import * as confirmacion from '../src/utils/confirmacionGuardado';
import * as storage from '../src/services/storage';
import * as sonidos from '../src/services/sonidos';
import { STORAGE_KEY_PLAN_CERO } from '../src/services/planCero';
import {
  AVISO_AREA_ENTRENO,
  asegurarAreaEntreno,
  cargarAreas,
  guardarAreas,
  recargarAreas,
} from '../src/services/preferenciaAreas';
import { planCeroPorId } from '../src/constants/planesCero';
import { lineasProgresion, resumenPlan, textoCaminataPlan, tieneEjerciciosEnSegundos } from '../src/utils/planCero';
import {
  avisoCopiasAlGuardar,
  contarCopiasAlFinal,
  rellenarRepsObjetivo,
  sinCopiaAuto,
} from '../src/utils/copiaSerie';
import { prepararSeriesParaGuardar } from '../src/utils/validacionSeries';

jest.mock('../src/utils/useTemporizadorDescanso', () => ({
  useTemporizadorDescanso: () => ({
    activo: false,
    terminado: false,
    restante: 0,
    iniciar: jest.fn(),
    sumar: jest.fn(),
    saltar: jest.fn(),
  }),
}));
jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));
jest.mock('../src/services/haptics', () => {
  const real = jest.requireActual('../src/services/haptics');
  return Object.fromEntries(Object.keys(real).map((k) => [k, typeof real[k] === 'function' ? jest.fn() : real[k]]));
});

const HOY = storage.obtenerFechaLocal();
const haceDias = (n) => {
  const d = new Date();
  return storage.obtenerFechaLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n));
};
const vaciar = () =>
  act(async () => {
    for (let i = 0; i < 25; i += 1) await Promise.resolve();
  });
const boton = (name) => screen.getByRole('button', { name });
const pulsar = async (name) => {
  await fireEvent.press(boton(name));
  await vaciar();
};

let espiaAlerta;
let espiaConfirmacion;
/** Pulsa el botón `texto` del último aviso de `mostrarAlerta`. */
const responderAlerta = async (texto) => {
  const botones = espiaAlerta.mock.calls[espiaAlerta.mock.calls.length - 1][2];
  const elegido = botones.find((b) => b.text === texto);
  await act(async () => {
    await elegido.onPress?.();
  });
  await vaciar();
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  await recargarAreas();
  espiaAlerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
  espiaConfirmacion = jest.spyOn(confirmacion, 'mostrarConfirmacion').mockImplementation(() => {});
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
  jest.spyOn(Keyboard, 'addListener').mockImplementation(() => ({ remove: () => {} }));
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('E1 y E2: utilidades puras', () => {
  const fila = (peso, repeticiones, extra = {}) => ({ serie: 1, peso, repeticiones, ...extra });

  test('sinCopiaAuto quita solo la marca y deja igual la fila sin marca', () => {
    expect(sinCopiaAuto(fila('60', '8', { copiaAuto: true, tipo: 'fallo' }))).toEqual(fila('60', '8', { tipo: 'fallo' }));
    const sinMarca = fila('60', '8');
    expect(sinCopiaAuto(sinMarca)).toBe(sinMarca);
  });

  test('contarCopiasAlFinal: copias consecutivas al final, se saltan vacías y una «hecha» no cuenta', () => {
    expect(contarCopiasAlFinal([fila('60', '8'), fila('60', '8', { copiaAuto: true })])).toBe(1);
    expect(
      contarCopiasAlFinal([fila('60', '8'), fila('60', '8', { copiaAuto: true }), fila('60', '8', { copiaAuto: true })])
    ).toBe(2);
    expect(contarCopiasAlFinal([fila('60', '8'), fila('60', '8', { copiaAuto: true }), fila('', '')])).toBe(1);
    expect(contarCopiasAlFinal([fila('60', '8', { copiaAuto: true }), fila('60', '9')])).toBe(0);
    expect(contarCopiasAlFinal([fila('60', '8'), fila('60', '8', { copiaAuto: true, hecha: true })])).toBe(0);
  });

  test('avisoCopiasAlGuardar: textos, N de lo preparado y series sin las copias renumeradas', () => {
    const filas = [fila('', ''), fila('60', '8'), fila('60', '8', { copiaAuto: true })];
    const preparadas = prepararSeriesParaGuardar(filas).series;
    const aviso = avisoCopiasAlGuardar(filas, preparadas);
    expect(aviso).toEqual({
      titulo: '¿Hiciste la serie 2?',
      mensaje: 'La copió la app de la serie 1 (60 kg × 8).',
      botonSin: 'Guardar solo la serie 1',
      botonTodas: 'Sí, guardar 2 series',
      sinCopias: [{ serie: 1, peso: 60, repeticiones: 8 }],
    });

    const varias = [fila('50', '10'), fila('50', '10', { copiaAuto: true }), fila('50', '10', { copiaAuto: true })];
    const avisoVarias = avisoCopiasAlGuardar(varias, prepararSeriesParaGuardar(varias).series);
    expect(avisoVarias.titulo).toBe('¿Hiciste las series 2 y 3?');
    expect(avisoVarias.mensaje).toBe('Las copió la app de la serie 1 (50 kg × 10).');
    expect(avisoVarias.botonSin).toBe('Guardar solo la serie 1');
    expect(avisoVarias.botonTodas).toBe('Sí, guardar 3 series');
    expect(avisoVarias.sinCopias).toHaveLength(1);
  });

  test('avisoCopiasAlGuardar: segundos y peso corporal usan el texto de la serie; sin serie útil restante, null', () => {
    const planchas = [fila('', '30', { segundos: true }), fila('', '30', { segundos: true, copiaAuto: true })];
    expect(avisoCopiasAlGuardar(planchas, prepararSeriesParaGuardar(planchas, { corporal: true }).series, { corporal: true }).mensaje).toBe(
      'La copió la app de la serie 1 (30 s).'
    );
    const corporal = [fila('', '12'), fila('', '12', { copiaAuto: true })];
    expect(avisoCopiasAlGuardar(corporal, prepararSeriesParaGuardar(corporal, { corporal: true }).series, { corporal: true }).mensaje).toBe(
      'La copió la app de la serie 1 (Mi peso × 12).'
    );
    const soloCopia = [fila('', ''), fila('60', '8', { copiaAuto: true })];
    expect(avisoCopiasAlGuardar(soloCopia, prepararSeriesParaGuardar(soloCopia).series)).toBeNull();
    const sinCopias = [fila('60', '8'), fila('60', '8')];
    expect(avisoCopiasAlGuardar(sinCopias, prepararSeriesParaGuardar(sinCopias).series)).toBeNull();
  });

  test('rellenarRepsObjetivo: solo filas con peso y sin reps, y solo con un objetivo válido', () => {
    const filas = [fila('60', ''), fila('', ''), fila('60', '7'), fila('  ', '')];
    expect(rellenarRepsObjetivo(filas, () => 10)).toEqual([fila('60', '10'), fila('', ''), fila('60', '7'), fila('  ', '')]);
    expect(rellenarRepsObjetivo(filas, () => null)).toBe(filas);
    expect(rellenarRepsObjetivo(filas, () => 0)).toBe(filas);
    expect(rellenarRepsObjetivo(filas)).toBe(filas);
  });
});

const BANCA = { id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
const SENTADILLA = { id: 'e2', nombre: 'Sentadilla con peso corporal', grupoMuscular: 'Pierna', implemento: 'Corporal' };
const rutinaDe = (ejercicio, extra = {}) => ({
  id: 'r1',
  nombre: 'Mi rutina',
  indice: 0,
  ejercicios: [{ ejercicio: ejercicio.nombre, series: 1, repeticiones: 10, ...extra }],
});

const montarLive = async (props = {}) => {
  const onTerminar = jest.fn(() => Promise.resolve(true));
  await render(
    <LiveModeModal
      visible
      ejercicioActivo={BANCA}
      onTerminarEjercicio={onTerminar}
      onDescartarEjercicio={jest.fn()}
      {...props}
    />
  );
  await screen.findByRole('button', { name: 'Agregar serie' });
  await vaciar();
  return onTerminar;
};
const peso = (n) => screen.getByLabelText(`Peso en kilogramos, serie ${n}`);
const reps = (n) => screen.getByLabelText(`Repeticiones, serie ${n}`);
const guardar = () => pulsar('Terminar y guardar ejercicio');
const escribirSerie1 = async () => {
  await fireEvent.changeText(peso(1), '60');
  await fireEvent.changeText(reps(1), '8');
};
const agregar = () => pulsar('Agregar serie');

describe('E1 (CA-1): serie copiada por «Agregar Serie» y sin tocar', () => {
  test('pregunta con el título, el texto y los botones pedidos; no guarda hasta responder', async () => {
    const onTerminar = await montarLive();
    await escribirSerie1();
    await agregar();
    await guardar();
    expect(espiaAlerta).toHaveBeenCalledWith(
      '¿Hiciste la serie 2?',
      'La copió la app de la serie 1 (60 kg × 8).',
      expect.any(Array)
    );
    const botones = espiaAlerta.mock.calls[0][2];
    expect(botones.map((b) => b.text)).toEqual(['Cancelar', 'Sí, guardar 2 series', 'Guardar solo la serie 1']);
    // Escape ejecuta el botón de estilo «cancel» (DialogoApp, Spec 096).
    expect(botones[0].style).toBe('cancel');
    expect(onTerminar).not.toHaveBeenCalled();
  });

  test('«Guardar sin ella» guarda sin la copia', async () => {
    const onTerminar = await montarLive();
    await escribirSerie1();
    await agregar();
    await guardar();
    await responderAlerta('Guardar solo la serie 1');
    expect(onTerminar).toHaveBeenCalledTimes(1);
    expect(onTerminar.mock.calls[0][0].seriesDetalle).toEqual([{ serie: 1, peso: 60, repeticiones: 8 }]);
  });

  test('«Guardar 2 series» guarda las dos y nada guardado lleva `copiaAuto`', async () => {
    const onTerminar = await montarLive();
    await escribirSerie1();
    await agregar();
    await guardar();
    await responderAlerta('Sí, guardar 2 series');
    const guardadas = onTerminar.mock.calls[0][0].seriesDetalle;
    expect(guardadas).toEqual([
      { serie: 1, peso: 60, repeticiones: 8 },
      { serie: 2, peso: 60, repeticiones: 8 },
    ]);
    expect(guardadas.some((s) => 'copiaAuto' in s)).toBe(false);
  });

  test('«Cancelar» vuelve sin guardar y suelta el candado (se puede volver a guardar)', async () => {
    const onTerminar = await montarLive();
    await escribirSerie1();
    await agregar();
    await guardar();
    await responderAlerta('Cancelar');
    expect(onTerminar).not.toHaveBeenCalled();
    await guardar();
    expect(espiaAlerta).toHaveBeenCalledTimes(2);
  });

  test('con dos copias al final: «¿Guardar las series 2 a 3?» y «Guardar sin ellas»', async () => {
    const onTerminar = await montarLive();
    await escribirSerie1();
    await agregar();
    await agregar();
    await guardar();
    expect(espiaAlerta.mock.calls[0][0]).toBe('¿Hiciste las series 2 y 3?');
    await responderAlerta('Guardar solo la serie 1');
    expect(onTerminar.mock.calls[0][0].seriesDetalle).toHaveLength(1);
  });

  test('tocar la copia (reps, peso, ± o la casilla «hecha») guarda sin preguntar', async () => {
    const onTerminar = await montarLive();
    await escribirSerie1();
    await agregar();
    await fireEvent.changeText(reps(2), '8');
    await guardar();
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(onTerminar.mock.calls[0][0].seriesDetalle).toHaveLength(2);
  });

  test('marcar la copia como «hecha» también cuenta como tocarla', async () => {
    const onTerminar = await montarLive();
    await escribirSerie1();
    await agregar();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Serie 2 hecha' }));
    await vaciar();
    await guardar();
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(onTerminar.mock.calls[0][0].seriesDetalle).toHaveLength(2);
  });

  test('con una sola fila no pregunta', async () => {
    const onTerminar = await montarLive();
    await escribirSerie1();
    await guardar();
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(onTerminar).toHaveBeenCalledTimes(1);
  });

  test('al editar un registro guardado no pregunta (no hay descanso ni casilla «hecha»)', async () => {
    const registro = {
      id: 'r-1',
      ejercicio: 'Press de banca',
      grupoMuscular: 'Pecho',
      implemento: 'Barra',
      fecha: HOY,
      creadoEn: 1,
      series: 1,
      seriesDetalle: [{ serie: 1, peso: 60, repeticiones: 8 }],
    };
    const onTerminar = await montarLive({ registroEditando: registro });
    await agregar();
    await pulsar('Guardar cambios');
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(onTerminar.mock.calls[0][0].seriesDetalle).toHaveLength(2);
  });

  test('una fila añadida a mano en una rutina sí pregunta', async () => {
    const onTerminar = await montarLive({ rutinaEnCurso: rutinaDe(BANCA) });
    await escribirSerie1();
    await agregar();
    await guardar();
    expect(espiaAlerta.mock.calls[0][0]).toBe('¿Hiciste la serie 2?');
    expect(onTerminar).not.toHaveBeenCalled();
  });

  test('las filas que prepara el plan no cuentan como copia', async () => {
    const onTerminar = await montarLive({
      ejercicioActivo: SENTADILLA,
      rutinaEnCurso: rutinaDe(SENTADILLA, { series: 2, plan: true }),
    });
    await guardar();
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(onTerminar.mock.calls[0][0].seriesDetalle).toEqual([
      { serie: 1, peso: 0, repeticiones: 10 },
      { serie: 2, peso: 0, repeticiones: 10 },
    ]);
  });
});

describe('E2 (CA-2): reps objetivo de la rutina al guardar', () => {
  test('en una rutina, una fila con peso y sin reps toma las reps que muestra el campo', async () => {
    const onTerminar = await montarLive({ rutinaEnCurso: rutinaDe(BANCA, { series: 2 }) });
    expect(reps(1).props.placeholder).toBe('10');
    await fireEvent.changeText(peso(1), '60');
    await guardar();
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(onTerminar.mock.calls[0][0].seriesDetalle).toEqual([{ serie: 1, peso: 60, repeticiones: 10 }]);
  });

  test('sin rutina sigue el error de la Spec 105a', async () => {
    const onTerminar = await montarLive();
    await fireEvent.changeText(peso(1), '60');
    await guardar();
    expect(onTerminar).not.toHaveBeenCalled();
    expect(screen.getByText('Serie 1: faltan las repeticiones.')).toBeTruthy();
  });

  test('en una rutina sin reps objetivo también sigue el error', async () => {
    const onTerminar = await montarLive({ rutinaEnCurso: rutinaDe(BANCA, { repeticiones: undefined }) });
    await fireEvent.changeText(peso(1), '60');
    await guardar();
    expect(onTerminar).not.toHaveBeenCalled();
    expect(screen.getByText('Serie 1: faltan las repeticiones.')).toBeTruthy();
  });
});

describe('E3 (CA-3): Entreno vuelve a contar al empezar un plan', () => {
  test('asegurarAreaEntreno: marca Entreno en el orden de siempre una vez; con Entreno marcado no cambia nada', async () => {
    await guardarAreas(['comida', 'sueno']);
    expect(await asegurarAreaEntreno()).toBe(true);
    expect(await cargarAreas()).toEqual(['entreno', 'comida', 'sueno']);
    expect(await asegurarAreaEntreno()).toBe(false);
    expect(await cargarAreas()).toEqual(['entreno', 'comida', 'sueno']);
  });

  const empezarCaminar = async () => {
    await render(<ModalRutinas visible fecha={HOY} onEmpezar={jest.fn()} onCerrar={jest.fn()} onPlanCambiado={jest.fn()} />);
    await vaciar();
    await pulsar('Empezar plan: Caminar y movilidad');
    await responderAlerta('Entendido, empezar');
  };

  test('al empezar «Caminar y movilidad» sin Entreno, se marca y se avisa una vez', async () => {
    await guardarAreas(['comida', 'agua']);
    await empezarCaminar();
    expect(await cargarAreas()).toEqual(['entreno', 'comida', 'agua']);
    expect(espiaConfirmacion).toHaveBeenCalledTimes(1);
    expect(espiaConfirmacion).toHaveBeenCalledWith(AVISO_AREA_ENTRENO);
    expect(AVISO_AREA_ENTRENO).toBe('Tus caminatas y ejercicios ya cuentan en tu día');
  });

  test('con Entreno ya marcado no cambia nada ni avisa', async () => {
    await guardarAreas(['entreno', 'agua']);
    await empezarCaminar();
    expect(await cargarAreas()).toEqual(['entreno', 'agua']);
    expect(espiaConfirmacion).not.toHaveBeenCalled();
  });

  test('«Repetir el plan» también vuelve a marcar Entreno', async () => {
    function Entrenos() {
      const [lista, setLista] = useState([]);
      return <EntrenamientosView entrenamientos={lista} onEntrenamientosActualizados={setLista} />;
    }
    await AsyncStorage.setItem(
      STORAGE_KEY_PLAN_CERO,
      JSON.stringify({ planId: 'cero-caminar', inicio: haceDias(43), sesionesHechas: 18, ultimaFecha: haceDias(44) })
    );
    await guardarAreas(['comida']);
    await render(<Entrenos />);
    await vaciar();
    await pulsar('Repetir el plan');
    expect(await cargarAreas()).toEqual(['entreno', 'comida']);
    expect(espiaConfirmacion).toHaveBeenCalledWith(AVISO_AREA_ENTRENO);
  });
});

describe('E4 (CA-4): «Cómo va» y «Ver ejercicios» de «Caminar y movilidad»', () => {
  test('lineasProgresion: sin plan como siempre; con planchas solo en los planes que las tienen', () => {
    expect(lineasProgresion()[0]).toBe('Semanas 1 y 2: 2 × 10 (planchas: 20 s)');
    expect(lineasProgresion('cero-casa')[2]).toBe('Semanas 5 y 6: 3 × 12 (planchas: 40 s)');
    expect(lineasProgresion(planCeroPorId('cero-caminar'))).toEqual([
      'Semanas 1 y 2: 2 × 10',
      'Semanas 3 y 4: 3 × 10',
      'Semanas 5 y 6: 3 × 12',
    ]);
    expect(tieneEjerciciosEnSegundos('cero-gimnasio')).toBe(true);
    expect(tieneEjerciciosEnSegundos('cero-caminar')).toBe(false);
  });

  test('textoCaminataPlan: solo el plan con caminata', () => {
    expect(textoCaminataPlan('cero-caminar')).toBe('Caminata: 10 min (sube hasta 20 min)');
    expect(textoCaminataPlan('cero-casa')).toBeNull();
  });

  test('la hoja «Cómo va» de «Caminar y movilidad» no habla de planchas y sí de la caminata', async () => {
    const resumen = resumenPlan({ planId: 'cero-caminar', inicio: HOY, sesionesHechas: 0, ultimaFecha: null }, HOY);
    await render(<HojaComoVaPlan visible resumen={resumen} onCerrar={jest.fn()} />);
    const hoja = screen.getByTestId('hoja-como-va');
    expect(within(hoja).queryByText(/planchas/)).toBeNull();
    expect(within(hoja).getByText('Semanas 1 y 2: 2 × 10')).toBeTruthy();
    expect(within(hoja).getByText(/^Caminata: 10 min las semanas 1 y 2/)).toBeTruthy();
  });

  test('«Ver ejercicios» incluye la caminata en «Caminar y movilidad» y no en los demás', async () => {
    const { rerender } = await render(<TarjetaPlanCero plan={planCeroPorId('cero-caminar')} />);
    await pulsar('Ver ejercicios: Caminar y movilidad');
    expect(screen.getByText('Caminata: 10 min (sube hasta 20 min)')).toBeTruthy();
    expect(screen.getByText('Sentarse y levantarse de una silla')).toBeTruthy();
    await rerender(<TarjetaPlanCero plan={planCeroPorId('cero-casa')} />);
    await vaciar();
    expect(screen.queryByText(/^Caminata:/)).toBeNull();
  });
});

describe('E5 (CA-5): tarjeta del plan con la sesión de hoy hecha', () => {
  const resumenDe = (ultimaFecha) =>
    resumenPlan({ planId: 'cero-caminar', inicio: haceDias(2), sesionesHechas: 1, ultimaFecha }, HOY);

  test('con la sesión hecha hoy: «Hecho por hoy…», sin la nota del descanso y «Empezar sesión» desactivado', async () => {
    const onEmpezarSesion = jest.fn();
    await render(<TarjetaPlanActivo resumen={resumenDe(HOY)} onEmpezarSesion={onEmpezarSesion} />);
    expect(screen.getByText('Hecho por hoy. Mañana descansa: la siguiente sesión, pasado mañana.')).toBeTruthy();
    expect(screen.queryByText('Toca el círculo con el número al terminar cada serie: así empieza el descanso.')).toBeNull();
    expect(screen.queryByText(/cuenta a partir de mañana/)).toBeNull();
    const empezar = screen.getByRole('button', { name: /^Empezar sesión: .*Hecho por hoy, la siguiente sesión es pasado mañana$/ });
    expect(empezar).toBeDisabled();
    await fireEvent.press(empezar);
    expect(onEmpezarSesion).not.toHaveBeenCalled();
  });

  test('sin la sesión de hoy: la nota del descanso y «Empezar sesión» activo, como antes', async () => {
    const onEmpezarSesion = jest.fn();
    await render(<TarjetaPlanActivo resumen={resumenDe(haceDias(2))} onEmpezarSesion={onEmpezarSesion} />);
    expect(screen.getByText('Toca el círculo con el número al terminar cada serie: así empieza el descanso.')).toBeTruthy();
    expect(screen.queryByText('Hecho por hoy. Mañana descansa: la siguiente sesión, pasado mañana.')).toBeNull();
    const empezar = screen.getByRole('button', { name: 'Empezar sesión: Movilidad · Semana 1' });
    expect(empezar).not.toBeDisabled();
    await fireEvent.press(empezar);
    expect(onEmpezarSesion).toHaveBeenCalledTimes(1);
  });
});
