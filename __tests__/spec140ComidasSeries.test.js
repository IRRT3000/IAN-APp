/**
 * Spec 140: historial en «Buscar plato» (CA-2 a CA-5), pista en Nutrición (CA-1) y vaciar la única serie en
 * Live Mode (CA-6, CA-8). Fechas locales YYYY-MM-DD.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import NutricionView from '../src/components/NutricionView';
import HojaBuscarPlato, { etiquetaResultado } from '../src/components/nutricion/HojaBuscarPlato';
import LiveModeModal from '../src/components/LiveModeModal';
import * as alertas from '../src/utils/alertUtils';
import * as sonidos from '../src/services/sonidos';
import { STORAGE_KEY_COMIDAS, STORAGE_KEY_META_NUTRICION, guardarSesionActivaDraft, obtenerFechaLocal } from '../src/services/storage';
import { buscarPlatos } from '../src/utils/buscarPlatos';
import { comidasRecientes } from '../src/utils/comidasRecientes';

const mockIniciar = jest.fn();
jest.mock('../src/utils/useTemporizadorDescanso', () => ({
  useTemporizadorDescanso: () => ({
    activo: false,
    terminado: false,
    restante: 0,
    iniciar: mockIniciar,
    sumar: jest.fn(),
    saltar: jest.fn(),
  }),
}));
jest.mock('../src/components/heatmap/MonthBlock', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarNotasEjercicio: jest.fn(() => Promise.resolve({})),
}));
jest.mock('../src/services/haptics', () => {
  const real = jest.requireActual('../src/services/haptics');
  return Object.fromEntries(Object.keys(real).map((k) => [k, typeof real[k] === 'function' ? jest.fn() : real[k]]));
});

const HOY = obtenerFechaLocal();
const haceDias = (n) => {
  const [a, m, d] = HOY.split('-').map(Number);
  return obtenerFechaLocal(new Date(a, m - 1, d - n));
};
const PERFIL = {
  nombre: 'Ian',
  sexo: 'Hombre',
  fechaNacimiento: '1996-01-01',
  alturaCm: 180,
  pesoKgActual: 80,
  pesoKgBase: 80,
  objetivo: 'Mantenimiento',
  diasEntrenoSemana: 4,
  nivelActividad: 'ligera',
  onboardingCompletado: true,
};
const comida = (id, fecha, nombre, calorias, extra = {}) => ({
  id,
  fecha,
  nombre,
  tipo: 'Comida',
  calorias,
  proteinas: 31.5,
  carbohidratos: 60,
  grasas: 12.3,
  ...extra,
});
const ARROZ = comida('c1', haceDias(10), 'Arroz con pollo', 520);

let espias = [];
beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  espias = [
    jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {}),
    jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {}),
  ];
  await AsyncStorage.setItem(
    STORAGE_KEY_META_NUTRICION,
    JSON.stringify({ modo: 'manual', calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 })
  );
});
afterEach(() => {
  espias.forEach((e) => e.mockRestore());
});

const vaciar = async () => {
  await act(async () => {});
  await act(async () => {});
};

describe('buscarPlatos con historial', () => {
  const historial = (lista) => comidasRecientes(lista, HOY, { dias: 180, max: 500, macrosExactas: true });

  test('CA-2: «arroz» saca «Arroz con pollo» del historial entre Mis comidas y la lista común, con macros exactas', () => {
    const mia = { id: 'm1', nombre: 'Arroz de la casa', kcal: 400, proteinas: 1, carbohidratos: 1, grasas: 1 };
    const r = buscarPlatos('arroz', { misComidas: [mia], historial: historial([ARROZ]) });
    expect(r[0].origen).toBe('mias');
    expect(r[1]).toEqual({
      id: 'hist-arroz con pollo',
      nombre: 'Arroz con pollo',
      porcion: '',
      kcal: 520,
      proteinas: 31.5,
      carbohidratos: 60,
      grasas: 12.3,
      origen: 'historial',
    });
    expect(r.slice(2).every((x) => x.origen === 'comun')).toBe(true);
  });

  test('CA-3: lo que está en Mis comidas no se repite en el historial (sin acentos ni mayúsculas)', () => {
    const mia = { id: 'm1', nombre: 'ARRÓZ con pollo', kcal: 500, proteinas: 1, carbohidratos: 1, grasas: 1 };
    const r = buscarPlatos('arroz', { misComidas: [mia], historial: historial([ARROZ]) });
    expect(r.filter((x) => x.origen === 'historial')).toHaveLength(0);
  });

  test('CA-4: fuera quedan las de hace más de 180 días, las de hoy, sin nombre o con 0 kcal', () => {
    const lista = [
      comida('a', haceDias(181), 'Arroz viejo', 300),
      comida('b', HOY, 'Arroz de hoy', 300),
      comida('c', haceDias(3), '', 300),
      comida('d', haceDias(3), 'Arroz sin kcal', 0),
      comida('e', haceDias(180), 'Arroz límite', 300),
    ];
    const r = buscarPlatos('arroz', { historial: historial(lista), platos: [] });
    expect(r.map((x) => x.nombre)).toEqual(['Arroz límite']);
  });

  test('como mucho 5; primero las que empiezan por el texto y, dentro, la más reciente', () => {
    const lista = [
      comida('1', haceDias(1), 'Pollo con arroz', 300),
      comida('2', haceDias(2), 'Arroz blanco', 300),
      comida('3', haceDias(3), 'Sopa de arroz', 300),
      comida('4', haceDias(4), 'Arroz integral', 300),
      comida('5', haceDias(5), 'Leche con arroz', 300),
      comida('6', haceDias(6), 'Arroz frito', 300),
      comida('7', haceDias(7), 'Arroz blanco', 999),
    ];
    const r = buscarPlatos('arroz', { historial: historial(lista), platos: [] });
    expect(r.map((x) => x.nombre)).toEqual(['Arroz blanco', 'Arroz integral', 'Arroz frito', 'Pollo con arroz', 'Sopa de arroz']);
    expect(r[0].kcal).toBe(300);
  });

  test('sin texto, el historial no se usa', () => {
    const r = buscarPlatos('', { historial: historial([ARROZ]) });
    expect(r.some((x) => x.origen === 'historial')).toBe(false);
  });

  test('sin `macrosExactas`, comidasRecientes sigue redondeando a entero', () => {
    expect(comidasRecientes([ARROZ], HOY, { dias: 30 })[0].proteinas).toBe(32);
  });
});

describe('CA-5: hoja «Buscar plato»', () => {
  test('sección «De tu historial» con «N kcal», sin «aproximado», y su etiqueta', async () => {
    const onElegir = jest.fn();
    const historial = [{ nombre: 'Arroz con pollo', calorias: 520, proteinas: 31.5, carbohidratos: 60, grasas: 12.3 }];
    await render(<HojaBuscarPlato visible misComidas={[]} historial={historial} onCerrar={jest.fn()} onElegir={onElegir} />);
    await vaciar();
    expect(screen.queryByText('De tu historial')).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Buscar plato'), 'arroz');
    expect(screen.getByText('De tu historial')).toBeTruthy();
    const fila = screen.getByRole('button', { name: 'Arroz con pollo, 520 kilocalorías, de tu historial' });
    expect(within(fila).getByText('520 kcal')).toBeTruthy();
    expect(within(fila).queryByText('aproximado')).toBeNull();
    await fireEvent.press(fila);
    expect(onElegir).toHaveBeenCalledWith(expect.objectContaining({ nombre: 'Arroz con pollo', kcal: 520, origen: 'historial' }));
    expect(etiquetaResultado({ nombre: 'X', kcal: 1, origen: 'historial' })).toBe('X, 1 kilocalorías, de tu historial');
  });
});

describe('Nutrición', () => {
  const montar = async () => {
    await render(<NutricionView perfilUsuario={PERFIL} />);
    await vaciar();
  };
  const PISTA = 'Toca una comida para editarla o guardarla en Mis comidas.';

  test('CA-1: sin comidas hoy no hay pista; con una, sí', async () => {
    await montar();
    expect(screen.queryByText(PISTA)).toBeNull();
    await screen.unmount();
    await AsyncStorage.setItem(STORAGE_KEY_COMIDAS, JSON.stringify([comida('h', HOY, 'Tostadas', 250)]));
    await montar();
    await waitFor(() => expect(screen.getByText(PISTA)).toBeTruthy());
  });

  test('CA-2: buscar «arroz» y elegirlo del historial abre la porción con sus valores', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_COMIDAS, JSON.stringify([ARROZ]));
    await montar();
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Buscar plato en la lista de platos comunes' }));
    });
    await vaciar();
    await fireEvent.changeText(screen.getByLabelText('Buscar plato'), 'arroz');
    await fireEvent.press(screen.getByRole('button', { name: 'Arroz con pollo, 520 kilocalorías, de tu historial' }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 260));
    });
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: /^Añadir como/ }));
    });
    await vaciar();
    const guardadas = JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_COMIDAS));
    expect(guardadas[0]).toMatchObject({ nombre: 'Arroz con pollo', fecha: HOY, calorias: 520, proteinas: 31.5, grasas: 12.3 });
  });
});

describe('CA-6 / CA-8: vaciar la única serie', () => {
  const BANCA = { id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
  const montar = async (props = {}) => {
    await render(
      <LiveModeModal
        visible
        ejercicioActivo={BANCA}
        onTerminarEjercicio={jest.fn(() => Promise.resolve(true))}
        onDescartarEjercicio={jest.fn()}
        {...props}
      />
    );
    await screen.findByLabelText('Peso en kilogramos, serie 1');
    await act(async () => {});
  };
  const pulsar = (name) => fireEvent.press(screen.getByRole('button', { name }));
  const ultimoDraft = () => guardarSesionActivaDraft.mock.calls.at(-1)?.[0];

  test('hecha y con tipo → vaciar → se puede escribir y marcar otra vez (arranca el descanso)', async () => {
    await montar();
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '60');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '10');
    await pulsar('Más opciones de la serie 1');
    await fireEvent.press(
      within(screen.getByTestId('hoja-opciones-serie')).getByRole('radio', { name: /^Calentamiento,/ })
    );
    await pulsar('Listo');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Serie 1 hecha, calentamiento' }));
    expect(mockIniciar).toHaveBeenCalledTimes(1);

    await pulsar('Más opciones de la serie 1');
    await pulsar('Eliminar serie 1');
    expect(screen.queryByTestId('hoja-opciones-serie')).toBeNull();
    expect(screen.queryAllByLabelText(/^Peso en kilogramos, serie \d+$/)).toHaveLength(1);
    expect(screen.getByLabelText('Peso en kilogramos, serie 1').props.value).toBe('');
    const casilla = screen.getByRole('checkbox', { name: 'Serie 1 hecha' });
    expect(casilla).not.toBeChecked();
    expect(ultimoDraft().seriesDetalle).toEqual([{ serie: 1, peso: '', repeticiones: '' }]);

    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '70');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '8');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Serie 1 hecha' }));
    expect(screen.getByRole('checkbox', { name: 'Serie 1 hecha' })).toBeChecked();
    expect(mockIniciar).toHaveBeenCalledTimes(2);
  });

  test('CA-8: editando un registro con una sola serie no hay «Eliminar serie»', async () => {
    const registro = {
      id: 'r1',
      ejercicio: 'Press de banca',
      implemento: 'Barra',
      fecha: '2026-11-20',
      series: 1,
      seriesDetalle: [{ serie: 1, peso: 80, repeticiones: 5 }],
    };
    await montar({ registroEditando: registro });
    await pulsar('Más opciones de la serie 1');
    expect(within(screen.getByTestId('hoja-opciones-serie')).queryByRole('button', { name: /^Eliminar serie/ })).toBeNull();
  });
});
