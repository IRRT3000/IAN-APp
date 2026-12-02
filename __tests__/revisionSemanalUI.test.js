/** Spec 089, CA-3: sección «Revisión semanal» de Nutrición. Spec 102, CA-7 y CA-8: motivo y «Deshacer». */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import TarjetaRevisionSemanal from '../src/components/nutricion/TarjetaRevisionSemanal';
import NutricionView from '../src/components/NutricionView';
import * as storage from '../src/services/storage';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as sonidos from '../src/services/sonidos';
import { mostrarAlerta } from '../src/utils/alertUtils';
import { sumarDias } from '../src/utils/tendenciaPeso';
import { deshacerPendiente, reiniciarDeshacerParaTests, suscribirDeshacer } from '../src/utils/deshacer';

jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  cargarCambiosFisicos: jest.fn(),
  guardarMetaNutricion: jest.fn(),
}));
jest.mock('../src/utils/alertUtils', () => ({
  ...jest.requireActual('../src/utils/alertUtils'),
  mostrarAlerta: jest.fn(),
}));

const HOY = '2026-12-01';
const d = (n) => sumarDias(HOY, -n);
const PESOS = [21, 16, 11, 6, 1].map((n, i) => ({ fecha: d(n), pesoKg: 80 - 0.2 * i, creadoEn: i }));
const COMIDAS = Array.from({ length: 20 }, (_, i) => ({ fecha: d(21 - i), calorias: 2000 }));
const PERFIL = {
  onboardingCompletado: true,
  alturaCm: 180,
  pesoKgActual: 80,
  sexo: 'Hombre',
  fechaNacimiento: '1995-01-01',
  objetivo: 'Mantenimiento',
  preferenciaProteina: 'normal',
};
const BOTON = 'Usar 2310 kcal como meta';

const montar = (props = {}) =>
  render(
    <TarjetaRevisionSemanal
      comidas={COMIDAS}
      perfil={PERFIL}
      metaActiva={{ calorias: 2100 }}
      fechaHoy={HOY}
      onMetaGuardada={jest.fn()}
      {...props}
    />
  );

beforeEach(() => {
  jest.clearAllMocks();
  storage.cargarCambiosFisicos.mockResolvedValue(PESOS);
  storage.guardarMetaNutricion.mockImplementation(async (m) => m);
});

it('con datos muestra el gasto, el detalle y el botón; pulsar guarda la meta manual', async () => {
  const onMetaGuardada = jest.fn();
  await montar({ onMetaGuardada });
  expect(await screen.findByText('Tu gasto real estimado: 2310 kcal al día')).toBeTruthy();
  expect(screen.getByText('En 20 días comiste 2000 kcal de media y tu peso de tendencia bajó 0,8 kg.')).toBeTruthy();
  expect(screen.getByText(/Pasará a ser tu meta propia/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: BOTON }));
  expect(storage.guardarMetaNutricion).toHaveBeenCalledWith(
    expect.objectContaining({ modo: 'manual', calorias: 2310, proteinas: 128, grasas: 64 })
  );
  expect(onMetaGuardada).toHaveBeenCalledWith(expect.objectContaining({ calorias: 2310 }), { modo: 'auto' });
  // Spec 102: `topado` solo explica la cifra; no se guarda.
  expect(storage.guardarMetaNutricion.mock.calls[0][0]).not.toHaveProperty('topado');
});

it('doble toque guarda una sola vez', async () => {
  let resolver;
  storage.guardarMetaNutricion.mockImplementation(() => new Promise((r) => (resolver = r)));
  await montar();
  const boton = await screen.findByRole('button', { name: BOTON });
  await fireEvent.press(boton);
  await fireEvent.press(boton);
  await act(async () => resolver({ modo: 'manual', calorias: 2310 }));
  expect(storage.guardarMetaNutricion).toHaveBeenCalledTimes(1);
});

it('si falla al guardar, avisa y no llama al padre', async () => {
  storage.guardarMetaNutricion.mockRejectedValue(new Error('x'));
  const onMetaGuardada = jest.fn();
  await montar({ onMetaGuardada });
  await fireEvent.press(await screen.findByRole('button', { name: BOTON }));
  expect(mostrarAlerta).toHaveBeenCalledWith('No se pudo guardar la meta', expect.any(String));
  expect(onMetaGuardada).not.toHaveBeenCalled();
});

it('meta ya cercana: sin botón y con el aviso', async () => {
  await montar({ metaActiva: { calorias: 2300 } });
  expect(await screen.findByText('Tu meta ya encaja con tu gasto real.')).toBeTruthy();
  expect(screen.queryByRole('button', { name: /como meta/ })).toBeNull();
});

it('sin perfil completo: solo el gasto, sin botón ni aviso', async () => {
  await montar({ perfil: { ...PERFIL, onboardingCompletado: false } });
  expect(await screen.findByText('Tu gasto real estimado: 2310 kcal al día')).toBeTruthy();
  expect(screen.queryByRole('button', { name: /como meta/ })).toBeNull();
  expect(screen.queryByText('Tu meta ya encaja con tu gasto real.')).toBeNull();
});

it('sin datos: dice lo que falta', async () => {
  storage.cargarCambiosFisicos.mockResolvedValue([]);
  await montar();
  expect(await screen.findByText('Necesito tu peso de al menos 4 días distintos, con 14 días o más entre el primero y el último. Llevas 0 días con peso.')).toBeTruthy();
  expect(screen.queryByText('Funciona mejor si registras todo lo que comes.')).toBeNull();
});

it('Spec 102, CA-7: con propuesta explica por qué sube y que la cifra se afina', async () => {
  await montar();
  expect(
    await screen.findByText(
      'Tu gasto real es mayor de lo que calculaba la fórmula, así que puedes comer más y seguir con tu objetivo.'
    )
  ).toBeTruthy();
  expect(screen.getByText('El peso sube y baja con el agua; la cifra se afina cada semana.')).toBeTruthy();
  // 2100 → 2310: 210 kcal, por debajo del tope.
  expect(screen.queryByText('El cambio se limita a 300 kcal por semana.')).toBeNull();
});

it('Spec 102, CA-7: con la diferencia en el tope lo dice', async () => {
  await montar({ metaActiva: { calorias: 1900 } });
  expect(await screen.findByRole('button', { name: 'Usar 2200 kcal como meta' })).toBeTruthy();
  expect(screen.getByText('El cambio se limita a 300 kcal por semana.')).toBeTruthy();
});

it('Spec 102: pasa al padre la meta guardada de antes (propia)', async () => {
  const previa = { modo: 'manual', calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 };
  await AsyncStorage.setItem(storage.STORAGE_KEY_META_NUTRICION, JSON.stringify(previa));
  const onMetaGuardada = jest.fn();
  await montar({ onMetaGuardada });
  await fireEvent.press(await screen.findByRole('button', { name: BOTON }));
  expect(onMetaGuardada).toHaveBeenCalledWith(expect.objectContaining({ calorias: 2310 }), previa);
  await AsyncStorage.removeItem(storage.STORAGE_KEY_META_NUTRICION);
});

/** Spec 102, CA-8: «Deshacer» en Nutrición vuelve a dejar la meta de antes tal cual. */
describe('Spec 102, CA-8: deshacer la meta propuesta', () => {
  const HOY_REAL = storage.obtenerFechaLocal();
  const dr = (n) => sumarDias(HOY_REAL, -n);
  const PESOS_R = [21, 16, 11, 6, 1].map((n, i) => ({ fecha: dr(n), pesoKg: 80 - 0.2 * i, creadoEn: i }));
  const COMIDAS_R = Array.from({ length: 20 }, (_, i) => ({
    id: `c${i}`,
    fecha: dr(21 - i),
    calorias: 2000,
    nombre: 'Comida',
    tipo: 'Comida',
  }));
  let avisos;
  let quitar;

  beforeEach(async () => {
    await AsyncStorage.clear();
    reiniciarDeshacerParaTests();
    storage.cargarCambiosFisicos.mockResolvedValue(PESOS_R);
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(null);
    jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
    avisos = [];
    quitar = suscribirDeshacer((a) => avisos.push(a));
  });
  afterEach(() => {
    quitar();
    reiniciarDeshacerParaTests();
    jest.restoreAllMocks();
  });

  // Spec 152 (CA-4): la nota de la meta vive tras el ícono «Más información sobre tu meta».
  const verNotaMeta = async (patron) => {
    await fireEvent.press(screen.getByRole('button', { name: 'Más información sobre tu meta' }));
    expect(screen.getByText(patron)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Entendido' }));
  };

  const montarNutricion = async () => {
    await render(<NutricionView perfilUsuario={PERFIL} comidasExternas={COMIDAS_R} />);
    await act(async () => {});
  };

  it('con meta automática: aviso «Meta cambiada a N kcal» y al deshacer vuelve la automática', async () => {
    await montarNutricion();
    await verNotaMeta(/Meta automática según tu perfil/);
    const boton = await screen.findByRole('button', { name: /^Usar \d+ kcal como meta$/ });
    const kcal = Number(boton.props.accessibilityLabel.match(/\d+/)[0]);
    await fireEvent.press(boton);
    expect(storage.guardarMetaNutricion).toHaveBeenCalledWith(expect.objectContaining({ modo: 'manual', calorias: kcal }));
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toMatchObject({ texto: `Meta cambiada a ${kcal} kcal`, textoDeshecho: 'Meta anterior recuperada' });
    await verNotaMeta(/Calorías propias/);

    await act(async () => {
      await deshacerPendiente(avisos[0].id);
    });
    expect(storage.guardarMetaNutricion).toHaveBeenLastCalledWith({ modo: 'auto' });
    await verNotaMeta(/Meta automática según tu perfil/);
  });

  it('deshacer cuando la vista ya es otra instancia (se cambió de pestaña y se volvió): relee la meta', async () => {
    // Con el guardado real: escribe en el almacenamiento y avisa con `avisarCambioHabitos`.
    const real = jest.requireActual('../src/services/storage');
    storage.guardarMetaNutricion.mockImplementation(real.guardarMetaNutricion);
    const primera = await render(<NutricionView perfilUsuario={PERFIL} comidasExternas={COMIDAS_R} />);
    await act(async () => {});
    await fireEvent.press(await screen.findByRole('button', { name: /^Usar \d+ kcal como meta$/ }));
    expect(avisos).toHaveLength(1);
    // Cambio de pestaña: la vista se desmonta y al volver se monta otra (lee la meta manual).
    await primera.unmount();
    await montarNutricion();
    await verNotaMeta(/Calorías propias/);
    await act(async () => {
      await deshacerPendiente(avisos[0].id);
    });
    await act(async () => {});
    expect(JSON.parse(await AsyncStorage.getItem(storage.STORAGE_KEY_META_NUTRICION))).toEqual({ modo: 'auto' });
    await verNotaMeta(/Meta automática según tu perfil/);
  });

  it('con meta propia previa: al deshacer se restaura esa misma', async () => {
    const previa = { modo: 'manual', calorias: 2100, proteinas: 150, carbohidratos: 220, grasas: 60 };
    await AsyncStorage.setItem(storage.STORAGE_KEY_META_NUTRICION, JSON.stringify(previa));
    await montarNutricion();
    await fireEvent.press(await screen.findByRole('button', { name: BOTON }));
    expect(avisos[0].texto).toBe('Meta cambiada a 2310 kcal');
    await act(async () => {
      await deshacerPendiente(avisos[0].id);
    });
    expect(storage.guardarMetaNutricion).toHaveBeenLastCalledWith(previa);
  });
});
