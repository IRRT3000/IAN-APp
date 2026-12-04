/**
 * Spec 101: empezar, avanzar, saltar, salir y reanudar una rutina en Live Mode (CA-13 a CA-16).
 * Entrenos completo con AsyncStorage simulado; solo el catálogo y las miniaturas se sustituyen.
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import EntrenamientosView from '../src/components/EntrenamientosView';
import * as storage from '../src/services/storage';
import * as alertUtils from '../src/utils/alertUtils';
import * as sonidos from '../src/services/sonidos';
import { anunciar } from '../src/utils/accesibilidad';
import { STORAGE_KEY_RUTINAS } from '../src/services/rutinas';
import { textoGuardadoRutina } from '../src/components/LiveModeModal';
import { textoNuevoRecord } from '../src/components/entrenamientos/FranjaMetaCumplida';
import { pulsarDiaEnTira } from '../test-utils/tiraSemana';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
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
const BANCA = 'Press de banca plano con barra';
const INCLINADO = 'Press inclinado con mancuernas';

const ej = (ejercicio, series = 2, repeticiones = null) => ({ ejercicio, grupoMuscular: 'Pecho', implemento: 'Barra', series, repeticiones });
const MIA = { id: 'r1', nombre: 'Mía', ejercicios: [ej('Remo'), ej('Curl')], creadoEn: 1, actualizadoEn: 1 };

const vaciar = () =>
  act(async () => {
    for (let i = 0; i < 25; i += 1) await Promise.resolve();
  });

function Entrenos({ inicial }) {
  const [lista, setLista] = useState(inicial);
  return <EntrenamientosView entrenamientos={lista} onEntrenamientosActualizados={setLista} />;
}

const montar = async ({ lista = [], rutinas = [], borrador = null } = {}) => {
  await AsyncStorage.setItem(storage.STORAGE_KEY, JSON.stringify(lista));
  if (rutinas.length) await AsyncStorage.setItem(STORAGE_KEY_RUTINAS, JSON.stringify(rutinas));
  if (borrador) await AsyncStorage.setItem(storage.STORAGE_KEY_SESION_ACTIVA_DRAFT, JSON.stringify(borrador));
  await render(<Entrenos inicial={lista} />);
  await vaciar();
};

const pulsar = async (name) => {
  await fireEvent.press(screen.getByRole('button', { name }));
  await vaciar();
};
const empezar = async (nombre, esPlantilla = true) => {
  await pulsar('Rutinas: abrir la lista');
  await pulsar(`Empezar ${esPlantilla ? 'plantilla' : 'rutina'} ${nombre}`);
};
const filas = () => screen.queryAllByLabelText(/^Peso en kilogramos, serie \d+$/);
const rellenar = async (n, peso = '60', reps = '8') => {
  for (let i = 1; i <= n; i += 1) {
    await fireEvent.changeText(screen.getByLabelText(`Peso en kilogramos, serie ${i}`), peso);
    await fireEvent.changeText(screen.getByLabelText(`Repeticiones, serie ${i}`), reps);
  }
};
const anunciosDescanso = () => anunciar.mock.calls.filter(([t]) => /^Descanso de/.test(String(t))).length;
// Spec 225: ya no hay espera de fila completa; 1 s basta para ver que nada arranca solo.
const esperarDescanso = () =>
  act(async () => {
    await new Promise((r) => setTimeout(r, 1000));
  });
// Spec 225: marcar anuncia «Serie N hecha. Descanso de …».
const anunciosConDescanso = () => anunciar.mock.calls.filter(([t]) => /Descanso de/.test(String(t))).length;
const marcar = (n) => fireEvent.press(screen.getByRole('checkbox', { name: `Serie ${n} hecha` }));
const borradorGuardado = async () => JSON.parse(await AsyncStorage.getItem(storage.STORAGE_KEY_SESION_ACTIVA_DRAFT));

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

describe('CA-13 empezar', () => {
  // Spec 139: las filas llevan las reps de la rutina como valor real; sin historial, el peso vacío.
  test('«Empezar plantilla Empuje» sin historial: línea de rutina, 3 filas con las reps y borrador', async () => {
    await montar();
    await empezar('Empuje');
    expect(screen.getByText(BANCA)).toBeTruthy();
    // Spec 105b: la línea de rutina y «Después» van en un solo texto.
    expect(screen.getByText(`Empuje · Ejercicio 1 de 5 · Después: ${INCLINADO}`)).toBeTruthy();
    expect(filas()).toHaveLength(3);
    filas().forEach((f) => expect(f.props.value).toBe(''));
    expect(screen.getByLabelText('Repeticiones, serie 1').props.value).toBe('8');
    expect(screen.queryByRole('header', { name: /La última vez/ })).toBeNull();
    expect(screen.getByRole('button', { name: `Saltar ${BANCA}` })).toBeTruthy();
    expect(screen.getByRole('button', { name: `Guardar y seguir: pasar a ${INCLINADO}` })).toBeTruthy();
    expect(screen.getByText('Guardar y seguir')).toBeTruthy();
    const b = await borradorGuardado();
    expect(b.rutina.indice).toBe(0);
    expect(b.rutina.id).toBe('plantilla-empuje');
    expect(b.ejercicio).toBe(BANCA);
    expect(b.seriesDetalle).toEqual([]);
  });

  // Spec 139: con historial, las filas traen el peso de la última vez y las reps de la rutina (sin «La última vez»).
  test('con historial las filas llevan el peso y las reps de entonces (Spec 261)', async () => {
    const previo = {
      id: 'p1',
      ejercicio: BANCA,
      grupoMuscular: 'Pecho',
      implemento: 'Barra',
      fecha: haceDias(3),
      creadoEn: 1,
      series: 1,
      seriesDetalle: [{ serie: 1, peso: 70, repeticiones: 5 }],
    };
    await montar({ lista: [previo] });
    await empezar('Empuje');
    expect(screen.queryByRole('header', { name: /La última vez/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Repetir(?! ese entreno)/ })).toBeNull(); // Spec 318: el vacío de detrás ofrece «Repetir ese entreno»
    expect(filas()).toHaveLength(3);
    // Una sola serie de entonces: las tres filas toman su peso.
    filas().forEach((f) => expect(f.props.value).toBe('70'));
    // Spec 261 (CA-3): y las reps de entonces (5), no las de la rutina (8).
    [1, 2, 3].forEach((n) => expect(screen.getByLabelText(`Repeticiones, serie ${n}`).props.value).toBe('5'));
  });

  // Spec 225 (CA-1 y CA-2): escribir no arranca el descanso; marcar la serie sí.
  test('completar una fila preparada no arranca el descanso; marcarla sí', async () => {
    await montar();
    await empezar('Empuje');
    anunciar.mockClear();
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '60');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '12');
    await esperarDescanso();
    expect(anunciosConDescanso()).toBe(0);
    await marcar(1);
    expect(anunciar).toHaveBeenCalledWith('Serie 1 hecha. Descanso de 90 segundos');
    expect(anunciosConDescanso()).toBe(1);
  });

  // Spec 225 (CA-3): marcar otra serie con el descanso en marcha lo reinicia.
  test('marcar la serie 2 con el descanso en marcha lo vuelve a arrancar', async () => {
    await montar();
    await empezar('Empuje');
    await rellenar(1);
    await rellenar(2);
    await marcar(1);
    anunciar.mockClear();
    await marcar(2);
    expect(anunciar).toHaveBeenCalledWith('Serie 2 hecha. Descanso de 90 segundos');
  });

  // Spec 225 (CA-4) y Spec 194: desmarcar y volver a marcar no reinicia el descanso.
  test('desmarcar y volver a marcar la misma serie no reinicia el descanso', async () => {
    await montar();
    await empezar('Empuje');
    await rellenar(1);
    await marcar(1);
    anunciar.mockClear();
    await marcar(1);
    await marcar(1);
    expect(anunciosConDescanso()).toBe(0);
  });

  test('«Agregar serie» no reinicia ni reanuncia el descanso que ya corre', async () => {
    await montar();
    await empezar('Empuje');
    await rellenar(1);
    await marcar(1);
    anunciar.mockClear();
    await pulsar('Agregar serie');
    expect(anunciosDescanso()).toBe(0);
    expect(filas()).toHaveLength(4);
  });

  test('al eliminar una fila, las completadas se renumeran con ella', async () => {
    await montar();
    await empezar('Empuje');
    // La fila 2 arranca el descanso al marcarla; se salta para que el siguiente pueda anunciarse.
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 2'), '60');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 2'), '8');
    await marcar(2);
    await pulsar('Saltar descanso');
    // Se quita la fila 1 (vacía): la completada pasa a ser la 1 y la vacía de la antigua 3, la 2.
    // Spec 121 (RF-2): la papelera pasa a «Más opciones de la serie N» › «Eliminar serie».
    await pulsar('Más opciones de la serie 1');
    await pulsar('Eliminar serie 1');
    expect(screen.getByLabelText('Peso en kilogramos, serie 1').props.value).toBe('60');
    anunciar.mockClear();
    // La completada (ahora la 1) no vuelve a arrancarlo; la nueva 2 sí.
    await marcar(1);
    await marcar(1);
    expect(anunciosConDescanso()).toBe(0);
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 2'), '60');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 2'), '8');
    await marcar(2);
    expect(anunciosConDescanso()).toBe(1);
  });

  // Spec 139: con las filas rellenas ya no sale «La última vez»; quitar una fila preparada deja las otras igual.
  test('borrar una fila preparada deja las demás con sus valores', async () => {
    const previo = {
      id: 'p1',
      ejercicio: BANCA,
      grupoMuscular: 'Pecho',
      implemento: 'Barra',
      fecha: haceDias(3),
      creadoEn: 1,
      series: 1,
      seriesDetalle: [{ serie: 1, peso: 70, repeticiones: 5 }],
    };
    await montar({ lista: [previo] });
    await empezar('Empuje');
    // Spec 121 (RF-2): la papelera pasa a «Más opciones de la serie N» › «Eliminar serie».
    await pulsar('Más opciones de la serie 3');
    await pulsar('Eliminar serie 3');
    expect(filas()).toHaveLength(2);
    filas().forEach((f) => expect(f.props.value).toBe('70'));
    expect(screen.queryByRole('header', { name: /La última vez/ })).toBeNull();
  });

  // Spec 139: las filas llevan las reps de la rutina, así que el borrador conserva esas reps sin el peso borrado.
  test('si se vacía lo escrito, el borrador de la rutina no conserva el valor borrado', async () => {
    await montar();
    await empezar('Empuje');
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '60');
    await waitFor(async () => expect((await borradorGuardado()).seriesDetalle).toHaveLength(3));
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '');
    await waitFor(async () =>
      expect((await borradorGuardado()).seriesDetalle.map((s) => s.peso)).toEqual(['', '', ''])
    );
    expect((await borradorGuardado()).seriesDetalle.map((s) => s.repeticiones)).toEqual(['8', '8', '8']);
    const b = await borradorGuardado();
    expect(b.rutina).toEqual(expect.objectContaining({ id: 'plantilla-empuje', indice: 0 }));
    expect(b.ejercicio).toBe(BANCA);
  });
});

describe('CA-14 avanzar', () => {
  test('«Guardar y seguir» guarda con la fecha, pasa al 2 con 3 filas y deja el borrador en el índice 1', async () => {
    const espiaGuardar = jest.spyOn(storage, 'guardarEntrenamiento');
    await montar();
    await empezar('Empuje');
    await rellenar(3);
    await pulsar(`Guardar y seguir: pasar a ${INCLINADO}`);
    await waitFor(() => expect(espiaGuardar).toHaveBeenCalledTimes(1));
    expect(espiaGuardar).toHaveBeenCalledWith(expect.objectContaining({ ejercicio: BANCA, fecha: HOY }));
    expect(screen.getByText(/^Empuje · Ejercicio 2 de 5( ·|$)/)).toBeTruthy();
    expect(screen.getByText(INCLINADO)).toBeTruthy();
    expect(filas()).toHaveLength(3);
    filas().forEach((f) => expect(f.props.value).toBe(''));
    const b = await borradorGuardado();
    expect(b.rutina.indice).toBe(1);
    expect(b.seriesDetalle).toEqual([]);
    expect(b.ejercicio).toBe(INCLINADO);
    expect(anunciar).toHaveBeenCalledWith(`Ejercicio guardado. Sigue ${INCLINADO}`);
  });

  test('el último cierra Live Mode, borra el borrador y deja los dos registros', async () => {
    await montar({ rutinas: [MIA] });
    await empezar('Mía', false);
    await rellenar(2);
    await pulsar('Guardar y seguir: pasar a Curl');
    expect(screen.getByText(/^Mía · Ejercicio 2 de 2( ·|$)/)).toBeTruthy();
    expect(screen.queryByText(/^Después:/)).toBeNull();
    await rellenar(2, '20', '12');
    await pulsar('Terminar y guardar ejercicio');
    await waitFor(() => expect(screen.queryByText(/^Mía · Ejercicio 2 de 2( ·|$)/)).toBeNull());
    expect(await borradorGuardado()).toBeNull();
    const guardados = await storage.cargarEntrenamientos();
    expect(guardados.map((r) => r.ejercicio)).toEqual(['Curl', 'Remo']);
    expect(anunciar).toHaveBeenCalledWith('Ejercicio guardado. Rutina terminada');
  });



  test('un récord intermedio se anuncia con el siguiente y su franja sigue tras un ejercicio sin récord', async () => {
    const previo = (id, ejercicio, peso) => ({
      id,
      ejercicio,
      grupoMuscular: 'Pecho',
      implemento: 'Barra',
      fecha: haceDias(3),
      creadoEn: 1,
      series: 1,
      seriesDetalle: [{ serie: 1, peso, repeticiones: 10 }],
    });
    await montar({ lista: [previo('p1', 'Remo', 50), previo('p2', 'Curl', 30)], rutinas: [MIA] });
    await empezar('Mía', false);
    await rellenar(2, '60', '10');
    await pulsar('Guardar y seguir: pasar a Curl');
    expect(anunciar).toHaveBeenCalledWith('Nuevo récord en Remo. Sigue Curl');
    expect(anunciar).not.toHaveBeenCalledWith('Nuevo récord en Remo');
    await rellenar(2, '20', '10');
    await pulsar('Terminar y guardar ejercicio');
    await waitFor(() => expect(screen.queryByText(/^Mía · Ejercicio 2 de 2( ·|$)/)).toBeNull());
    expect(screen.getByLabelText(textoNuevoRecord('Remo', 60))).toBeTruthy();
  });

  test('en un día pasado todos los registros llevan esa fecha', async () => {
    const pasado = haceDias(2);
    await montar({ rutinas: [MIA] });
    // Spec 141: la tira va de lunes a domingo; si ese día cae en la semana anterior, se cambia de semana.
    await pulsarDiaEnTira(pasado);
    await empezar('Mía', false);
    await rellenar(2);
    await pulsar('Guardar y seguir: pasar a Curl');
    await rellenar(2);
    await pulsar('Terminar y guardar ejercicio');
    await waitFor(async () => expect(await storage.cargarEntrenamientos()).toHaveLength(2));
    (await storage.cargarEntrenamientos()).forEach((r) => expect(r.fecha).toBe(pasado));
  });

  test('bloqueante: tras reanudar con filas escritas, el siguiente empieza con sus filas vacías', async () => {
    const rc = { id: 'r1', nombre: 'Mía', ejercicios: [ej('Remo', 2), ej('Curl', 3)], indice: 0 };
    const borrador = {
      idEjercicio: 'r1-0',
      ejercicio: 'Remo',
      grupoMuscular: 'Pecho',
      implemento: 'Barra',
      seriesDetalle: [
        { serie: 1, peso: '50', repeticiones: '10' },
        { serie: 2, peso: '50', repeticiones: '10' },
      ],
      iniciadoEn: 1,
      fecha: HOY,
      rutina: rc,
    };
    await montar({ borrador });
    expect(screen.getByText(/^Mía · Ejercicio 1 de 2( ·|$)/)).toBeTruthy();
    expect(screen.getByLabelText('Peso en kilogramos, serie 1').props.value).toBe('50');
    await pulsar('Guardar y seguir: pasar a Curl');
    expect(screen.getByText(/^Mía · Ejercicio 2 de 2( ·|$)/)).toBeTruthy();
    expect(filas()).toHaveLength(3);
    filas().forEach((f) => expect(f.props.value).toBe(''));
  });
});

describe('CA-15 saltar y salir', () => {
  test('saltar con la tabla vacía avanza sin alerta ni guardado; con algo escrito pregunta; en el último cierra', async () => {
    const espiaGuardar = jest.spyOn(storage, 'guardarEntrenamiento');
    await montar({ rutinas: [MIA] });
    await empezar('Mía', false);
    await pulsar('Saltar Remo');
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(espiaGuardar).not.toHaveBeenCalled();
    expect(screen.getByText(/^Mía · Ejercicio 2 de 2( ·|$)/)).toBeTruthy();
    expect((await borradorGuardado()).rutina.indice).toBe(1);

    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '20');
    adelantarReloj();
    await pulsar('Saltar Curl');
    expect(espiaAlerta).toHaveBeenCalledWith(
      'Saltar ejercicio',
      'Lo que escribiste en este ejercicio no se guardará.',
      [expect.objectContaining({ text: 'Seguir aquí', style: 'cancel' }), expect.objectContaining({ text: 'Saltar', style: 'destructive' })]
    );
    const saltar = espiaAlerta.mock.calls[0][2][1];
    await act(async () => {
      await saltar.onPress();
    });
    await vaciar();
    expect(screen.queryByText(/Ejercicio \d de 2/)).toBeNull();
    expect(espiaGuardar).not.toHaveBeenCalled();
    expect(await borradorGuardado()).toBeNull();
  });

  test('la X pregunta «Salir de la rutina» y «Salir» cierra, borra el borrador y deja lo guardado', async () => {
    await montar({ rutinas: [MIA] });
    await empezar('Mía', false);
    await rellenar(2);
    await pulsar('Guardar y seguir: pasar a Curl');
    await pulsar('Salir de la rutina');
    expect(espiaAlerta).toHaveBeenCalledWith(
      'Salir de la rutina',
      'Este ejercicio no se guardará. Los que ya guardaste se quedan en tu historial.',
      [expect.objectContaining({ text: 'Continuar rutina', style: 'cancel' }), expect.objectContaining({ text: 'Salir', style: 'destructive' })]
    );
    const salir = espiaAlerta.mock.calls[0][2][1];
    await act(async () => {
      await salir.onPress();
    });
    await vaciar();
    expect(screen.queryByText(/Ejercicio \d de 2/)).toBeNull();
    expect(await borradorGuardado()).toBeNull();
    expect((await storage.cargarEntrenamientos()).map((r) => r.ejercicio)).toEqual(['Remo']);
    expect(screen.getByText('Remo')).toBeTruthy();
  });
});

describe('CA-16 reanudar', () => {
  const rc = (indice) => ({ id: 'plantilla-empuje', nombre: 'Empuje', ejercicios: [ej(BANCA, 3, 8), ej(INCLINADO, 3, 10), ej('C', 3), ej('D', 3), ej('E', 3)], indice });
  const borrador = (indice, ejercicio = INCLINADO) => ({
    idEjercicio: 'x',
    ejercicio,
    grupoMuscular: 'Pecho',
    implemento: 'Barra',
    seriesDetalle: [],
    iniciadoEn: 1,
    fecha: HOY,
    rutina: rc(indice),
  });

  test('un borrador coherente vuelve a «Ejercicio 2 de 5»', async () => {
    await montar({ borrador: borrador(1) });
    expect(screen.getByText(/^Empuje · Ejercicio 2 de 5( ·|$)/)).toBeTruthy();
    expect(filas()).toHaveLength(3);
  });

  test('con el índice fuera de rango o un nombre distinto se abre como ejercicio suelto', async () => {
    await montar({ borrador: borrador(7) });
    expect(screen.getByText(INCLINADO)).toBeTruthy();
    expect(screen.queryByText(/Ejercicio \d de 5/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Terminar y guardar ejercicio' })).toBeTruthy();
    expect(filas()).toHaveLength(1);
  });

  test('con el nombre del ejercicio cambiado tampoco hay línea de rutina', async () => {
    await montar({ borrador: borrador(1, 'Otro ejercicio') });
    expect(screen.getByText('Otro ejercicio')).toBeTruthy();
    expect(screen.queryByText(/Ejercicio \d de 5/)).toBeNull();
    expect(screen.queryByRole('button', { name: /^Saltar / })).toBeNull();
  });
});

describe('Spec 194: la marca «hecha» vuelve al reanudar', () => {
  const borrador = {
    idEjercicio: 'r1-0',
    ejercicio: 'Remo',
    grupoMuscular: 'Pecho',
    implemento: 'Barra',
    seriesDetalle: [
      { serie: 1, peso: '50', repeticiones: '10', hecha: true },
      { serie: 2, peso: '50', repeticiones: '10' },
    ],
    iniciadoEn: 1,
    fecha: HOY,
    rutina: { id: 'r1', nombre: 'Mía', ejercicios: [ej('Remo', 2), ej('Curl', 3)], indice: 0 },
  };
  const casilla = (n) => screen.getByRole('checkbox', { name: `Serie ${n} hecha` });

  test('CA-2 y CA-3: la fila sigue marcada, no arranca descanso y editarla tampoco lo arranca', async () => {
    await montar({ borrador });
    expect(casilla(1)).toBeChecked();
    expect(casilla(2)).not.toBeChecked();
    await esperarDescanso();
    expect(anunciosDescanso()).toBe(0);
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '52,5');
    await esperarDescanso();
    expect(anunciosDescanso()).toBe(0);
    expect(casilla(1)).toBeChecked();
  });

  test('CA-4: desmarcar guarda el borrador sin la marca; CA-6: saltar pregunta con la fila hecha', async () => {
    await montar({ borrador });
    await pulsar('Saltar Remo');
    expect(espiaAlerta).toHaveBeenCalledWith('Saltar ejercicio', expect.anything(), expect.anything());
    await fireEvent.press(casilla(1));
    await vaciar();
    expect(casilla(1)).not.toBeChecked();
    const b = await borradorGuardado();
    expect(b.seriesDetalle.some((x) => 'hecha' in x)).toBe(false);
  });

  test('CA-5: al guardar, el entreno no lleva `hecha`', async () => {
    await montar({ borrador });
    await pulsar('Guardar y seguir: pasar a Curl');
    await waitFor(async () => expect(await storage.cargarEntrenamientos()).toHaveLength(1));
    const [registro] = await storage.cargarEntrenamientos();
    expect(JSON.stringify(registro)).not.toMatch(/hecha/);
  });
});

describe('textoGuardadoRutina', () => {
  test('anuncio de récord y siguiente en uno solo', () => {
    expect(textoGuardadoRutina({ enRutina: false })).toBe('Ejercicio guardado');
    expect(textoGuardadoRutina({ enRutina: true, siguiente: null })).toBe('Ejercicio guardado. Rutina terminada');
    expect(textoGuardadoRutina({ enRutina: true, siguiente: { ejercicio: 'B' }, resultado: { record: true }, nombre: 'A' })).toBe(
      'Nuevo récord en A. Sigue B'
    );
  });
});
