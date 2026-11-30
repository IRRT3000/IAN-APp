/**
 * Spec 129: pestañas preparadas de antemano (CA-2 y lógica pura de `pestanasPreparadas`).
 * Cada pestaña visitada se prepara oculta con `<Activity mode="hidden">`; al ir a ella se muestra una instancia sin usar,
 * así que se ve igual que si se montara en ese momento.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import App from '../App';
import { EntradaSuave, Text } from '../src/components/base';
import { __reiniciarEntradasParaTests } from '../src/components/base/EntradaSuave';
import { ContextoPestanaVisible } from '../src/utils/contextoPestana';
import PestanaCongelable, { puedeSaltarse } from '../src/components/base/PestanaCongelable';
import * as preferenciaMetaAgua from '../src/services/preferenciaMetaAgua';
import {
  guardarEntrenamiento,
  guardarMetaNutricion,
  guardarPerfilCompletoUsuario,
  obtenerFechaLocal,
} from '../src/services/storage';
import {
  EDAD_MAXIMA_MS,
  RETRASO_RENOVACION_MS,
  alNavegar,
  entradaNueva,
  estadoInicial,
  necesitaRenovar,
  pestanasMontadas,
  renovarSiUsada,
} from '../src/utils/pestanasPreparadas';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);
jest.mock('../src/components/SeccionRespaldo', () => () => null);
// Gesture Handler 3 instala enlaces de Worklets en un setImmediate que fallan en Jest: se simula el gesto.
jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const encadenable = () => new Proxy({}, { get: () => () => encadenable() });
  return {
    GestureHandlerRootView: ({ children, style }) => React.createElement(require('react-native').View, { style }, children),
    GestureDetector: ({ children }) => children,
    Gesture: { Pan: encadenable, Tap: encadenable },
  };
});
// Cuenta las instancias de Nutrición que se crean (el inicializador de useState corre una vez por instancia).
jest.mock('../src/components/NutricionView', () => {
  const React = require('react');
  const Real = jest.requireActual('../src/components/NutricionView').default;
  const Contada = (props) => {
    React.useState(() => {
      global.__instanciasNutricion = (global.__instanciasNutricion || 0) + 1;
      return null;
    });
    // Y sus efectos (los de una pestaña oculta no corren hasta mostrarse).
    React.useEffect(() => {
      global.__efectosNutricion = (global.__efectosNutricion || 0) + 1;
    }, []);
    return React.createElement(Real, props);
  };
  return { __esModule: true, default: Contada };
});

const PERFIL = {
  nombre: 'Ian',
  sexo: 'Hombre',
  fechaNacimiento: '1996-05-10',
  fechaInicioEntreno: '2024-02-01',
  alturaCm: 178,
  pesoKgBase: 80,
  pesoKgActual: 80,
  objetivo: 'Mantenimiento',
  onboardingCompletado: true,
};

const instancias = () => global.__instanciasNutricion || 0;
const esperar = (ms) => act(async () => new Promise((r) => setTimeout(r, ms)));
const tab = (nombre) => screen.getAllByRole('tab').find((t) => nombre.test(t.props.accessibilityLabel || ''));
const irA = async (nombre) => {
  await fireEvent.press(tab(nombre));
  await act(async () => {});
};
const otroDia = () => screen.getAllByRole('radio').find((r) => r.props.accessibilityState?.checked === false);
const encabezadoNutricion = () => screen.queryByRole('header', { name: 'Nutrición' });

const montarApp = async () => {
  await guardarPerfilCompletoUsuario(PERFIL);
  await guardarMetaNutricion({ modo: 'manual', calorias: 2000, proteinas: 100, carbohidratos: 200, grasas: 60 });
  await render(<App />);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Abrir configuración' })).toBeTruthy());
};

beforeEach(async () => {
  await AsyncStorage.clear();
  global.__instanciasNutricion = 0;
  global.__efectosNutricion = 0;
  __reiniciarEntradasParaTests();
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('lógica pura', () => {
  const T0 = new Date(2026, 10, 30, 10, 0, 0);
  const en = (ms) => new Date(T0.getTime() + ms);

  test('estado inicial: solo la pestaña de arranque, y Estudio nunca se prepara', () => {
    expect(Object.keys(estadoInicial('bienvenida', T0))).toEqual(['bienvenida']);
    expect(estadoInicial('estudio', T0)).toEqual({});
  });

  test('al navegar, la que se deja queda usada y la primera visita crea su instancia', () => {
    const e1 = alNavegar(estadoInicial('bienvenida', T0), 'bienvenida', 'nutricion', T0);
    expect(e1.bienvenida.usada).toBe(true);
    expect(e1.nutricion).toEqual(entradaNueva(0, T0));
    // La usada no se pinta: se desmonta en el momento, como antes.
    expect(pestanasMontadas(e1, 'nutricion')).toEqual(['nutricion']);
    const e2 = renovarSiUsada(e1, 'bienvenida', 'nutricion', en(RETRASO_RENOVACION_MS));
    expect(e2.bienvenida).toMatchObject({ gen: 1, usada: false });
    expect(pestanasMontadas(e2, 'nutricion')).toEqual(['bienvenida', 'nutricion']);
    // Si se volvió a ella antes, no se toca.
    expect(renovarSiUsada(e1, 'bienvenida', 'bienvenida', T0)).toBe(e1);
  });

  test('Estudio se monta solo mientras está activa', () => {
    const e = alNavegar(estadoInicial('bienvenida', T0), 'bienvenida', 'estudio', T0);
    expect(e.estudio).toBeUndefined();
    expect(pestanasMontadas(e, 'estudio')).toEqual(['estudio']);
  });

  test('necesitaRenovar: usada, otra fecha, otra hora, más de 5 min o reloj hacia atrás', () => {
    const base = entradaNueva(0, T0);
    expect(necesitaRenovar(base, en(60 * 1000))).toBe(false);
    expect(necesitaRenovar({ ...base, usada: true }, T0)).toBe(true);
    expect(necesitaRenovar(base, new Date(2026, 11, 1, 10, 0, 0))).toBe(true);
    expect(necesitaRenovar(base, new Date(2026, 10, 30, 11, 0, 0))).toBe(true);
    // Solo la hora: 10:59:30 → 11:00:10 (misma fecha y menos de 5 min).
    const casiLas11 = entradaNueva(0, new Date(2026, 10, 30, 10, 59, 30));
    expect(necesitaRenovar(casiLas11, new Date(2026, 10, 30, 10, 59, 50))).toBe(false);
    expect(necesitaRenovar(casiLas11, new Date(2026, 10, 30, 11, 0, 10))).toBe(true);
    expect(necesitaRenovar(base, en(EDAD_MAXIMA_MS + 1))).toBe(true);
    expect(necesitaRenovar(base, en(-1000))).toBe(true);
    expect(necesitaRenovar(undefined, T0)).toBe(false);
  });

  test('forzarDestino («+» de Inicio) monta siempre una instancia nueva', () => {
    let e = alNavegar(estadoInicial('bienvenida', T0), 'bienvenida', 'nutricion', T0);
    e = alNavegar(e, 'nutricion', 'bienvenida', T0);
    e = renovarSiUsada(e, 'nutricion', 'bienvenida', T0);
    expect(alNavegar(e, 'bienvenida', 'nutricion', T0).nutricion.gen).toBe(1);
    expect(alNavegar(e, 'bienvenida', 'nutricion', T0, { forzarDestino: true }).nutricion.gen).toBe(2);
  });

  test('ir a la pestaña en la que ya se está no cambia nada', () => {
    const e = estadoInicial('bienvenida', T0);
    expect(alNavegar(e, 'bienvenida', 'bienvenida', T0)).toBe(e);
  });
});

describe('PestanaCongelable', () => {
  const Vista = () => null;
  const Otra = () => null;
  const fn = () => {};
  const el = (props, tipo = Vista) => React.createElement(tipo, props);

  test('comparador: oculta, o visible en el render en que se muestra, se salta si la vista es igual', () => {
    const a = el({ x: 1, f: fn });
    const igual = el({ x: 1, f: fn });
    expect(puedeSaltarse({ children: a }, { activa: false, children: igual })).toBe(true);
    expect(puedeSaltarse({ children: a }, { activa: true, saltable: true, children: igual })).toBe(true);
    expect(puedeSaltarse({ children: a }, { activa: true, saltable: false, children: igual })).toBe(false);
    expect(puedeSaltarse({ children: a }, { activa: true, saltable: true, children: el({ x: 2, f: fn }) })).toBe(false);
    expect(puedeSaltarse({ children: a }, { activa: false, children: el({ x: 1 }) })).toBe(false);
    expect(puedeSaltarse({ children: a }, { activa: false, children: el({ x: 1, f: fn }, Otra) })).toBe(false);
  });

  test('preparada y mostrada: después se renderiza en cada render del padre, como una montada en el momento', async () => {
    let renders = 0;
    const Contada = () => {
      renders += 1;
      return null;
    };
    const Padre = ({ activa, n }) => (
      <PestanaCongelable activa={activa}>
        <Contada valor={1} />
      </PestanaCongelable>
    );
    const vista = await render(<Padre activa={false} n={0} />);
    expect(renders).toBe(1);
    await vista.rerender(<Padre activa={false} n={1} />);
    expect(renders).toBe(1); // oculta y sin cambios: no se renderiza
    await vista.rerender(<Padre activa n={2} />);
    expect(renders).toBe(1); // al mostrarse con las mismas props: no se renderiza
    await vista.rerender(<Padre activa n={3} />);
    await vista.rerender(<Padre activa n={4} />);
    expect(renders).toBe(3); // visible: cada render del padre la renderiza
  });

  test('montada visible desde el principio se renderiza siempre', async () => {
    let renders = 0;
    const Contada = () => {
      renders += 1;
      return null;
    };
    const vista = await render(
      <PestanaCongelable activa>
        <Contada />
      </PestanaCongelable>
    );
    await vista.rerender(
      <PestanaCongelable activa>
        <Contada />
      </PestanaCongelable>
    );
    expect(renders).toBe(2);
  });
});

describe('CA-2 con App', () => {
  test('(a) cambiar el día en Nutrición, ir a Inicio y volver: vuelve a hoy', async () => {
    await montarApp();
    await irA(/^Nutrición/);
    await fireEvent.press(otroDia());
    expect(await screen.findByText('Volver a hoy')).toBeTruthy();

    await irA(/^Inicio/);
    await esperar(RETRASO_RENOVACION_MS + 100);
    await irA(/^Nutrición/);
    expect(encabezadoNutricion()).toBeTruthy();
    expect(screen.queryByText('Volver a hoy')).toBeNull();
    // Se mostró la instancia preparada (no se montó otra al tocar).
    expect(instancias()).toBe(2);
  });

  test('(a) volver antes de que se renueve también monta una instancia nueva', async () => {
    await montarApp();
    await irA(/^Nutrición/);
    await fireEvent.press(otroDia());
    expect(await screen.findByText('Volver a hoy')).toBeTruthy();
    await irA(/^Inicio/);
    await irA(/^Nutrición/);
    expect(screen.queryByText('Volver a hoy')).toBeNull();
    expect(instancias()).toBe(2);
  });

  test('(b) un modal abierto queda cerrado al salir y volver', async () => {
    await montarApp();
    await irA(/^Nutrición/);
    await fireEvent.press(screen.getByRole('button', { name: 'Editar meta diaria' }));
    expect(await screen.findByLabelText('Meta de calorías en kilocalorías')).toBeTruthy();
    await irA(/^Inicio/);
    expect(screen.queryByLabelText('Meta de calorías en kilocalorías')).toBeNull();
    await esperar(RETRASO_RENOVACION_MS + 100);
    await irA(/^Nutrición/);
    expect(encabezadoNutricion()).toBeTruthy();
    expect(screen.queryByLabelText('Meta de calorías en kilocalorías')).toBeNull();
  });

  test('(c) «+» → Comida, Peso y Estudio abren su formulario, también con Nutrición ya preparada', async () => {
    await montarApp();
    await irA(/^Nutrición/);
    await irA(/^Inicio/);
    await esperar(RETRASO_RENOVACION_MS + 100);
    const antes = instancias();

    const registrar = async (fila) => {
      await fireEvent.press(screen.getByRole('button', { name: 'Registrar algo' }));
      await fireEvent.press(screen.getByRole('button', { name: fila }));
      await act(async () => {});
    };
    await registrar(/^Comida: foto o a mano/);
    expect(await screen.findByRole('header', { name: 'Registrar comida' })).toBeTruthy();
    // La instancia preparada no lee `abrirAlEntrar`: se monta una nueva, como antes.
    expect(instancias()).toBe(antes + 1);

    // Con el formulario abierto la barra queda tapada: cada destino se prueba desde un arranque nuevo, con Físico
    // ya preparado en el caso del peso.
    screen.unmount();
    await montarApp();
    await irA(/^Físico/);
    await irA(/^Inicio/);
    await esperar(RETRASO_RENOVACION_MS + 100);
    await registrar(/^Peso: anota tu peso/);
    expect(await screen.findByRole('header', { name: 'Anotar peso' })).toBeTruthy();

    screen.unmount();
    await montarApp();
    await registrar(/^Estudio: registra una sesión/);
    expect(await screen.findByText('Nueva Sesión de Estudio')).toBeTruthy();
  });

  test('(d) una instancia preparada antes de medianoche o de otra hora no se muestra', async () => {
    const inicio = new Date(2026, 10, 30, 23, 58, 0);
    // Solo se simula la fecha; los temporizadores siguen siendo reales.
    jest.useFakeTimers({
      now: inicio,
      doNotFake: [
        'nextTick',
        'queueMicrotask',
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'setImmediate',
        'clearImmediate',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'requestIdleCallback',
        'cancelIdleCallback',
        'performance',
        'hrtime',
      ],
    });
    await montarApp();
    await irA(/^Nutrición/);
    await irA(/^Inicio/);
    await esperar(RETRASO_RENOVACION_MS + 100);
    expect(instancias()).toBe(2);

    // Después de medianoche: se monta de nuevo al ir.
    jest.setSystemTime(new Date(2026, 11, 1, 0, 1, 0));
    await irA(/^Nutrición/);
    expect(instancias()).toBe(3);

    // Solo otra hora (misma fecha y menos de 5 min): igual.
    jest.setSystemTime(new Date(2026, 11, 1, 0, 59, 50));
    await irA(/^Inicio/);
    await esperar(RETRASO_RENOVACION_MS + 100);
    expect(instancias()).toBe(4);
    jest.setSystemTime(new Date(2026, 11, 1, 1, 0, 10));
    await irA(/^Nutrición/);
    expect(instancias()).toBe(5);
  });

  test('(e) la pestaña oculta no aparece en las búsquedas ni lee nada hasta mostrarse', async () => {
    await montarApp();
    await irA(/^Nutrición/);
    await irA(/^Inicio/);
    const efectos = global.__efectosNutricion;
    const lecturasMetaAgua = () => lecturas.mock.calls.length;
    const lecturas = jest.spyOn(preferenciaMetaAgua, 'cargarMetaAgua');
    await esperar(RETRASO_RENOVACION_MS + 100);
    // Se preparó una instancia nueva, oculta: sin efectos y fuera de las búsquedas.
    expect(instancias()).toBe(2);
    expect(global.__efectosNutricion).toBe(efectos);
    expect(lecturasMetaAgua()).toBe(0);
    expect(encabezadoNutricion()).toBeNull();
    expect(screen.queryByRole('button', { name: 'Editar meta diaria' })).toBeNull();

    await irA(/^Nutrición/);
    expect(encabezadoNutricion()).toBeTruthy();
    // Al mostrarse corren sus efectos, con sus lecturas, igual que al montarse antes.
    await act(async () => {});
    expect(global.__efectosNutricion).toBe(efectos + 1);
    expect(lecturasMetaAgua()).toBeGreaterThan(0);
  });
});

describe('CA-2 (f): «Borrar todo»', () => {
  test('deja vacías también las pestañas preparadas ocultas', async () => {
    const alertas = [];
    jest.spyOn(Alert, 'alert').mockImplementation((titulo, mensaje, botones) => alertas.push({ titulo, botones }));
    await guardarEntrenamiento({
      ejercicio: 'Press Militar Viejo',
      series: 3,
      repeticiones: 10,
      pesoKg: 40,
      fecha: obtenerFechaLocal(),
    });
    await montarApp();
    await irA(/^Entrenos/);
    await waitFor(() => expect(screen.getAllByText(/Press Militar Viejo/).length).toBeGreaterThan(0));
    await irA(/^Inicio/);
    await esperar(RETRASO_RENOVACION_MS + 100);
    // Entrenos está preparada oculta, con el registro.
    expect(screen.queryAllByText(/Press Militar Viejo/)).toHaveLength(0);
    expect(screen.queryAllByText(/Press Militar Viejo/, { includeHiddenElements: true }).length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByRole('button', { name: 'Abrir configuración' }));
    await act(async () => {});
    await fireEvent.press(await screen.findByRole('button', { name: 'Borrar todos los datos' }));
    await act(async () => alertas.at(-1).botones.find((b) => b.text === 'Continuar').onPress());
    await act(async () => {
      await alertas.at(-1).botones.find((b) => b.text === 'Borrar todo').onPress();
    });
    await esperar(300);

    expect(screen.queryAllByText(/Press Militar Viejo/, { includeHiddenElements: true })).toHaveLength(0);
    const saltar = screen.queryAllByText('Saltar por ahora');
    if (saltar.length) await fireEvent.press(saltar[0]);
    await irA(/^Entrenos/);
    expect(screen.queryAllByText(/Press Militar Viejo/, { includeHiddenElements: true })).toHaveLength(0);
  });
});

describe('CA-2 (g): EntradaSuave en una pestaña oculta', () => {
  const bloque = (visible) => (
    <ContextoPestanaVisible.Provider value={visible}>
      <EntradaSuave clave="bloque-oculto" indice={0}>
        <Text testID="hijo">Contenido</Text>
      </EntradaSuave>
    </ContextoPestanaVisible.Provider>
  );
  const contenedor = () => screen.getByTestId('hijo').parent;

  test('oculto no anima ni se marca; al mostrarse anima la primera vez', async () => {
    const vista = await render(bloque(false));
    expect(contenedor().props.entering).toBeUndefined();
    await vista.rerender(bloque(true));
    expect(contenedor().props.entering).toBeDefined();
    await vista.unmount();
    // Ya se vio: la siguiente vez no anima.
    await render(bloque(true));
    expect(contenedor().props.entering).toBeUndefined();
  });

  test('si se prepara oculto y nunca se muestra, la clave sigue sin verse', async () => {
    const oculto = await render(bloque(false));
    await oculto.unmount();
    await render(bloque(true));
    expect(contenedor().props.entering).toBeDefined();
  });
});
