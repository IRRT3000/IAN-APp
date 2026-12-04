/**
 * Spec 112: lenguaje claro en pantalla (CA-1, CA-3, CA-4 y CA-6).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import CambioFisicoView from '../src/components/CambioFisicoView';
import PanelConfiguracionLateral from '../src/components/PanelConfiguracionLateral';
import CatalogoEjerciciosModal from '../src/components/CatalogoEjerciciosModal';
import EntrenamientosView from '../src/components/EntrenamientosView';
import ModalProgresoEjercicio from '../src/components/entrenamientos/ModalProgresoEjercicio';
import ModalAnotarPeso from '../src/components/cambioFisico/ModalAnotarPeso';
import ModalPesoObjetivo from '../src/components/cambioFisico/ModalPesoObjetivo';
import ModalComidaManual from '../src/components/ModalComidaManual';
import { STORAGE_KEY_NOTAS_EJERCICIO, cargarPerfilUsuario, obtenerFechaLocal } from '../src/services/storage';

jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/components/SeccionRespaldo', () => () => null);
jest.mock('../src/services/apiKeyStorage', () => ({
  ...jest.requireActual('../src/services/apiKeyStorage'),
  cargarApiKeyGemini: jest.fn(() => Promise.resolve(null)),
}));
jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const encadenable = () => new Proxy({}, { get: () => () => encadenable() });
  return {
    GestureHandlerRootView: ({ children, style }) => React.createElement(require('react-native').View, { style }, children),
    GestureDetector: ({ children }) => children,
    Gesture: { Pan: encadenable, Tap: encadenable },
  };
});

const PERFIL = {
  nombre: 'Prueba',
  sexo: 'Hombre',
  fechaNacimiento: '1996-05-10',
  alturaCm: 178,
  pesoKgBase: 80,
  fechaInicioEntreno: '2024-02-01',
  objetivo: 'Definición',
  onboardingCompletado: true,
};

const esperar = () =>
  act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });

const VIEJO = 'Flexiones de pecho (Push-ups)';
const reg = (id, ejercicio, fecha, reps) => ({
  id,
  ejercicio,
  fecha,
  creadoEn: Number(id.replace(/\D/g, '')) || 1,
  grupoMuscular: 'Pecho',
  implemento: 'Corporal',
  series: 1,
  repeticiones: reps,
  seriesDetalle: [{ serie: 1, peso: 0, repeticiones: reps }],
});

beforeEach(async () => {
  await AsyncStorage.clear();
});
afterEach(() => jest.restoreAllMocks());

describe('CA-1: objetivo con su nombre claro y el valor guardado intacto', () => {
  // Spec 290 (CA-8): la fila «Objetivo» y su hoja sustituyen a los chips.
  test('la fila y la hoja de objetivo de Físico muestran «Bajar de peso» y el perfil sigue con «Definición»', async () => {
    await AsyncStorage.setItem('@fitness_tracker_perfil_v1', JSON.stringify(PERFIL));
    await render(
      <CambioFisicoView cambiosExternos={[]} entrenamientosHoy={[]} comidasHoy={[]} perfilExterno={PERFIL} perfilUsuario={PERFIL} />
    );
    await esperar();
    await fireEvent.press(screen.getByRole('button', { name: 'Objetivo, Bajar de peso' }));
    expect(screen.getByRole('radio', { name: 'Bajar de peso' })).toBeChecked();
    ['Ganar músculo', 'Mantener mi peso', 'Perder grasa y ganar músculo'].forEach((t) =>
      expect(screen.getByRole('radio', { name: t })).not.toBeChecked()
    );
    expect(screen.queryByText('Definición')).toBeNull();
    expect((await cargarPerfilUsuario()).objetivo).toBe('Definición');
  });

  test('la insignia de Configuración dice «Bajar de peso» (Spec 239: sin mayúsculas)', async () => {
    await render(<PanelConfiguracionLateral visible onCerrar={jest.fn()} perfilUsuario={PERFIL} />);
    await esperar();
    expect(screen.getByText('Bajar de peso')).toBeTruthy();
    expect(screen.queryByText('DEFINICIÓN')).toBeNull();
  });
});

describe('CA-3: «Después de entrenar»', () => {
  test('un peso guardado con «Post-entreno» se muestra como «Después de entrenar»', async () => {
    const hoy = obtenerFechaLocal();
    // Spec 290 (CA-7): el momento se ve en la fila de un peso anotado (la de un chequeo ya no lo lleva).
    const registro = { id: 'p1', fecha: hoy, hora12h: '18:30', momentoDia: 'Post-entreno', pesoKg: 79, soloPeso: true, urisFotos: [], cantidadFotos: 0 };
    await render(
      <CambioFisicoView
        cambiosExternos={[registro]}
        entrenamientosHoy={[]}
        comidasHoy={[]}
        perfilExterno={PERFIL}
        perfilUsuario={PERFIL}
      />
    );
    await esperar();
    expect(screen.getAllByText(/Después de entrenar/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Post-entreno/)).toBeNull();
  });

  test('el chip de «Anotar peso» dice «Después de entrenar»', async () => {
    await render(<ModalAnotarPeso visible pesoInicial={80} onCerrar={jest.fn()} onGuardar={jest.fn()} />);
    expect(screen.getByRole('radio', { name: 'Después de entrenar' })).toBeTruthy();
  });
});

describe('CA-4: catálogo y nombres viejos', () => {
  test('buscar «pec deck» y «goblet» encuentra los ejercicios con su nombre en español', async () => {
    await render(<CatalogoEjerciciosModal visible onCerrar={jest.fn()} onSeleccionarEjercicio={jest.fn()} />);
    const buscar = screen.getByLabelText('Buscar ejercicio o implemento');
    await fireEvent.changeText(buscar, 'pec deck');
    expect(screen.getByText('Aperturas en máquina')).toBeTruthy();
    expect(screen.getByText('Aperturas inversas en máquina')).toBeTruthy();
    await fireEvent.changeText(buscar, 'GOBLET');
    expect(screen.getByText('Sentadilla con mancuerna al pecho')).toBeTruthy();
    await fireEvent.changeText(buscar, 'pajaros');
    expect(screen.getByText('Aperturas inversas en máquina')).toBeTruthy();
  });

  test('los recientes juntan el nombre viejo y el nuevo en un solo ejercicio del catálogo', async () => {
    const entrenamientos = [reg('r1', VIEJO, '2026-10-01', 10), reg('r2', 'Flexiones de pecho', '2026-10-02', 12)];
    await render(
      <CatalogoEjerciciosModal visible onCerrar={jest.fn()} onSeleccionarEjercicio={jest.fn()} entrenamientos={entrenamientos} />
    );
    await esperar();
    expect(screen.queryByText(VIEJO)).toBeNull();
    expect(screen.getAllByText('Flexiones de pecho').length).toBeGreaterThan(0);
  });

  test('la tarjeta de un registro viejo muestra el nombre nuevo', async () => {
    const hoy = obtenerFechaLocal();
    await render(<EntrenamientosView entrenamientos={[reg('r1', VIEJO, hoy, 10)]} onEntrenamientosActualizados={jest.fn()} />);
    await esperar();
    expect(screen.getByText('Flexiones de pecho')).toBeTruthy();
    expect(screen.queryByText(VIEJO)).toBeNull();
    expect(screen.getByRole('button', { name: 'Ver progreso de Flexiones de pecho' })).toBeTruthy();
  });

  test('el progreso junta los dos nombres y enseña la nota guardada con la clave vieja', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_NOTAS_EJERCICIO,
      JSON.stringify({ 'flexiones de pecho (push-ups)': { texto: 'Manos bajo los hombros', actualizada: '2026-01-01' } })
    );
    const entrenamientos = [reg('r1', VIEJO, '2026-10-01', 10), reg('r2', 'Flexiones de pecho', '2026-10-08', 12)];
    await render(
      <ModalProgresoEjercicio visible nombreEjercicio="Flexiones de pecho" entrenamientos={entrenamientos} onCerrar={jest.fn()} />
    );
    await esperar();
    expect(screen.getByText('Manos bajo los hombros')).toBeTruthy();
    expect(screen.queryByText('Aún no hay sesiones de este ejercicio.')).toBeNull();
    // Spec 268 (CA-3, CA-4) y Spec 278 (CA-4): sin peso, sin «1RM —» y con «Mi peso × 12».
    expect(screen.queryByText('1RM —')).toBeNull();
    expect(screen.getByText('Mi peso × 12')).toBeTruthy();
  });
});

describe('CA-6: placeholders de ejemplo', () => {
  test('comida manual, anotar peso y meta de peso', async () => {
    const vista = await render(<ModalComidaManual visible tipoInicial="Comida" onCerrar={jest.fn()} onGuardar={jest.fn()} />);
    expect(screen.getByLabelText('Calorías en kilocalorías').props.placeholder).toBe('Ej. 450');
    expect(screen.getByLabelText('Proteínas en gramos').props.placeholder).toBe('Ej. 25');
    expect(screen.getByLabelText('Carbohidratos en gramos').props.placeholder).toBe('Ej. 50');
    expect(screen.getByLabelText('Grasas en gramos').props.placeholder).toBe('Ej. 15');
    expect(screen.getByText('Carbohidr. (g)')).toBeTruthy();
    await vista.unmount();

    const peso = await render(<ModalAnotarPeso visible pesoInicial={80} onCerrar={jest.fn()} onGuardar={jest.fn()} />);
    expect(screen.getByLabelText('Peso en kilogramos').props.placeholder).toBe('Ej. 72,5');
    await peso.unmount();

    await render(<ModalPesoObjetivo visible metaActual={null} onCerrar={jest.fn()} onGuardado={jest.fn()} />);
    expect(screen.getByLabelText('Meta de peso en kilogramos').props.placeholder).toBe('Ej. 70');
  });
});
