/**
 * Registrar y corregir días pasados en Entrenos y Nutrición (Spec 051, CA-1 a CA-4).
 * La clave de Gemini se simula con un valor ficticio.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import EntrenamientosView from '../src/components/EntrenamientosView';
import LiveModeModal from '../src/components/LiveModeModal';
import NutricionView from '../src/components/NutricionView';
import * as storage from '../src/services/storage';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as sonidos from '../src/services/sonidos';
import { anunciar } from '../src/utils/accesibilidad';
import { etiquetaFecha } from '../src/utils/etiquetasFecha';
import { usarMiercoles } from '../test-utils/relojFijo';
import { abrirHojaAnotar, esperarTrasHoja } from '../test-utils/anotarComida';

// El catálogo se sustituye por un botón que elige un ejercicio fijo cuando está abierto.
jest.mock('../src/components/CatalogoEjerciciosModal', () => {
  const { TouchableOpacity, Text } = require('react-native');
  return function CatalogoFalso({ visible, onSeleccionarEjercicio }) {
    if (!visible) return null;
    return (
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Elegir Press banca"
        onPress={() =>
          onSeleccionarEjercicio({ id: 'e1', nombre: 'Press banca', grupoMuscular: 'Pecho', implemento: 'Barra' })
        }
      >
        <Text>Elegir</Text>
      </TouchableOpacity>
    );
  };
});
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  guardarEntrenamiento: jest.fn(),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarSesionActivaDraft: jest.fn(() => Promise.resolve(null)),
  cargarCatalogoPersonalizado: jest.fn(() => Promise.resolve([])),
}));
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));

const real = jest.requireActual('../src/services/storage');
const EJERCICIO = { id: 'e1', nombre: 'Press banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
const PERFIL = { sexo: 'Hombre', pesoKgActual: 80, alturaCm: 180, fechaNacimiento: '1996-01-01', objetivo: 'Mantenimiento' };
const hace = (dias) => {
  const d = new Date();
  return storage.obtenerFechaLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() - dias));
};
const ayer = () => hace(1);
const legibleAyer = () => etiquetaFecha(ayer(), { conAnio: false });
const reg = (id, fecha) => ({
  id,
  ejercicio: 'Press banca',
  fecha,
  creadoEn: 1,
  grupoMuscular: 'Pecho',
  implemento: 'Barra',
  series: 1,
  repeticiones: 8,
  pesoMaximo: 50,
  seriesDetalle: [{ serie: 1, peso: 50, repeticiones: 8 }],
});
const radioDia = (fecha) =>
  screen.getByRole('radio', { name: new RegExp(`^${etiquetaFecha(fecha, { conAnio: false })}`) });

// Spec 141: reloj fijo en miércoles 2/12/2026 (solo `Date`), para que ayer caiga en la misma semana lunes-domingo.
usarMiercoles();

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('CA-1: Entrenos en un día pasado', () => {
  it('añade con la fecha de ayer, guarda la fecha en el borrador y la vista sigue en ayer', async () => {
    const lista = [reg('p1', ayer())];
    storage.guardarEntrenamiento.mockResolvedValue([...lista, reg('n1', ayer())]);
    const onActualizados = jest.fn();
    await render(
      <EntrenamientosView entrenamientos={lista} diasConActividad={[ayer()]} onEntrenamientosActualizados={onActualizados} />
    );
    await act(async () => {});
    await fireEvent.press(radioDia(ayer()));

    expect(screen.getByText('Puedes añadir o corregir registros de este día.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Más opciones de Press banca' })); // Spec 152: menú «…»
    expect(screen.getByRole('button', { name: 'Editar Press banca' })).toBeTruthy();
    expect(screen.getByLabelText('Borrar Press banca')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: `Añadir ejercicio al ${legibleAyer()}` }));
    await fireEvent.press(screen.getByRole('button', { name: 'Elegir Press banca' }));

    expect(await screen.findByText(`Registrando el ${legibleAyer()}`)).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '60');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '10');
    await waitFor(() =>
      expect(storage.guardarSesionActivaDraft).toHaveBeenCalledWith(expect.objectContaining({ fecha: ayer() }))
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Terminar y guardar ejercicio' }));

    await waitFor(() => expect(storage.guardarEntrenamiento).toHaveBeenCalledTimes(1));
    expect(storage.guardarEntrenamiento).toHaveBeenCalledWith(expect.objectContaining({ fecha: ayer() }));
    expect(onActualizados).toHaveBeenCalled();
    expect(screen.getByText(`Viendo el ${legibleAyer()}`)).toBeTruthy();
  });

  it('un borrador de la tira se retoma manualmente y coloca la vista en su día al guardar', async () => {
    const borrador = {
      ejercicio: 'Press banca',
      fecha: hace(2),
      seriesDetalle: [{ serie: 1, peso: '40', repeticiones: '5' }],
    };
    storage.cargarSesionActivaDraft.mockResolvedValueOnce(borrador).mockResolvedValueOnce(borrador);
    storage.guardarEntrenamiento.mockResolvedValue([]);
    await render(<EntrenamientosView entrenamientos={[]} diasConActividad={[]} />);
    const legible = etiquetaFecha(hace(2), { conAnio: false });
    expect(radioDia(hace(0))).toBeChecked();
    await fireEvent.press(await screen.findByRole('button', { name: /^Seguir con Press/ }));
    expect(await screen.findByText(`Registrando el ${legible}`)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Terminar y guardar ejercicio' }));
    await waitFor(() =>
      expect(storage.guardarEntrenamiento).toHaveBeenCalledWith(expect.objectContaining({ fecha: hace(2) }))
    );
    expect(screen.getByText(`Viendo el ${legible}`)).toBeTruthy();
  });

  it('un borrador sin fecha se guarda hoy', async () => {
    const borrador = {
      ejercicio: 'Press banca',
      seriesDetalle: [{ serie: 1, peso: '40', repeticiones: '5' }],
    };
    storage.cargarSesionActivaDraft.mockResolvedValueOnce(borrador).mockResolvedValueOnce(borrador);
    storage.guardarEntrenamiento.mockResolvedValue([]);
    await render(<EntrenamientosView entrenamientos={[]} diasConActividad={[]} />);
    expect(await screen.findByText('Ejercicio a medias sin fecha')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /^Seguir con Press/ }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Terminar y guardar ejercicio' }));
    await waitFor(() =>
      expect(storage.guardarEntrenamiento).toHaveBeenCalledWith(
        expect.objectContaining({ fecha: storage.obtenerFechaLocal() })
      )
    );
    expect(screen.queryByText(/^Registrando el /)).toBeNull();
  });
});

describe('CA-2: Live Mode con fechaRegistro de otro día', () => {
  const montar = (fechaRegistro) =>
    render(
      <LiveModeModal
        visible
        ejercicioActivo={EJERCICIO}
        fechaRegistro={fechaRegistro}
        onTerminarEjercicio={jest.fn(() => Promise.resolve(true))}
        onDescartarEjercicio={jest.fn()}
      />
    );

  it('muestra «Registrando el …», sin elección de descanso, y una serie no arranca el descanso', async () => {
    jest.useFakeTimers();
    await montar(ayer());
    expect(screen.getByText(`Registrando el ${legibleAyer()}`)).toBeTruthy();
    await act(() => jest.advanceTimersByTime(100));
    expect(screen.queryByText('Descanso entre series')).toBeNull();
    expect(screen.queryByRole('radio', { name: '90 segundos' })).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '60');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '10');
    await fireEvent.press(screen.getByRole('button', { name: 'Agregar serie' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Serie 1 hecha' }));
    await act(() => jest.advanceTimersByTime(2000));
    expect(anunciar).not.toHaveBeenCalledWith(expect.stringMatching(/Descanso de /));
    expect(screen.queryByText(/^Descanso /, { includeHiddenElements: true })).toBeNull();
    expect(storage.guardarSesionActivaDraft).toHaveBeenCalledWith(expect.objectContaining({ fecha: ayer() }));
    jest.useRealTimers();
  });

  it('con la fecha de hoy no muestra el texto y conserva la elección de descanso', async () => {
    await montar(storage.obtenerFechaLocal());
    expect(screen.queryByText(/^Registrando el /)).toBeNull();
    expect(await screen.findByRole('radio', { name: '90 segundos' })).toBeTruthy();
  });
});

describe('CA-3: Nutrición en un día pasado', () => {
  const COMIDA_AYER = {
    id: 'c1',
    fecha: ayer(),
    tipo: 'Comida',
    nombre: 'Pollo con arroz',
    calorias: 800,
    proteinas: 40,
    carbohidratos: 90,
    grasas: 15,
    uriFoto: '',
  };
  const montarEnAyer = async () => {
    // Spec 141: la fecha se calcula con el reloj fijo de usarMiercoles, no al definir el describe.
    await AsyncStorage.setItem(real.STORAGE_KEY_COMIDAS, JSON.stringify([{ ...COMIDA_AYER, fecha: ayer() }]));
    await render(<NutricionView perfilUsuario={PERFIL} />);
    await act(async () => {});
    await fireEvent.press(radioDia(ayer()));
  };

  beforeEach(() => {
    jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('clave-ficticia-de-prueba');
  });
  afterEach(() => jest.restoreAllMocks());

  it('sin foto ni galería; el registro manual guarda con la fecha de ayer', async () => {
    await montarEnAyer();
    expect(screen.getByText('Puedes añadir o corregir registros de este día.')).toBeTruthy();
    // Spec 293 (CA-7): en un día pasado la hoja «Anotar comida» solo ofrece el registro a mano.
    await abrirHojaAnotar();
    expect(screen.queryByRole('button', { name: 'Foto de la comida: escanear con la cámara' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Galería: elegir foto de comida' })).toBeNull();
    expect(screen.getByText('Añadir comida a mano')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: `Añadir comida a mano al ${legibleAyer()}` }));
    await esperarTrasHoja();
    await fireEvent.changeText(await screen.findByLabelText('Nombre del plato, obligatorio'), 'Avena');
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), '350');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar en mi día' }));
    await waitFor(async () => expect((await real.cargarComidas()).length).toBe(2));
    const avena = (await real.cargarComidas()).find((c) => c.nombre === 'Avena');
    expect(avena.fecha).toBe(ayer());
    expect(screen.getByText(`Viendo el ${legibleAyer()}`)).toBeTruthy();
  });

  it('un reciente pide confirmación con el día y guarda en ese día', async () => {
    // Spec 071: la hoja dice el día y el momento se elige en ella.
    await montarEnAyer();
    await fireEvent.press(screen.getByRole('button', { name: 'Añadir Pollo con arroz, 800 kilocalorías' }));
    expect(screen.getByText(`Pollo con arroz · 800 kcal · el ${legibleAyer()}`)).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Momento del día: Cena' }));
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Añadir como Cena' }));
    });
    const deAyer = (await real.cargarComidas()).filter((c) => c.fecha === ayer());
    expect(deAyer).toHaveLength(2);
    expect(deAyer.some((c) => c.tipo === 'Cena')).toBe(true);
  });

  it('la tarjeta de ayer se puede editar y borrar', async () => {
    await montarEnAyer();
    expect(screen.getByLabelText('Borrar Pollo con arroz')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Editar Pollo con arroz' }));
    await fireEvent.changeText(await screen.findByLabelText('Calorías en kilocalorías'), '700');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(async () => expect((await real.cargarComidas())[0].calorias).toBe(700));
    expect((await real.cargarComidas())[0].fecha).toBe(ayer());
  });
});

describe('CA-4: borrador con fecha', () => {
  const base = { ejercicio: 'Press banca', seriesDetalle: [{ serie: 1, peso: '40', repeticiones: '5' }] };

  it('conserva una fecha válida y descarta una inválida', async () => {
    const guardado = await real.guardarSesionActivaDraft({ ...base, fecha: '2026-11-27' });
    expect(guardado.fecha).toBe('2026-11-27');
    expect((await real.cargarSesionActivaDraft()).fecha).toBe('2026-11-27');

    for (const invalida of ['2026-02-30', '27/11/2026', '', null, 20261127]) {
      const sinFecha = await real.guardarSesionActivaDraft({ ...base, fecha: invalida });
      expect(sinFecha).not.toHaveProperty('fecha');
      expect(await real.cargarSesionActivaDraft()).not.toHaveProperty('fecha');
    }
  });
});

describe('Spec 055, CA-3: vacíos de días pasados sin botón duplicado', () => {
  beforeEach(() => {
    jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('clave-ficticia-de-prueba');
  });
  afterEach(() => jest.restoreAllMocks());

  it('Entrenos: un solo botón «Añadir ejercicio» y el texto con la instrucción', async () => {
    await render(<EntrenamientosView entrenamientos={[]} diasConActividad={[]} />);
    await act(async () => {});
    await fireEvent.press(radioDia(ayer()));
    expect(screen.getByText('Sin entrenos este día. Pulsa «Añadir ejercicio» para registrar uno.')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: `Añadir ejercicio al ${legibleAyer()}` })).toHaveLength(1);
    expect(screen.queryAllByRole('button', { name: 'Añadir ejercicio' })).toHaveLength(0);
  });

  it('Nutrición: un solo botón de alta manual y el texto con la instrucción', async () => {
    await render(<NutricionView perfilUsuario={PERFIL} />);
    await act(async () => {});
    await fireEvent.press(radioDia(ayer()));
    // Spec 293 (CA-7): el vacío nombra «Anotar comida», la única acción de la barra fija; su hoja ofrece una sola
    // alta manual.
    expect(screen.getByText('Sin comidas este día. Pulsa «Anotar comida» para registrar una.')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Anotar comida' })).toHaveLength(1);
    await abrirHojaAnotar();
    expect(screen.getAllByRole('button', { name: `Añadir comida a mano al ${legibleAyer()}` })).toHaveLength(1);
    expect(screen.queryAllByRole('button', { name: 'Añadir comida' })).toHaveLength(0);
  });
});

describe('Spec 055, CA-4: «La última vez» según el día registrado', () => {
  const regPeso = (id, fecha, peso) => ({
    ...reg(id, fecha),
    pesoMaximo: peso,
    seriesDetalle: [{ serie: 1, peso, repeticiones: 8 }],
  });
  const abrirLiveEnAyer = async (lista) => {
    await render(<EntrenamientosView entrenamientos={lista} diasConActividad={lista.map((r) => r.fecha)} />);
    await act(async () => {});
    await fireEvent.press(radioDia(ayer()));
    await fireEvent.press(screen.getByRole('button', { name: `Añadir ejercicio al ${legibleAyer()}` }));
    await fireEvent.press(screen.getByRole('button', { name: 'Elegir Press banca' }));
    expect(await screen.findByText(`Registrando el ${legibleAyer()}`)).toBeTruthy();
  };

  it('al registrar ayer con sesiones de anteayer y de hoy muestra la de anteayer', async () => {
    await abrirLiveEnAyer([regPeso('a', hace(2), 40), regPeso('h', hace(0), 70)]);
    expect(screen.getByText(`La última vez · ${etiquetaFecha(hace(2), { conAnio: false })}`)).toBeTruthy();
    expect(screen.getByText('40 × 8 kg')).toBeTruthy();
    expect(screen.queryByText('70 × 8 kg')).toBeNull();
  });

  it('sin sesiones anteriores a ese día no hay tarjeta', async () => {
    await abrirLiveEnAyer([regPeso('h', hace(0), 70)]);
    expect(screen.queryByText(/^La última vez/)).toBeNull();
  });
});
