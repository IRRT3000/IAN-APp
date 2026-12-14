/**
 * Spec 123 (CA-3, CA-10): anillos de Inicio, Siguiente acción y resumen del día con las áreas marcadas.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import MenuBienvenida from '../src/components/MenuBienvenida';
import AnillosDelDia from '../src/components/inicio/AnillosDelDia';
import DaySummaryModal from '../src/components/heatmap/DaySummaryModal';
import ModalMetaNutricion, { TEXTO_METAS_MEDICO } from '../src/components/ModalMetaNutricion';
import { siguienteAccion } from '../src/utils/siguienteAccion';
import { datosResumenDia, textoResumenDia } from '../src/utils/resumenDia';
import { obtenerFechaLocal } from '../src/services/storage';
import { AREAS_SALUD, recargarAreas } from '../src/services/preferenciaAreas';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const SIN_ENTRENO = ['comida', 'agua', 'estudio', 'animo', 'sueno'];
const SIN_COMIDA = ['entreno', 'agua', 'estudio', 'animo', 'sueno'];
const SIN_AGUA = ['entreno', 'comida', 'estudio', 'animo', 'sueno'];

// Todo lo que dispararía cada regla a la vez.
const TODO_PENDIENTE = {
  perfilCompleto: true,
  hayMeta: true,
  ejerciciosHoy: 0,
  diasEntrenadosSemana: 0,
  metaSemanal: 3,
  proteinas: 0,
  metaProteinas: 120,
  aguaMl: 0,
  metaAgua: 3000,
  comidasHoy: 0,
  kcal: 5000,
  metaKcal: 2000,
  estancado: { nombre: 'Press banca' },
  hoyHayActividad: true,
};

describe('CA-3: siguienteAccion respeta las áreas', () => {
  test('sin Entreno nunca dice «Aún no entrenas hoy» ni sugiere salir del estancamiento', () => {
    for (let hora = 0; hora < 24; hora += 1) {
      const id = siguienteAccion({ ...TODO_PENDIENTE, areas: SIN_ENTRENO }, hora).id;
      expect(id).not.toBe('entreno');
      expect(id).not.toBe('estancamiento');
    }
    expect(siguienteAccion({ ...TODO_PENDIENTE, comidasHoy: 2, kcal: 2000, proteinas: 120, aguaMl: 3000, areas: SIN_ENTRENO }, 20).id).toBe('al-dia');
  });

  test('sin Comida nunca pide comida, ni kcal altas ni proteína', () => {
    for (let hora = 0; hora < 24; hora += 1) {
      const id = siguienteAccion({ ...TODO_PENDIENTE, ejerciciosHoy: 1, areas: SIN_COMIDA }, hora).id;
      expect(['comida-pendiente', 'kcal-alta', 'proteina']).not.toContain(id);
    }
  });

  test('sin Agua nunca recuerda el agua', () => {
    const base = { ...TODO_PENDIENTE, ejerciciosHoy: 1, comidasHoy: 2, kcal: 2000, proteinas: 120, estancado: null };
    expect(siguienteAccion(base, 20).id).toBe('agua');
    expect(siguienteAccion({ ...base, areas: SIN_AGUA }, 20).id).toBe('al-dia');
  });

  test('regreso: con Agua marcada, igual que siempre; sin Agua, la acción de la primera área activa', () => {
    const vuelta = { ...TODO_PENDIENTE, hoyHayActividad: false, diasSinActividad: 5 };
    expect(siguienteAccion(vuelta, 9)).toMatchObject({
      id: 'regreso',
      texto: 'Qué bueno verte de nuevo. Empieza con algo pequeño: un vaso de agua ya cuenta.',
      accion: { id: 'agua' },
    });
    expect(siguienteAccion({ ...vuelta, areas: ['comida', 'animo', 'sueno'] }, 9)).toMatchObject({
      id: 'regreso',
      texto: 'Qué bueno verte de nuevo. Empieza con algo pequeño.',
      accion: { id: 'comida', texto: 'Registrar comida' },
    });
    expect(siguienteAccion({ ...vuelta, areas: ['animo'] }, 9).accion).toMatchObject({ id: 'checkin' });
  });
});

describe('CA-10: el resumen del día omite las áreas desmarcadas', () => {
  test('con «Solo cuidar mi salud» no nombra ejercicios ni estudio', () => {
    const datos = {
      ejercicios: 3,
      kcal: 1240,
      metaKcal: 2080,
      aguaMl: 1500,
      metaAgua: 2000,
      suenoHoras: 7,
      minutosEstudio: 30,
    };
    expect(textoResumenDia(datosResumenDia(datos))).toBe(
      'Hoy: 3 ejercicios, 1240 de 2080 kcal, 1,5 L de 2 L de agua, 7 h de sueño y 30 min de estudio.'
    );
    expect(textoResumenDia(datosResumenDia({ ...datos, areas: [...AREAS_SALUD] }))).toBe(
      'Hoy: 1240 de 2080 kcal, 1,5 L de 2 L de agua y 7 h de sueño.'
    );
    expect(datosResumenDia({ ...datos, areas: ['estudio'] }).hayDatos).toBe(true);
    expect(datosResumenDia({ ejercicios: 3, areas: ['agua'] }).hayDatos).toBe(false);
  });
});

const PERFIL = {
  nombre: 'Ana',
  alturaCm: 165,
  pesoKgActual: 70,
  pesoKgBase: 70,
  sexo: 'Mujer',
  objetivo: 'Mantenimiento',
  fechaNacimiento: '1960-01-01',
  diasEntrenoSemana: 3,
  nivelActividad: 'ligera',
  onboardingCompletado: true,
};

const montarInicio = async (props = {}) => {
  await render(
    <MenuBienvenida
      fechaHoy={obtenerFechaLocal()}
      entrenamientos={[]}
      resumenAnual={{}}
      perfilUsuario={PERFIL}
      datosCargados
      onIrAFitnessTracker={jest.fn()}
      onIrANutricion={jest.fn()}
      onIrAEstudio={jest.fn()}
      onIrAHeatmap={jest.fn()}
      {...props}
    />
  );
  await act(async () => {});
};

describe('CA-3: anillos de Inicio', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await recargarAreas();
  });

  test('con las seis, los seis anillos; sin Entreno, no hay anillo «Entreno» ni «Aún no entrenas hoy»', async () => {
    await montarInicio();
    expect(screen.getAllByTestId(/^anillo-celda-/).map((n) => n.props.testID)).toEqual(
      ['entreno', 'calorias', 'animo', 'estudio', 'sueno', 'agua'].map((clave) => `anillo-celda-${clave}`)
    );
    await screen.unmount();
    await montarInicio({ areasActivas: SIN_ENTRENO });
    expect(screen.queryByTestId('anillo-celda-entreno')).toBeNull();
    ['calorias', 'agua', 'estudio', 'animo', 'sueno'].forEach((c) => expect(screen.getByTestId(`anillo-celda-${c}`)).toBeTruthy());
    expect(screen.queryByText(/Aún no entrenas hoy/)).toBeNull();
    expect(screen.getByLabelText(/Cada día suma 5 áreas: comida, agua, estudio, ánimo y sueño\./)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Empezar ejercicio' })).toBeNull();
  });

  test('«Solo cuidar mi salud» conserva el orden relativo de los anillos visibles', async () => {
    await montarInicio({ areasActivas: [...AREAS_SALUD] });
    const celdas = screen.getAllByTestId(/^anillo-celda-/).map((n) => n.props.testID);
    expect(celdas).toEqual(['anillo-celda-calorias', 'anillo-celda-animo', 'anillo-celda-sueno', 'anillo-celda-agua']);
  });
});

describe('Anillos con 1 a 4 áreas', () => {
  let espiaDimensiones;
  beforeEach(() => {
    espiaDimensiones = jest.spyOn(Dimensions, 'get').mockReturnValue({ width: 390, height: 800, scale: 2, fontScale: 1 });
  });
  afterEach(() => espiaDimensiones.mockRestore());

  const ANILLOS = ['entreno', 'calorias', 'agua', 'estudio', 'animo', 'sueno'].map((clave) => ({
    clave,
    etiqueta: clave,
    icono: 'activity',
    valor: 1,
    meta: 2,
    cifra: 1,
    etiquetaAccesible: `Anillo ${clave}`,
    onPress: jest.fn(),
  }));
  const base = (clave) => StyleSheet.flatten(screen.getByTestId(`anillo-celda-${clave}`).props.style).flexBasis;
  const medir = async (ancho) => {
    await fireEvent(screen.getByTestId('anillos-fila'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: ancho, height: 100 } } });
  };

  test('con 4 áreas, 2 × 2 aunque quepan 3; con 1, a todo el ancho', async () => {
    await render(<AnillosDelDia anillos={ANILLOS} areas={[...AREAS_SALUD]} />);
    await medir(358);
    expect(base('calorias')).toBe('50%');
    await screen.unmount();
    await render(<AnillosDelDia anillos={ANILLOS} areas={['estudio']} />);
    await medir(358);
    expect(base('estudio')).toBe('100%');
    expect(screen.getAllByTestId(/^anillo-celda-/)).toHaveLength(1);
  });
});

describe('RF-3: el resumen del día del mapa no pinta las áreas desmarcadas', () => {
  test('sin Estudio ni Entreno no hay filas de esas áreas', async () => {
    await render(
      <DaySummaryModal
        visible
        fechaStr="2026-11-20"
        fechaHoy="2026-11-29"
        resumen={{ comidasCount: 3, calorias: 1500, areas: { entreno: null, comida: 1, agua: null, estudio: null, animo: null, sueno: null } }}
        areasActivas={[...AREAS_SALUD]}
        onClose={jest.fn()}
      />
    );
    await act(async () => {});
    expect(screen.queryByLabelText(/^Entreno:/)).toBeNull();
    expect(screen.queryByLabelText(/^Estudio:/)).toBeNull();
    expect(screen.getByLabelText(/^Comida:/)).toBeTruthy();
  });
});

describe('CA-8: metas según mi médico', () => {
  test('la hoja de metas de Nutrición muestra la línea del médico sobre el formulario', async () => {
    const meta = { calorias: 2000, proteinas: 120, carbohidratos: 220, grasas: 70 };
    await render(
      <ModalMetaNutricion visible metaActiva={meta} metaAutomatica={meta} onCerrar={jest.fn()} onGuardar={jest.fn()} />
    );
    await act(async () => {});
    expect(screen.getByText(TEXTO_METAS_MEDICO)).toBeTruthy();
    expect(TEXTO_METAS_MEDICO).toBe('¿Tu médico te dio metas? Escríbelas aquí');
  });
});
