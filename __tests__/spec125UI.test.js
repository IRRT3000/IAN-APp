/**
 * Spec 125: «Empiezo de cero» en Rutinas, la tarjeta del plan activo, el cardio antes de la movilidad, las filas ya
 * rellenas de la sesión en vivo y la hoja «Cómo se hace» (CA-3, CA-4, CA-5 y B3 de la revisión).
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import EntrenamientosView from '../src/components/EntrenamientosView';
import ModalRutinas from '../src/components/entrenamientos/ModalRutinas';
import HojaComoSeHace from '../src/components/entrenamientos/HojaComoSeHace';
import * as storage from '../src/services/storage';
import * as alertUtils from '../src/utils/alertUtils';
import * as sonidos from '../src/services/sonidos';
import { STORAGE_KEY_PLAN_CERO } from '../src/services/planCero';
import { guardarAreas } from '../src/services/preferenciaAreas';
import { AVISO_PLAN } from '../src/constants/planesCero';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));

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
const leerPlan = async () => JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_PLAN_CERO));
const guardarPlan = (planId, inicio, sesionesHechas = 0, ultimaFecha = null) =>
  AsyncStorage.setItem(STORAGE_KEY_PLAN_CERO, JSON.stringify({ planId, inicio, sesionesHechas, ultimaFecha }));

/** Pulsa el botón `texto` del último aviso de `mostrarAlerta`. */
const responderAlerta = async (texto) => {
  const botones = espiaAlerta.mock.calls[espiaAlerta.mock.calls.length - 1][2];
  const elegido = botones.find((b) => b.text === texto);
  await act(async () => {
    await elegido.onPress?.();
  });
  await vaciar();
};

function Entrenos({ inicial }) {
  const [lista, setLista] = useState(inicial);
  return <EntrenamientosView entrenamientos={lista} onEntrenamientosActualizados={setLista} />;
}
const montarEntrenos = async (lista = []) => {
  await AsyncStorage.setItem(storage.STORAGE_KEY, JSON.stringify(lista));
  await render(<Entrenos inicial={lista} />);
  await vaciar();
};

let espiaAlerta;
beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  espiaAlerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
});
afterEach(() => {
  jest.restoreAllMocks();
});
// Spec 280 (CA-5): tras un salto, 600 ms sin otro; el reloj avanza 1 s antes del siguiente.
const relojReal = Date.now;
let desfaseReloj = 0;
const adelantarReloj = () => {
  desfaseReloj += 1000;
  jest.spyOn(Date, 'now').mockImplementation(() => relojReal() + desfaseReloj);
};

describe('CA-3: «Empiezo de cero» en Rutinas', () => {
  const montarRutinas = async () => {
    const onCerrar = jest.fn();
    const onPlanCambiado = jest.fn();
    await render(<ModalRutinas visible fecha={HOY} onEmpezar={jest.fn()} onCerrar={onCerrar} onPlanCambiado={onPlanCambiado} />);
    await vaciar();
    return { onCerrar, onPlanCambiado };
  };

  test('la sección va por encima de «Plantillas» con 3 tarjetas y sus datos', async () => {
    await montarRutinas();
    const encabezados = screen.getAllByRole('header').map((h) => within(h).queryByText(/./)?.props.children ?? h.props.children);
    expect(encabezados.indexOf('Empiezo de cero')).toBeGreaterThan(-1);
    expect(encabezados.indexOf('Empiezo de cero')).toBeLessThan(encabezados.indexOf('Plantillas'));
    ['En casa, sin material', 'En gimnasio, con máquinas', 'Caminar y movilidad'].forEach((t) =>
      expect(boton(`Empezar plan: ${t}`)).toBeTruthy()
    );
    expect(screen.getAllByText('6 semanas · 3 días por semana')).toHaveLength(3);
    expect(screen.getByText('Calzado cómodo y una silla firme.')).toBeTruthy();
  });

  test('«Empezar plan» muestra el aviso; «Cancelar» no guarda y «Entendido, empezar» guarda hoy y cierra', async () => {
    const { onCerrar, onPlanCambiado } = await montarRutinas();
    await pulsar('Empezar plan: En casa, sin material');
    expect(espiaAlerta).toHaveBeenCalledWith('Antes de empezar', AVISO_PLAN, expect.any(Array));
    expect(espiaAlerta.mock.calls[0][2].map((b) => b.text)).toEqual(['Cancelar', 'Entendido, empezar']);
    await responderAlerta('Cancelar');
    expect(await AsyncStorage.getItem(STORAGE_KEY_PLAN_CERO)).toBeNull();
    await pulsar('Empezar plan: En casa, sin material');
    await responderAlerta('Entendido, empezar');
    expect(await leerPlan()).toEqual({ planId: 'cero-casa', inicio: HOY, sesionesHechas: 0, ultimaFecha: null });
    expect(onPlanCambiado).toHaveBeenCalledTimes(1);
    expect(onCerrar).toHaveBeenCalledTimes(1);
  });

  test('con un plan activo: «En curso» y «Cambiar a este plan» con confirmación', async () => {
    await guardarPlan('cero-casa', haceDias(3));
    await montarRutinas();
    expect(screen.getByText('En curso')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Empezar plan: En casa, sin material' })).toBeNull();
    await pulsar('Cambiar a este plan: En gimnasio, con máquinas');
    expect(espiaAlerta.mock.calls[0][0]).toBe('¿Cambiar a este plan?');
    expect(espiaAlerta.mock.calls[0][1]).toContain(AVISO_PLAN);
    await responderAlerta('Entendido, empezar');
    expect(await leerPlan()).toEqual(expect.objectContaining({ planId: 'cero-gimnasio', inicio: HOY }));
  });

  test('sin Entreno entre las áreas del día, «Caminar y movilidad» va primero', async () => {
    await guardarAreas(['comida', 'agua']);
    await montarRutinas();
    const tarjetas = screen.getAllByTestId(/^tarjeta-cero-/).map((t) => t.props.testID);
    expect(tarjetas[0]).toBe('tarjeta-cero-caminar');
  });

  test('«Ver ejercicios» muestra las sesiones y «Cómo se hace» abre la hoja con los pasos', async () => {
    await montarRutinas();
    await pulsar('Ver ejercicios: Caminar y movilidad');
    expect(screen.getByText('Sentarse y levantarse de una silla')).toBeTruthy();
    await pulsar('Cómo se hace: Sentarse y levantarse de una silla');
    const hoja = screen.getByTestId('hoja-como-se-hace');
    expect(within(hoja).getByRole('header', { name: 'Cómo se hace: Sentarse y levantarse de una silla' })).toBeTruthy();
    expect(within(hoja).getByText('Siéntate en el borde de una silla firme.')).toBeTruthy();
    expect(within(hoja).getByText('Usa una silla que no se mueva; si te mareas, para.')).toBeTruthy();
    await fireEvent.press(within(hoja).getByRole('button', { name: 'Listo' }));
    await vaciar();
    expect(screen.queryByTestId('hoja-como-se-hace')).toBeNull();
  });
});

describe('CA-5: hoja «Cómo se hace»', () => {
  test('con imagen: la imagen lleva «Imagen: <nombre>», los pasos en lista y la nota de seguridad', async () => {
    const onCerrar = jest.fn();
    await render(
      <HojaComoSeHace
        visible
        ejercicio={{ nombre: 'Prensa de piernas 45°', grupoMuscular: 'Pierna', implemento: 'Máquina' }}
        onCerrar={onCerrar}
      />
    );
    expect(screen.getByLabelText('Imagen: Prensa de piernas 45°')).toBeTruthy();
    expect(screen.getByText('1.')).toBeTruthy();
    expect(screen.getByText('4.')).toBeTruthy();
    expect(screen.getByText(/Vuelve a poner el seguro/)).toBeTruthy();
    expect(screen.getByText('Es orientativo y no sustituye a un profesional.')).toBeTruthy();
    await fireEvent.press(boton('Listo'));
    expect(onCerrar).toHaveBeenCalled();
  });

  test('sin imagen: sin «Imagen:» y con los pasos', async () => {
    await render(
      <HojaComoSeHace
        visible
        ejercicio={{ nombre: 'Sentadilla con peso corporal', grupoMuscular: 'Pierna', implemento: 'Corporal' }}
        onCerrar={jest.fn()}
      />
    );
    expect(screen.queryByLabelText(/^Imagen:/)).toBeNull();
    expect(screen.getByText('Ponte de pie con los pies a la anchura de los hombros.')).toBeTruthy();
  });
});

describe('CA-3: tarjeta del plan activo en Entrenos', () => {
  test('sin plan no hay tarjeta; con plan, semana y sesión que toca', async () => {
    await montarEntrenos();
    expect(screen.queryByTestId('tarjeta-plan-activo')).toBeNull();
  });

  test('semana 2 tras 1 sesión: «Semana 2 de 6 · Hoy toca: Sesión B» y «Empezar sesión» arranca la B', async () => {
    await guardarPlan('cero-casa', haceDias(8), 1, haceDias(7));
    await montarEntrenos();
    expect(screen.getByText('Empiezo de cero · Semana 2 de 6 del plan')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Hoy toca: Sesión B' })).toBeTruthy();
    expect(screen.getByText('Toca el círculo con el número al terminar cada serie: así empieza el descanso.')).toBeTruthy();
    await pulsar('Empezar sesión: Casa · Sesión B · Semana 2');
    expect(screen.getByText('Sentadilla con peso corporal')).toBeTruthy();
    expect(screen.getByText(/^Casa · Sesión B · Semana 2 · Ejercicio 1 de 4/)).toBeTruthy();
  });

  test('«Cómo va» abre la hoja con las sesiones hechas y la progresión', async () => {
    await guardarPlan('cero-gimnasio', haceDias(15), 4, haceDias(2));
    await montarEntrenos();
    await pulsar('Cómo va el plan');
    const hoja = screen.getByTestId('hoja-como-va');
    expect(within(hoja).getByText('Sesiones hechas: 4')).toBeTruthy();
    expect(within(hoja).getByText('Semana 3 de 6 · 3 semanas más después de esta')).toBeTruthy();
    expect(within(hoja).getByText('Semanas 5 y 6: 3 × 12 (planchas: 40 s)')).toBeTruthy();
  });

  test('«Dejar el plan» pide confirmación y borra solo el estado', async () => {
    const previo = { id: 'p1', ejercicio: 'Remo', grupoMuscular: 'Espalda', implemento: 'Barra', fecha: HOY, creadoEn: 1, series: 1, seriesDetalle: [{ serie: 1, peso: 40, repeticiones: 8 }] };
    await guardarPlan('cero-casa', haceDias(1));
    await montarEntrenos([previo]);
    await pulsar('Dejar el plan');
    expect(espiaAlerta.mock.calls[0][0]).toBe('¿Dejar el plan?');
    expect(await AsyncStorage.getItem(STORAGE_KEY_PLAN_CERO)).not.toBeNull();
    await responderAlerta('Dejar el plan');
    expect(await AsyncStorage.getItem(STORAGE_KEY_PLAN_CERO)).toBeNull();
    expect(screen.queryByTestId('tarjeta-plan-activo')).toBeNull();
    expect(JSON.parse(await AsyncStorage.getItem(storage.STORAGE_KEY))).toHaveLength(1);
  });

  test('plan terminado: «¡Terminaste el plan!», «Ver plantillas» y «Repetir el plan» con fecha de hoy', async () => {
    await guardarPlan('cero-casa', haceDias(43), 18, haceDias(44));
    await montarEntrenos();
    expect(screen.getByRole('header', { name: '¡Terminaste el plan!' })).toBeTruthy();
    await pulsar('Repetir el plan');
    expect(await leerPlan()).toEqual({ planId: 'cero-casa', inicio: HOY, sesionesHechas: 0, ultimaFecha: null });
    expect(screen.getByRole('header', { name: 'Hoy toca: Sesión A' })).toBeTruthy();
  });

  test('terminar el último ejercicio de la sesión la cuenta una vez y la tarjeta lo dice', async () => {
    await guardarPlan('cero-casa', HOY);
    await montarEntrenos();
    await pulsar('Empezar sesión: Casa · Sesión A · Semana 1');
    await pulsar('Guardar y seguir: pasar a Flexiones en la pared');
    await pulsar('Guardar y seguir: pasar a Puente de glúteo en el suelo');
    await pulsar('Guardar y seguir: pasar a Plancha isométrica abdominal');
    await pulsar('Terminar y guardar ejercicio');
    await waitFor(async () => expect((await leerPlan()).sesionesHechas).toBe(1));
    expect((await leerPlan()).ultimaFecha).toBe(HOY);
    expect(screen.getByRole('header', { name: 'Sesión de hoy terminada' })).toBeTruthy();
    // Spec 134 (E5): «Hecho por hoy…» sustituye a «La próxima…» y a la nota; el botón queda desactivado.
    expect(screen.getByText('Hecho por hoy. Mañana descansa: la siguiente sesión, pasado mañana.')).toBeTruthy();
    expect(screen.queryByText('Toca el círculo con el número al terminar cada serie: así empieza el descanso.')).toBeNull();
    expect(boton('Empezar sesión: Casa · Sesión B · Semana 1. Hecho por hoy, la siguiente sesión es pasado mañana')).toBeDisabled();
    const guardados = JSON.parse(await AsyncStorage.getItem(storage.STORAGE_KEY));
    expect(guardados).toHaveLength(4);
    const plancha = guardados.find((r) => r.ejercicio === 'Plancha isométrica abdominal');
    expect(plancha.seriesDetalle.map((s) => s.repeticiones)).toEqual([20, 20]);
  });
});

describe('B3: filas ya rellenas, «Subir a X kg» y segundos', () => {
  const sesion = (ejercicio, fecha, series, peso, reps, implemento = 'Corporal') => ({
    id: `${ejercicio}-${fecha}`,
    ejercicio,
    grupoMuscular: 'Pierna',
    implemento,
    fecha,
    creadoEn: 1,
    series: series,
    seriesDetalle: Array.from({ length: series }, (_, i) => ({ serie: i + 1, peso, repeticiones: reps })),
  });

  test('semana 3 en casa: 3 filas con 10 ya puestas aunque la última vez fueran 2 × 10, sin «Repetir»', async () => {
    await guardarPlan('cero-casa', haceDias(14), 6, haceDias(2));
    await montarEntrenos([sesion('Sentadilla con peso corporal', haceDias(2), 2, 0, 10)]);
    await pulsar('Empezar sesión: Casa · Sesión A · Semana 3');
    const reps = screen.getAllByLabelText(/^Repeticiones, serie \d$/);
    expect(reps).toHaveLength(3);
    reps.forEach((r) => expect(r.props.value).toBe('10'));
    expect(screen.queryByRole('button', { name: /^Repetir(?! ese entreno)/ })).toBeNull(); // Spec 318: el vacío de detrás ofrece «Repetir ese entreno»
    expect(screen.queryByRole('button', { name: /objetivo/i })).toBeNull();
    // «Cómo se hace» junto a la nota.
    await pulsar('Cómo se hace: Sentadilla con peso corporal');
    expect(screen.getByTestId('hoja-como-se-hace')).toBeTruthy();
  });

  test('gimnasio con 12 en todas las series la vez anterior: «Subir a 62,5 kg» cambia solo el peso', async () => {
    await guardarPlan('cero-gimnasio', haceDias(3), 0);
    await montarEntrenos([sesion('Prensa de piernas 45°', haceDias(3), 2, 60, 12, 'Máquina')]);
    await pulsar('Empezar sesión: Gimnasio · Sesión A · Semana 1');
    const pesos = () => screen.getAllByLabelText(/^Peso en kilogramos, serie \d$/).map((c) => c.props.value);
    const reps = () => screen.getAllByLabelText(/^Repeticiones, serie \d$/).map((c) => c.props.value);
    expect(pesos()).toEqual(['60', '60']);
    expect(reps()).toEqual(['10', '10']);
    expect(screen.queryByRole('button', { name: /^Repetir(?! ese entreno)/ })).toBeNull(); // Spec 318: el vacío de detrás ofrece «Repetir ese entreno»
    await pulsar('Subir a 62,5 kg');
    expect(pesos()).toEqual(['62,5', '62,5']);
    expect(reps()).toEqual(['10', '10']);
    // Revisión (M2): con el peso objetivo en todas las filas, el aviso desaparece.
    expect(screen.queryByTestId('aviso-subir-peso')).toBeNull();
  });

  test('gimnasio sin historial: peso vacío y la guía del peso debajo de la tabla', async () => {
    await guardarPlan('cero-gimnasio', haceDias(3), 0);
    await montarEntrenos();
    await pulsar('Empezar sesión: Gimnasio · Sesión A · Semana 1');
    expect(screen.getAllByLabelText(/^Peso en kilogramos, serie \d$/).map((c) => c.props.value)).toEqual(['', '']);
    expect(screen.getByTestId('guia-peso-plan')).toBeTruthy();
    expect(screen.queryByTestId('aviso-subir-peso')).toBeNull();
  });

  test('plancha: cabecera «Seg», campos «Segundos de la serie N», placeholder «seg» y sin objetivo', async () => {
    await guardarPlan('cero-casa', HOY);
    await montarEntrenos([sesion('Plancha isométrica abdominal', haceDias(2), 2, 0, 20)]);
    await pulsar('Empezar sesión: Casa · Sesión A · Semana 1');
    await pulsar('Saltar Sentadilla con peso corporal');
    adelantarReloj();
    await pulsar('Saltar Flexiones en la pared');
    adelantarReloj();
    await pulsar('Saltar Puente de glúteo en el suelo');
    expect(screen.getByText('Seg')).toBeTruthy();
    expect(screen.queryByText('Reps')).toBeNull();
    const campo = screen.getByLabelText('Segundos de la serie 1');
    expect(campo.props.value).toBe('20');
    expect(campo.props.placeholder).toBe('seg');
    expect(screen.queryByTestId('aviso-subir-peso')).toBeNull();
    expect(screen.queryByRole('button', { name: /objetivo/i })).toBeNull();
  });
});

describe('Revisión (M1): saltar con filas del plan', () => {
  test('sin tocar se salta sin preguntar; con una serie marcada como hecha, pregunta', async () => {
    await guardarPlan('cero-casa', HOY);
    await montarEntrenos();
    await pulsar('Empezar sesión: Casa · Sesión A · Semana 1');
    await pulsar('Saltar Sentadilla con peso corporal');
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(screen.getByRole('header', { name: 'Flexiones en la pared' })).toBeTruthy();
    await fireEvent.press(screen.getByTestId('casilla-serie-0'));
    await vaciar();
    adelantarReloj();
    await pulsar('Saltar Flexiones en la pared');
    expect(espiaAlerta).toHaveBeenCalledWith('Saltar ejercicio', expect.any(String), expect.any(Array));
  });
});

describe('CA-4: caminar y movilidad', () => {
  const minutos = () => screen.getByLabelText('Minutos, obligatorio');

  test('semana 3: abre el cardio con «Caminar» y 15 min; al cerrarlo sin guardar arranca la movilidad', async () => {
    await guardarPlan('cero-caminar', haceDias(14), 4, haceDias(2));
    await montarEntrenos();
    expect(screen.getByRole('header', { name: 'Hoy toca: caminar 15 min y movilidad' })).toBeTruthy();
    await pulsar('Empezar sesión: Movilidad · Semana 3');
    expect(minutos().props.value).toBe('15');
    expect(screen.getByRole('radio', { name: /^Caminar/ })).toBeChecked();
    // La movilidad aún no ha empezado.
    expect(screen.queryByText('Sentarse y levantarse de una silla')).toBeNull();
    await pulsar('Cerrar');
    // Sin cambios no pregunta por descartar.
    expect(espiaAlerta).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByText('Sentarse y levantarse de una silla')).toBeTruthy());
    expect(screen.queryByLabelText('Minutos, obligatorio')).toBeNull();
  });

  test('al guardar la caminata también arranca la movilidad, y solo una vez', async () => {
    await guardarPlan('cero-caminar', haceDias(14), 4, haceDias(2));
    await montarEntrenos();
    await pulsar('Empezar sesión: Movilidad · Semana 3');
    await pulsar('Guardar');
    await waitFor(() => expect(screen.getByText('Sentarse y levantarse de una silla')).toBeTruthy());
    const guardados = JSON.parse(await AsyncStorage.getItem(storage.STORAGE_KEY));
    expect(guardados[0]).toEqual(expect.objectContaining({ tipo: 'cardio', actividad: 'caminar', minutos: 15 }));
    // Abrir y cerrar otro cardio después no vuelve a arrancar nada.
    await pulsar('Salir de la rutina');
    await responderAlerta('Salir');
    await pulsar('Cardio: registrar');
    await pulsar('Cerrar');
    await act(async () => {
      await new Promise((r) => setTimeout(r, 300));
    });
    expect(screen.queryByText('Sentarse y levantarse de una silla')).toBeNull();
  });
});
