/**
 * Spec 121 (RF-6, B3/B4, B6): superseries en rutinas. Datos, rondas, rutina en curso, editor y sesión en vivo (CA-5).
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import EntrenamientosView from '../src/components/EntrenamientosView';
import EditorRutina from '../src/components/entrenamientos/EditorRutina';
import InterruptorFila from '../src/components/base/InterruptorFila';
import * as storage from '../src/services/storage';
import * as alertUtils from '../src/utils/alertUtils';
import * as sonidos from '../src/services/sonidos';
import { anunciar } from '../src/utils/accesibilidad';
import { STORAGE_KEY_RUTINAS } from '../src/services/rutinas';
import {
  MAX_PASOS_RUTINA,
  copiarEjercicioRutina,
  esListaRutinasValida,
  expandirSuperseries,
  gruposSuperserie,
  posicionOriginalRutina,
  sanearListaRutinas,
  sanearRutinaEnCurso,
  superserieExcedeMaximo,
} from '../src/utils/rutinas';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));

const ej = (ejercicio, series, extra = {}) => ({
  ejercicio,
  grupoMuscular: 'Espalda',
  implemento: 'Barra',
  series,
  repeticiones: 8,
  ...extra,
});

describe('datos de superserie', () => {
  test('expandirSuperseries: A (3) + B (4) da A, B, A, B, A, B, B con el descanso tras el último de cada ronda', () => {
    const pasos = expandirSuperseries([ej('A', 3, { superserie: true }), ej('B', 4)]);
    expect(pasos.map((p) => p.ejercicio)).toEqual(['A', 'B', 'A', 'B', 'A', 'B', 'B']);
    expect(pasos.map((p) => p.ronda)).toEqual([1, 1, 2, 2, 3, 3, 4]);
    expect(pasos.map((p) => p.descansoTras)).toEqual([false, true, false, true, false, true, true]);
    pasos.forEach((p) => {
      expect(p).toMatchObject({ series: 1, rondas: 4, grupo: 0, repeticiones: 8, grupoMuscular: 'Espalda' });
      expect('superserie' in p).toBe(false);
    });
  });

  test('una rutina sin superserie se expande igual que hoy', () => {
    const lista = [ej('A', 3), ej('B', 4), ej('C', 2)];
    expect(expandirSuperseries(lista)).toEqual(lista);
  });

  test('los ejercicios fuera de un grupo no cambian y cada grupo tiene su número', () => {
    const pasos = expandirSuperseries([
      ej('X', 2),
      ej('A', 1, { superserie: true }),
      ej('B', 1),
      ej('Y', 3),
      ej('C', 1, { superserie: true }),
      ej('D', 1),
    ]);
    expect(pasos.map((p) => `${p.ejercicio}${p.grupo ?? ''}`)).toEqual(['X', 'A0', 'B0', 'Y', 'C1', 'D1']);
    expect(pasos[0]).toEqual(ej('X', 2));
  });

  test('gruposSuperserie corta en 3 y la marca del último no une con nadie', () => {
    const lista = [
      ej('A', 1, { superserie: true }),
      ej('B', 1, { superserie: true }),
      ej('C', 1, { superserie: true }),
      ej('D', 1, { superserie: true }),
    ];
    expect(gruposSuperserie(lista)).toEqual([{ inicio: 0, fin: 2 }]);
    expect(gruposSuperserie([ej('A', 1, { superserie: true })])).toEqual([]);
  });

  test('superserieExcedeMaximo: solo el que formaría un grupo de 4', () => {
    const lista = [ej('A', 1, { superserie: true }), ej('B', 1, { superserie: true }), ej('C', 1), ej('D', 1)];
    expect(superserieExcedeMaximo(lista, 2)).toBe(true);
    expect(superserieExcedeMaximo([ej('A', 1), ej('B', 1, { superserie: true }), ej('C', 1)], 0)).toBe(false);
  });

  test('sanearRutinaEnCurso acepta 240 pasos y rechaza 241', () => {
    expect(MAX_PASOS_RUTINA).toBe(240);
    const paso = { ...ej('A', 1), ronda: 1, rondas: 20, grupo: 0, descansoTras: true };
    const rc = (n) => ({ id: 'r', nombre: 'R', indice: 0, ejercicios: Array.from({ length: n }, () => ({ ...paso })) });
    expect(sanearRutinaEnCurso(rc(240))?.ejercicios).toHaveLength(240);
    expect(sanearRutinaEnCurso(rc(241))).toBeNull();
    expect(sanearRutinaEnCurso(rc(1)).ejercicios[0]).toEqual(paso);
  });

  test('sanearRutinaEnCurso valida los campos del paso y no deja claves en undefined', () => {
    const base = { id: 'r', nombre: 'R', indice: 0 };
    expect(sanearRutinaEnCurso({ ...base, ejercicios: [{ ...ej('A', 1), ronda: 0 }] })).toBeNull();
    expect(sanearRutinaEnCurso({ ...base, ejercicios: [{ ...ej('A', 1), descansoTras: 'sí' }] })).toBeNull();
    expect(sanearRutinaEnCurso({ ...base, ejercicios: [{ ...ej('A', 1), ronda: 3, rondas: 2 }] })).toBeNull();
    const sin = sanearRutinaEnCurso({ ...base, ejercicios: [ej('A', 1)] }).ejercicios[0];
    expect(Object.keys(sin)).toEqual(['ejercicio', 'grupoMuscular', 'implemento', 'series', 'repeticiones']);
  });

  test('copiar y respaldo: `superserie` solo si es true; un valor no booleano se quita sin rechazar el respaldo', () => {
    expect(copiarEjercicioRutina(ej('A', 1, { superserie: true })).superserie).toBe(true);
    expect('superserie' in copiarEjercicioRutina(ej('A', 1, { superserie: 'sí' }))).toBe(false);
    const rutina = { id: 'r1', nombre: 'R', creadoEn: 1, actualizadoEn: 1, ejercicios: [ej('A', 1, { superserie: 'sí' }), ej('B', 1)] };
    expect(esListaRutinasValida([rutina])).toBe(true);
    const [saneada] = sanearListaRutinas([rutina]);
    expect('superserie' in saneada.ejercicios[0]).toBe(false);
    const vieja = { ...rutina, ejercicios: [ej('A', 1), ej('B', 1)] };
    expect(sanearListaRutinas([vieja])[0]).toBe(vieja);
  });

  test('«Ejercicio N de total» cuenta por ejercicio original', () => {
    const pasos = expandirSuperseries([ej('X', 1), ej('A', 2, { superserie: true }), ej('B', 2), ej('Y', 1)]);
    const rc = (indice) => ({ ejercicios: pasos, indice });
    expect(posicionOriginalRutina(rc(0))).toEqual({ numero: 1, total: 4 });
    expect(posicionOriginalRutina(rc(3))).toEqual({ numero: 2, total: 4 });
    expect(posicionOriginalRutina(rc(5))).toEqual({ numero: 4, total: 4 });
  });
});

describe('InterruptorFila deshabilitado (B6)', () => {
  test('no cambia el valor, lleva aria-disabled y la nota en la pista', async () => {
    const onCambiar = jest.fn();
    await render(<InterruptorFila titulo="Unir" valor={false} deshabilitado nota="Máximo 3 por superserie" onCambiar={onCambiar} />);
    const fila = screen.getByRole('switch', { name: 'Unir' });
    expect(fila).toBeDisabled();
    expect(fila.props.accessibilityHint).toBe('Máximo 3 por superserie');
    expect(screen.getByText('Máximo 3 por superserie')).toBeTruthy();
    await fireEvent.press(fila);
    expect(onCambiar).not.toHaveBeenCalled();
  });
});

describe('editor de rutinas', () => {
  test('el interruptor entre ejercicios marca `superserie` y el 4.º no se puede unir', async () => {
    const onGuardado = jest.fn();
    jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
    await AsyncStorage.clear();
    await render(
      <EditorRutina
        inicial={{ nombre: 'Tirón', ejercicios: [ej('A', 1), ej('B', 1), ej('C', 1), ej('D', 1)] }}
        rutinas={[]}
        onGuardado={onGuardado}
        onCancelar={jest.fn()}
      />
    );
    const interruptores = () => screen.getAllByRole('switch', { name: 'Hacer como superserie con el siguiente' });
    expect(interruptores()).toHaveLength(3);
    await fireEvent.press(interruptores()[0]);
    await fireEvent.press(interruptores()[1]);
    expect(interruptores()[2]).toBeDisabled();
    expect(interruptores()[0]).not.toBeDisabled();
    expect(screen.getByText('Máximo 3 por superserie')).toBeTruthy();
    await fireEvent.press(interruptores()[2]);
    expect(interruptores()[2]).not.toBeChecked();
    // Uno activo siempre se puede apagar.
    await fireEvent.press(interruptores()[1]);
    expect(interruptores()[1]).not.toBeChecked();
    await fireEvent.press(interruptores()[1]);
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar rutina' }));
    await waitFor(() => expect(onGuardado).toHaveBeenCalled());
    const [guardada] = onGuardado.mock.calls[0][0];
    expect(guardada.ejercicios.map((e) => e.superserie === true)).toEqual([true, true, false, false]);
    jest.restoreAllMocks();
  });

  test('al quitar el último ejercicio se limpia la marca colgante', async () => {
    jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
    const onGuardado = jest.fn();
    await AsyncStorage.clear();
    await render(
      <EditorRutina
        inicial={{ nombre: 'Tirón 2', ejercicios: [ej('A', 1), ej('B', 1, { superserie: true }), ej('C', 1)] }}
        rutinas={[]}
        onGuardado={onGuardado}
        onCancelar={jest.fn()}
      />
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Quitar C' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar rutina' }));
    await waitFor(() => expect(onGuardado).toHaveBeenCalled());
    const [guardada] = onGuardado.mock.calls[0][0];
    expect(guardada.ejercicios.every((e) => !('superserie' in e))).toBe(true);
    jest.restoreAllMocks();
  });
});

describe('en vivo', () => {
  const vaciar = () =>
    act(async () => {
      for (let i = 0; i < 25; i += 1) await Promise.resolve();
    });
  function Entrenos({ inicial }) {
    const [lista, setLista] = useState(inicial);
    return <EntrenamientosView entrenamientos={lista} onEntrenamientosActualizados={setLista} />;
  }
  const pulsar = async (name) => {
    await fireEvent.press(screen.getByRole('button', { name }));
    await vaciar();
  };
  const anunciosDescanso = () => anunciar.mock.calls.filter(([t]) => /Descanso de/.test(String(t))).length;
  const SUPER = {
    id: 'r1',
    nombre: 'Tirón',
    creadoEn: 1,
    actualizadoEn: 1,
    ejercicios: [ej('Remo', 3, { superserie: true }), ej('Curl', 4)],
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
    jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
    await AsyncStorage.setItem(storage.STORAGE_KEY, JSON.stringify([]));
    await AsyncStorage.setItem(STORAGE_KEY_RUTINAS, JSON.stringify([SUPER]));
    await render(<Entrenos inicial={[]} />);
    await vaciar();
    await pulsar('Rutinas: abrir la lista');
    await pulsar('Empezar rutina Tirón');
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('cabecera de la ronda y descanso solo tras el último de la ronda', async () => {
    expect(screen.getByText('Tirón · Superserie · ronda 1 de 4: Remo → Curl · Después: Curl')).toBeTruthy();
    expect(screen.getAllByLabelText(/^Peso en kilogramos, serie \d+$/)).toHaveLength(1);
    anunciar.mockClear();
    // En A (ronda 1), añadir una serie no arranca el descanso.
    await pulsar('Agregar serie');
    expect(anunciosDescanso()).toBe(0);
    await pulsar('Más opciones de la serie 2');
    await pulsar('Eliminar serie 2');
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '60');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '8');
    await pulsar('Guardar y seguir: pasar a Curl');
    // En B (ronda 1), solo marcar la serie inicia el descanso.
    expect(screen.getByText('Tirón · Superserie · ronda 1 de 4: Remo → Curl · Después: Remo')).toBeTruthy();
    anunciar.mockClear();
    await pulsar('Agregar serie');
    expect(anunciosDescanso()).toBe(0);
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '40');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '8');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Serie 1 hecha' }));
    expect(anunciosDescanso()).toBe(1);
  });

  test('en A, completar la fila y marcarla «hecha» no arranca el descanso ni lo anuncia', async () => {
    anunciar.mockClear();
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '60');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '8');
    // Spec 225: escribir no arranca el descanso (y dentro de la ronda, marcar tampoco).
    await act(async () => {
      await new Promise((r) => setTimeout(r, 1000));
    });
    expect(anunciosDescanso()).toBe(0);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Serie 1 hecha' }));
    await vaciar();
    expect(screen.getByRole('checkbox', { name: 'Serie 1 hecha' })).toBeChecked();
    expect(anunciosDescanso()).toBe(0);
    expect(anunciar).toHaveBeenCalledWith('Serie 1 hecha');
    expect(screen.queryByText(/^Descanso \d/, { includeHiddenElements: true })).toBeNull();
  });

  test('Spec 246: recorrer los 7 pasos guarda una ficha por ejercicio y cierra la sesión', async () => {
    const orden = ['Curl', 'Remo', 'Curl', 'Remo', 'Curl', 'Curl'];
    for (const siguiente of orden) {
      await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '40');
      await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '10');
      await pulsar(`Guardar y seguir: pasar a ${siguiente}`);
    }
    expect(screen.getByText('Tirón · Superserie · ronda 4 de 4: Curl')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '40');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '10');
    await pulsar('Terminar y guardar ejercicio');
    await waitFor(() => expect(screen.queryByText(/Superserie · ronda/)).toBeNull());
    const guardados = await storage.cargarEntrenamientos();
    expect(guardados).toHaveLength(2);
    expect(guardados.find((r) => r.ejercicio === 'Remo').seriesDetalle).toHaveLength(3);
    expect(guardados.find((r) => r.ejercicio === 'Curl').seriesDetalle.map((x) => x.serie)).toEqual([1, 2, 3, 4]);
    expect(await AsyncStorage.getItem(storage.STORAGE_KEY_SESION_ACTIVA_DRAFT)).toBeNull();
  });
});

describe('reanudar una superserie', () => {
  const vaciar = () =>
    act(async () => {
      for (let i = 0; i < 25; i += 1) await Promise.resolve();
    });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('un borrador con grupo y ronda vuelve al mismo paso, con su cabecera y lo escrito', async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
    jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
    const pasos = expandirSuperseries([ej('Remo', 3, { superserie: true }), ej('Curl', 4)]);
    // Paso 3: Curl, ronda 2 de 4 (A, B, A, [B], A, B, B).
    expect(pasos[3]).toMatchObject({ ejercicio: 'Curl', ronda: 2, rondas: 4, grupo: 0, descansoTras: true });
    const borrador = {
      idEjercicio: 'r1-3',
      ejercicio: 'Curl',
      grupoMuscular: 'Espalda',
      implemento: 'Barra',
      seriesDetalle: [{ serie: 1, peso: '20', repeticiones: '12' }],
      iniciadoEn: 1,
      fecha: storage.obtenerFechaLocal(),
      rutina: { id: 'r1', nombre: 'Tirón', indice: 3, ejercicios: pasos },
    };
    await AsyncStorage.setItem(storage.STORAGE_KEY, JSON.stringify([]));
    await AsyncStorage.setItem(storage.STORAGE_KEY_SESION_ACTIVA_DRAFT, JSON.stringify(borrador));
    const cargado = await storage.cargarSesionActivaDraft();
    expect(cargado.rutina.ejercicios[3]).toEqual(pasos[3]);
    await render(<EntrenamientosView entrenamientos={[]} onEntrenamientosActualizados={jest.fn()} />);
    await vaciar();
    expect(screen.getByText('Tirón · Superserie · ronda 2 de 4: Remo → Curl · Después: Remo')).toBeTruthy();
    expect(screen.getByLabelText('Peso en kilogramos, serie 1').props.value).toBe('20');
    expect(screen.getByRole('button', { name: 'Guardar y seguir: pasar a Remo' })).toBeTruthy();
  });
});
