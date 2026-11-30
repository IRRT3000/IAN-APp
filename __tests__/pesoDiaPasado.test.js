/**
 * Anotar o borrar un peso en un día pasado (Spec 098, CA-3 a CA-6).
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import CambioFisicoView from '../src/components/CambioFisicoView';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import {
  STORAGE_KEY_CAMBIOS_FISICOS,
  cargarCambiosFisicos,
  cargarPerfilUsuario,
  eliminarCambioFisico,
  guardarCambioFisico,
  guardarPerfilCompletoUsuario,
  obtenerFechaLocal,
  restaurarCambioFisico,
} from '../src/services/storage';
import { compararCambioFisicoConGemini } from '../src/services/gemini';
import { seriePeso } from '../src/utils/evolucionPeso';
import { sumarDias } from '../src/utils/tendenciaPeso';
import { etiquetaFecha, etiquetaFechaConAnioSiOtro } from '../src/utils/etiquetasFecha';
import { usarDomingo } from '../test-utils/relojFijo';

jest.mock('../src/services/gemini', () => ({
  ...jest.requireActual('../src/services/gemini'),
  compararCambioFisicoConGemini: jest.fn(() =>
    Promise.resolve({ evolucion: 'Mejor.', recomendacionesOptimizacion: [], modeloUsado: 'prueba' })
  ),
}));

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

const peso = (id, fecha, pesoKg, extra = {}) => ({
  id,
  fecha,
  hora12h: '08:00 AM',
  momentoDia: 'En ayunas',
  pesoKg,
  alturaCm: 178,
  soloPeso: true,
  urisFotos: [],
  cantidadFotos: 0,
  ...extra,
});

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  // Spec 115: «Comparar» con clave (falsa; Gemini está simulado). Sin clave sería el botón de IA apagado.
  jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('clave-de-prueba');
});

describe('CA-3: guardarCambioFisico con fecha', () => {
  const HOY = '2026-11-29';
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 10, 29, 10, 0, 0), doNotFake: ['nextTick', 'queueMicrotask'] });
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('inserta por fecha y no toca el peso del perfil si hay uno más reciente', async () => {
    await guardarPerfilCompletoUsuario({ ...PERFIL, pesoKgActual: 80 });
    await AsyncStorage.setItem(
      STORAGE_KEY_CAMBIOS_FISICOS,
      JSON.stringify([peso('a', HOY, 80), peso('b', '2026-11-20', 82)])
    );
    const lista = await guardarCambioFisico({ soloPeso: true, fecha: '2026-11-25', pesoKg: 81, hora12h: '' });
    expect(lista.map((r) => r.fecha)).toEqual([HOY, '2026-11-25', '2026-11-20']);
    expect(lista[1].hora12h).toBe('');
    expect((await cargarPerfilUsuario()).pesoKgActual).toBe(80);
  });

  it('el mismo día que el más reciente va primero y actualiza el perfil', async () => {
    await guardarPerfilCompletoUsuario({ ...PERFIL, pesoKgActual: 80 });
    await AsyncStorage.setItem(
      STORAGE_KEY_CAMBIOS_FISICOS,
      JSON.stringify([peso('a', HOY, 80), peso('b', '2026-11-20', 82)])
    );
    const lista = await guardarCambioFisico({ soloPeso: true, fecha: HOY, pesoKg: 79.4, hora12h: '09:30 AM' });
    expect(lista[0]).toMatchObject({ pesoKg: 79.4, fecha: HOY, hora12h: '09:30 AM' });
    expect((await cargarPerfilUsuario()).pesoKgActual).toBe(79.4);
  });

  it('una fecha futura o inválida lanza y no escribe', async () => {
    // setItem ya es un jest.fn del mock de AsyncStorage: se cuentan sus llamadas (spyOn + restore lo rompería).
    const antes = AsyncStorage.setItem.mock.calls.length;
    await expect(guardarCambioFisico({ soloPeso: true, fecha: '2026-11-30', pesoKg: 80 })).rejects.toThrow(
      'La fecha no es válida.'
    );
    await expect(guardarCambioFisico({ soloPeso: true, fecha: '2026-13-01', pesoKg: 80 })).rejects.toThrow(
      'La fecha no es válida.'
    );
    expect(AsyncStorage.setItem.mock.calls.length).toBe(antes);
  });

  it('«Deshacer» reinserta por fecha aunque se haya anotado otro peso durante el aviso', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_CAMBIOS_FISICOS,
      JSON.stringify([peso('a', HOY, 80), peso('b', '2026-11-25', 81), peso('c', '2026-11-20', 82)])
    );
    let borrado = null;
    await eliminarCambioFisico('b', { alBorrar: (d) => { borrado = d; } });
    await guardarCambioFisico({ soloPeso: true, fecha: '2026-11-27', pesoKg: 80.5, hora12h: '' });
    const lista = await restaurarCambioFisico(borrado.item, borrado.indice);
    expect(lista.map((r) => r.fecha)).toEqual([HOY, '2026-11-27', '2026-11-25', '2026-11-20']);
    expect(lista.filter((r) => r.id === 'b')).toHaveLength(1);
  });

  it('«Deshacer» usa el índice solo para desempatar dentro de la misma fecha', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_CAMBIOS_FISICOS,
      JSON.stringify([peso('a1', HOY, 80), peso('a2', HOY, 80.2), peso('c', '2026-11-20', 82)])
    );
    let borrado = null;
    await eliminarCambioFisico('a2', { alBorrar: (d) => { borrado = d; } });
    const lista = await restaurarCambioFisico(borrado.item, borrado.indice);
    expect(lista.map((r) => r.id)).toEqual(['a1', 'a2', 'c']);
  });
});

const hoy = () => obtenerFechaLocal();

/** Envuelve la vista con su lista en estado, como hace App. */
function Envoltorio({ inicial }) {
  const [lista, setLista] = useState(inicial);
  return (
    <CambioFisicoView
      cambiosExternos={lista}
      entrenamientosHoy={[]}
      comidasHoy={[]}
      perfilExterno={PERFIL}
      perfilUsuario={PERFIL}
      onCambioFisicoActualizado={async (nueva) => setLista(nueva)}
      onPerfilActualizado={jest.fn()}
    />
  );
}

const montar = async (inicial) => {
  await AsyncStorage.setItem(STORAGE_KEY_CAMBIOS_FISICOS, JSON.stringify(inicial));
  await render(<Envoltorio inicial={inicial} />);
  await act(async () => {});
};

const radioDia = (fecha) =>
  screen.getByRole('radio', { name: new RegExp(`^${etiquetaFecha(fecha, { conAnio: false })}`) });

const irAHace10 = async () => {
  await fireEvent.press(screen.getByRole('button', { name: 'Semana anterior' }));
  await fireEvent.press(radioDia(sumarDias(hoy(), -10)));
};

describe('CA-4 y CA-5: Físico en un día de hace 10 días', () => {
  // Spec 141: reloj fijo (solo `Date`) en domingo 29/11/2026: hace 10 días es el jueves 19/11, de la semana anterior.
  usarDomingo();
  it('anota el peso en ese día sin mover el último peso ni el anterior de un chequeo', async () => {
    const hace10 = sumarDias(hoy(), -10);
    const legible = etiquetaFecha(hace10, { conAnio: false });
    const chequeo = (id, fecha, pesoKg) =>
      peso(id, fecha, pesoKg, { soloPeso: false, cantidadFotos: 1, resumenSimple: 'Ok.', veredicto: 7 });
    await guardarPerfilCompletoUsuario({ ...PERFIL, pesoKgActual: 79 });
    await montar([chequeo('f2', hoy(), 79), chequeo('f1', sumarDias(hoy(), -20), 81)]);
    const pesoPerfilAntes = (await cargarPerfilUsuario()).pesoKgActual;

    await irAHace10();
    expect(screen.getByText(`Viendo el ${legible}`)).toBeTruthy();
    expect(screen.getByText('Puedes anotar o borrar el peso de este día. Las fotos son solo de hoy.')).toBeTruthy();
    expect(screen.queryByText('Nuevas fotos de progreso')).toBeNull();
    expect(screen.getByText('Sin chequeos este día.')).toBeTruthy();

    // Spec 100 (ajuste de la 098): con el año si el día cae en el año anterior.
    const conAnio = etiquetaFechaConAnioSiOtro(hace10, hoy());
    await fireEvent.press(screen.getByRole('button', { name: `Anotar peso del ${conAnio}` }));
    expect(screen.getByText(`Día: ${conAnio}`)).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'En ayunas' })).toBeChecked();
    // Spec 120 (RF-3): 77,5 queda a menos de 5 kg del chequeo anterior (81), así que no pregunta «¿Seguro?».
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos'), '77,5');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar peso' }));
    await act(async () => {});

    const guardados = await cargarCambiosFisicos();
    expect(guardados.map((r) => r.fecha)).toEqual([hoy(), hace10, sumarDias(hoy(), -20)]);
    expect(guardados[1]).toMatchObject({ pesoKg: 77.5, fecha: hace10, hora12h: '', momentoDia: 'En ayunas' });
    // Hay un registro posterior: el peso del perfil no cambia.
    expect((await cargarPerfilUsuario()).pesoKgActual).toBe(pesoPerfilAntes);

    // La tarjeta muestra solo el momento y se puede borrar.
    expect(screen.getByText('En ayunas')).toBeTruthy();
    expect(screen.queryByText(/AM · En ayunas/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Borrar peso de 77,5 kg' })).toBeTruthy();

    // CA-5: la serie de la gráfica lo incluye en orden ascendente.
    const serie = seriePeso(guardados, { hoy: hoy() });
    expect(serie.map((p) => p.fecha)).toEqual([sumarDias(hoy(), -20), hace10, hoy()]);

    // «Volver a hoy» devuelve la tira a la semana actual.
    await fireEvent.press(screen.getByRole('button', { name: 'Volver a hoy' }));
    expect(radioDia(hoy())).toBeChecked();
    expect(screen.getByRole('button', { name: 'Semana siguiente' })).toBeDisabled();

    // CA-5: la celda «Peso» sigue con el de hoy y el anterior del chequeo de hoy es el chequeo con fotos.
    expect(screen.getByLabelText(/^Peso: 79 .*último registro$/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Comparar con el registro anterior' }));
    await act(async () => {});
    expect(compararCambioFisicoConGemini).toHaveBeenCalledWith(
      expect.objectContaining({ registroAnterior: expect.objectContaining({ id: 'f1' }) })
    );
  });

  it('un peso de un día pasado se puede borrar', async () => {
    const hace10 = sumarDias(hoy(), -10);
    await montar([peso('p', hace10, 76)]);
    await irAHace10();
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar peso de 76 kg' }));
    await waitFor(async () => expect(await cargarCambiosFisicos()).toEqual([]));
  });
});

describe('CA-6: la fecha se fija al abrir', () => {
  // Spec 141: reloj fijo (solo `Date`) en domingo 29/11/2026: hace 10 días es el jueves 19/11, de la semana anterior.
  usarDomingo();
  it('cerrar sin tocar nada no pide confirmación', async () => {
    await montar([]);
    await irAHace10();
    const alerta = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await fireEvent.press(screen.getByRole('button', { name: /^Anotar peso del / }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(alerta).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Peso en kilogramos')).toBeNull();
    alerta.mockRestore();
  });

  it('«Volver a hoy» con el modal abierto no cambia el día del guardado', async () => {
    const hace10 = sumarDias(hoy(), -10);
    await montar([]);
    await irAHace10();
    await fireEvent.press(screen.getByRole('button', { name: /^Anotar peso del / }));
    // El banner sigue montado detrás del modal.
    await fireEvent.press(screen.getByRole('button', { name: 'Volver a hoy' }));
    expect(screen.getByText(`Día: ${etiquetaFechaConAnioSiOtro(hace10, hoy())}`)).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos'), '75');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar peso' }));
    await act(async () => {});
    const guardados = await cargarCambiosFisicos();
    expect(guardados).toHaveLength(1);
    expect(guardados[0]).toMatchObject({ fecha: hace10, hora12h: '' });
  });

  it('un peso de hoy conserva su hora', async () => {
    await montar([]);
    await fireEvent.press(screen.getByRole('button', { name: 'Anotar peso sin fotos' }));
    expect(screen.getByText('Día: Hoy')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos'), '75');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar peso' }));
    await act(async () => {});
    const [registro] = await cargarCambiosFisicos();
    expect(registro.fecha).toBe(hoy());
    // Spec 106 (D2): la hora nueva se guarda en 24 h, sin AM/PM.
    expect(registro.hora12h).toMatch(/^\d{1,2}:\d{2}$/);
  });
});
