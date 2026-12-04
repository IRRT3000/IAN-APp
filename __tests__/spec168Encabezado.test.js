/**
 * Spec 168: encabezado común (engranaje de Ajustes en las 5 pestañas), acciones movidas al contenido,
 * Físico sin tira de semana y el día del peso elegido en «Anotar peso».
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MenuBienvenida from '../src/components/MenuBienvenida';
import EntrenamientosView from '../src/components/EntrenamientosView';
import NutricionView from '../src/components/NutricionView';
import CambioFisicoView from '../src/components/CambioFisicoView';
import EstudioConCrono from '../test-utils/EstudioConCrono';
import ModalAnotarPeso from '../src/components/cambioFisico/ModalAnotarPeso';
import { obtenerFechaLocal } from '../src/services/storage';
import { etiquetaFechaConAnioSiOtro, fechaEncabezado } from '../src/utils/etiquetasFecha';
import { sumarDias } from '../src/utils/tendenciaPeso';
import { TOKENS } from '../src/theme/tokens';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);
jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/components/SesionEstudioModal', () => () => null);
jest.mock('../src/components/GestionMateriasModal', () => () => null);
jest.mock('../src/components/DetalleSesionEstudioModal', () => () => null);

const HOY = obtenerFechaLocal();
const PERFIL = {
  nombre: 'Ian',
  sexo: 'Hombre',
  fechaNacimiento: '1996-05-10',
  alturaCm: 178,
  pesoKgBase: 80,
  fechaInicioEntreno: '2024-02-01',
  objetivo: 'Recomposición',
  onboardingCompletado: true,
};

beforeEach(async () => {
  await AsyncStorage.clear();
});

const VISTAS = [
  ['Inicio', (f) => <MenuBienvenida fechaHoy={HOY} entrenamientos={[]} resumenAnual={{}} perfilUsuario={PERFIL} onAbrirConfiguracion={f} />],
  ['Entrenos', (f) => <EntrenamientosView entrenamientos={[]} onAbrirAjustes={f} />],
  ['Nutrición', (f) => <NutricionView comidasExternas={[]} perfilUsuario={PERFIL} onAbrirAjustes={f} />],
  ['Físico', (f) => <CambioFisicoView cambiosExternos={[]} perfilExterno={PERFIL} perfilUsuario={PERFIL} onAbrirAjustes={f} />],
  ['Estudio', (f) => <EstudioConCrono sesionesExternas={[]} materiasExternas={[]} datosCargados onAbrirAjustes={f} />],
];

describe('CA-1: la esquina abre Ajustes en las 5 pestañas, con el mismo título', () => {
  it.each(VISTAS)('%s', async (_nombre, crear) => {
    const abrir = jest.fn();
    await render(crear(abrir));
    await act(async () => {});
    const titulo = screen.getAllByRole('header').find((h) => h.props['aria-level'] === 1);
    expect(titulo.props.style).toEqual(expect.arrayContaining([TOKENS.typography.title1]));
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir configuración' }));
    expect(abrir).toHaveBeenCalledTimes(1);
    await screen.unmount();
  });
});

describe('CA-2 y CA-5: las acciones viejas siguen con su nombre, ahora en el contenido', () => {
  it('Entrenos: «Catálogo» junto a los secundarios', async () => {
    await render(<EntrenamientosView entrenamientos={[]} />);
    await act(async () => {});
    expect(screen.getByRole('button', { name: 'Buscar en catálogo de ejercicios' })).toBeTruthy();
    expect(screen.getByText('Catálogo')).toBeTruthy();
  });

  it('Nutrición: «Meta» en la tarjeta de calorías abre el editor', async () => {
    await render(<NutricionView comidasExternas={[]} perfilUsuario={PERFIL} />);
    await act(async () => {});
    expect(screen.getByText('Editar meta')).toBeTruthy(); // Spec 314 (CA-4)
    await fireEvent.press(screen.getByRole('button', { name: 'Editar meta diaria' }));
    expect(await screen.findByLabelText('Guardar meta')).toBeTruthy();
  });

  it('Estudio: «Materias» al final de la fila de materias', async () => {
    await render(<EstudioConCrono sesionesExternas={[]} materiasExternas={[]} datosCargados />);
    await act(async () => {});
    expect(screen.getByRole('button', { name: 'Abrir gestión de materias' })).toBeTruthy();
    expect(screen.getByText('Materias')).toBeTruthy();
  });

  // Spec 290 (CA-8): la edición se abre desde las filas «Estatura» y «Edad y experiencia» de «Perfil».
  it('Físico: las filas del perfil abren la edición; sin perfil real, «Completar perfil»', async () => {
    const editar = jest.fn();
    await render(<CambioFisicoView cambiosExternos={[]} perfilExterno={PERFIL} perfilUsuario={PERFIL} onAbrirEdicionPerfil={editar} />);
    await act(async () => {});
    await fireEvent.press(screen.getByRole('button', { name: /^Estatura, / }));
    await fireEvent.press(screen.getByRole('button', { name: /^Edad y experiencia, / }));
    expect(editar).toHaveBeenCalledTimes(2);
    await screen.unmount();

    const completar = jest.fn();
    const sinPerfil = { nombre: '', onboardingCompletado: false };
    await render(
      <CambioFisicoView cambiosExternos={[]} perfilExterno={sinPerfil} perfilUsuario={sinPerfil} onAbrirEdicionPerfil={editar} onCompletarPerfil={completar} />
    );
    await act(async () => {});
    await fireEvent.press(screen.getByRole('button', { name: 'Completar perfil' }));
    expect(completar).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /^Estatura, / })).toBeNull();
  });
});

describe('CA-3: Físico sin tira de semana', () => {
  it('lista agrupada por fecha, del más reciente al más antiguo', async () => {
    const hace3 = sumarDias(HOY, -3);
    const reg = (id, fecha, pesoKg) => ({ id, fecha, hora12h: '', momentoDia: 'En ayunas', pesoKg, soloPeso: true, urisFotos: [], cantidadFotos: 0 });
    await render(
      <CambioFisicoView cambiosExternos={[reg('a', hace3, 80), reg('b', HOY, 79)]} perfilExterno={PERFIL} perfilUsuario={PERFIL} />
    );
    await act(async () => {});
    expect(screen.queryByRole('button', { name: 'Semana anterior' })).toBeNull();
    // Spec 290 (CA-7): «Historial» con la cuenta en su nombre y la fecha en la columna de cada fila.
    expect(screen.getByRole('header', { name: 'Historial, 2 registros' })).toBeTruthy();
    const fechas = [etiquetaFechaConAnioSiOtro(HOY, HOY), etiquetaFechaConAnioSiOtro(hace3, HOY)];
    const columnas = screen.getAllByLabelText(new RegExp(`^(${fechas.join('|')})$`));
    expect(columnas.map((c) => c.props.accessibilityLabel)).toEqual(fechas);
  });

  it('sin ningún chequeo, una sola frase', async () => {
    await render(<CambioFisicoView cambiosExternos={[]} perfilExterno={PERFIL} perfilUsuario={PERFIL} />);
    await act(async () => {});
    // Spec 290 (CA-9): el vacío ya no repite «Sin chequeos todavía» ni lleva botón propio.
    expect(screen.getByText('Anota tu peso o haz fotos para seguir tu cambio.')).toBeTruthy();
  });
});

describe('Decisión de Ian: el día del peso se elige al anotarlo', () => {
  const HOY_FIJO = '2026-12-02';
  const abrir = async (onGuardar) => {
    await render(<ModalAnotarPeso visible pesoInicial={80} fecha={HOY_FIJO} fechaHoy={HOY_FIJO} onCerrar={jest.fn()} onGuardar={onGuardar} />);
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos'), '79,5');
  };

  it('por defecto «Hoy»', async () => {
    const onGuardar = jest.fn();
    await abrir(onGuardar);
    expect(screen.getByRole('radio', { name: 'Hoy' })).toBeChecked();
    expect(screen.queryByLabelText('Elegir día')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar peso' }));
    expect(onGuardar).toHaveBeenCalledWith(79.5, expect.any(String), HOY_FIJO);
  });

  it('«Ayer» da el día anterior en fecha local, también al cambiar de mes', async () => {
    const onGuardar = jest.fn();
    await render(<ModalAnotarPeso visible pesoInicial={80} fecha="2026-12-01" fechaHoy="2026-12-01" onCerrar={jest.fn()} onGuardar={onGuardar} />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Ayer' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar peso' }));
    expect(onGuardar).toHaveBeenCalledWith(80, expect.any(String), '2026-11-30');
  });

  it('«Otro día» muestra los 14 días anteriores y guarda el elegido', async () => {
    const onGuardar = jest.fn();
    await abrir(onGuardar);
    await fireEvent.press(screen.getByRole('radio', { name: 'Otro día' }));
    const dias = screen.getByLabelText('Elegir día');
    expect(dias).toBeTruthy();
    expect(screen.getByRole('radio', { name: fechaEncabezado('2026-12-01', HOY_FIJO) })).toBeTruthy();
    expect(screen.getByRole('radio', { name: fechaEncabezado('2026-11-18', HOY_FIJO) })).toBeTruthy();
    expect(screen.queryByRole('radio', { name: fechaEncabezado('2026-11-17', HOY_FIJO) })).toBeNull();
    // Al entrar en «Otro día» queda elegido anteayer.
    expect(screen.getByRole('radio', { name: fechaEncabezado('2026-11-30', HOY_FIJO) })).toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: fechaEncabezado('2026-11-22', HOY_FIJO) }));
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar peso' }));
    expect(onGuardar).toHaveBeenCalledWith(79.5, expect.any(String), '2026-11-22');
  });
});
