/**
 * Spec 106: números fiables y en el mismo formato (CA-1 a CA-8 en la UI y en las utilidades).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import ModalAnotarPeso, { MENSAJE_PESO_FORMATO, parsearPeso } from '../src/components/cambioFisico/ModalAnotarPeso';
import LiveModeModal from '../src/components/LiveModeModal';
import SesionEstudioModal from '../src/components/SesionEstudioModal';
import ResumenEstudioCard from '../src/components/ResumenEstudioCard';
import PanelConfiguracionLateral from '../src/components/PanelConfiguracionLateral';
import EntrenamientosView from '../src/components/EntrenamientosView';
import { prepararSeriesParaGuardar } from '../src/utils/validacionSeries';
import { objetivoDeHoy } from '../src/utils/objetivoSerie';
import { formatearKg } from '../src/utils/progresoEjercicio';
import { textoPesoCorto } from '../src/utils/textosPerfil';
import { obtenerEstadoHoraInicial } from '../src/components/cambioFisico/base';
import * as storage from '../src/services/storage';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/components/SeccionRespaldo', () => () => null);
jest.mock('../src/services/apiKeyStorage', () => ({
  ...jest.requireActual('../src/services/apiKeyStorage'),
  cargarApiKeyGemini: jest.fn(() => Promise.resolve(null)),
}));
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarSesionActivaDraft: jest.fn(() => Promise.resolve(null)),
  cargarCatalogoPersonalizado: jest.fn(() => Promise.resolve([])),
  cargarNotasEjercicio: jest.fn(() => Promise.resolve({})),
}));
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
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

const EJERCICIO = { id: 'e1', nombre: 'Press banca', grupoMuscular: 'Pecho', implemento: 'Barra' };

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('CA-1: «Anotar peso» no quita el signo', () => {
  const montar = async () => {
    const onGuardar = jest.fn(() => Promise.resolve());
    await render(<ModalAnotarPeso visible pesoInicial={null} onCerrar={jest.fn()} onGuardar={onGuardar} />);
    return onGuardar;
  };
  const escribirYGuardar = async (texto) => {
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos'), texto);
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar peso' }));
  };

  it('«-80» se queda en el campo y da el error de formato sin guardar', async () => {
    const onGuardar = await montar();
    await escribirYGuardar('-80');
    expect(screen.getByLabelText('Peso en kilogramos').props.value).toBe('-80');
    expect(screen.getByText(MENSAJE_PESO_FORMATO)).toBeTruthy();
    expect(MENSAJE_PESO_FORMATO).toBe('Escribe el peso con números, por ejemplo 72,5.');
    expect(onGuardar).not.toHaveBeenCalled();
  });

  it.each(['8a', '1e2', ','])('«%s» da el error de formato', async (texto) => {
    const onGuardar = await montar();
    await escribirYGuardar(texto);
    expect(screen.getByText(MENSAJE_PESO_FORMATO)).toBeTruthy();
    expect(onGuardar).not.toHaveBeenCalled();
  });

  it('«72,5» guarda 72.5 y «301» da el error de rango', async () => {
    const onGuardar = await montar();
    await escribirYGuardar('301');
    expect(screen.getByText('El peso debe estar entre 20 y 300 kg.')).toBeTruthy();
    expect(onGuardar).not.toHaveBeenCalled();
    await escribirYGuardar('72,5');
    // Spec 168: el tercer argumento es el día elegido (sin `fecha`, ninguno).
    expect(onGuardar).toHaveBeenCalledWith(72.5, expect.any(String), undefined);
  });

  it('parsearPeso separa el formato del rango', () => {
    expect(parsearPeso('-80')).toBeNull();
    expect(parsearPeso('0')).toBeNull();
    expect(parsearPeso('1000')).toBe(1000);
    expect(parsearPeso('72,46')).toBe(72.5);
  });
});

describe('CA-2: series con 2 decimales', () => {
  const montar = async (props = {}) => {
    const onTerminar = jest.fn(() => Promise.resolve(true));
    await render(
      <LiveModeModal
        visible
        ejercicioActivo={EJERCICIO}
        onTerminarEjercicio={onTerminar}
        onDescartarEjercicio={jest.fn()}
        {...props}
      />
    );
    return onTerminar;
  };
  const terminar = () => fireEvent.press(screen.getByRole('button', { name: 'Terminar y guardar ejercicio' }));

  it('prepararSeriesParaGuardar guarda 100.25', () => {
    const r = prepararSeriesParaGuardar([{ serie: 1, peso: '100,25', repeticiones: '8' }]);
    expect(r.ok).toBe(true);
    expect(r.series[0].peso).toBe(100.25);
  });

  it('teclear «100,25» deja la coma, «100,255» queda en «100,25» y se guarda 100.25', async () => {
    const onTerminar = await montar();
    const campo = await screen.findByLabelText('Peso en kilogramos, serie 1');
    await fireEvent.changeText(campo, '100,25');
    expect(screen.getByLabelText('Peso en kilogramos, serie 1').props.value).toBe('100,25');
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '100,255');
    expect(screen.getByLabelText('Peso en kilogramos, serie 1').props.value).toBe('100,25');
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '100.5');
    expect(screen.getByLabelText('Peso en kilogramos, serie 1').props.value).toBe('100,5');
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '100,25');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '8');
    await terminar();
    expect(JSON.stringify(onTerminar.mock.calls[0])).toContain('"peso":100.25');
  });

  it('B1: «Repetir» con 100,25 precarga «100,25» y se guarda 100.25', async () => {
    const ultimaSesion = { fecha: '2026-11-25', series: [{ peso: 100.25, repeticiones: 8 }] };
    const onTerminar = await montar({ ultimaSesion });
    expect(screen.getByText('100,25 × 8 kg')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /^Repetir / }));
    expect(screen.getByLabelText('Peso en kilogramos, serie 1').props.value).toBe('100,25');
    expect(storage.guardarSesionActivaDraft).toHaveBeenCalledWith(
      expect.objectContaining({ seriesDetalle: [{ serie: 1, peso: '100,25', repeticiones: '8' }] })
    );
    await terminar();
    expect(JSON.stringify(onTerminar.mock.calls[0])).toContain('"peso":100.25');
  });

  it('el borrador guardado con coma se lee bien al guardar (numeroEstricto)', async () => {
    const draftInicial = { seriesDetalle: [{ serie: 1, peso: '101,25', repeticiones: '6' }] };
    const onTerminar = await montar({ draftInicial });
    expect((await screen.findByLabelText('Peso en kilogramos, serie 1')).props.value).toBe('101,25');
    await terminar();
    expect(JSON.stringify(onTerminar.mock.calls[0])).toContain('"peso":101.25');
  });

  it('en edición el peso guardado se muestra con coma', async () => {
    const registroEditando = {
      id: 'r1',
      ejercicio: 'Press banca',
      fecha: storage.obtenerFechaLocal(),
      creadoEn: 1,
      series: 1,
      repeticiones: 8,
      pesoMaximo: 100.25,
      seriesDetalle: [{ serie: 1, peso: 100.25, repeticiones: 8 }],
    };
    await montar({ registroEditando });
    expect((await screen.findByLabelText('Peso en kilogramos, serie 1')).props.value).toBe('100,25');
  });

  it('M7: el objetivo sobre 100,25 conserva los 2 decimales', () => {
    const objetivo = objetivoDeHoy({
      fecha: '2026-11-25',
      series: [
        { peso: 100.25, repeticiones: 12 },
        { peso: 100.25, repeticiones: 12 },
      ],
    });
    expect(objetivo.series[0].peso).toBe(102.75);
  });
});

describe('CA-3: peso de una serie con hasta 2 decimales en pantalla', () => {
  it('la chip de Entrenos muestra «100,25 kg» y el resumen del registro también', async () => {
    const hoy = storage.obtenerFechaLocal();
    const lista = [
      {
        id: 'a',
        ejercicio: 'Press banca',
        fecha: hoy,
        creadoEn: 1,
        series: 1,
        repeticiones: 8,
        pesoMaximo: 100.25,
        volumenTotal: 802,
        seriesDetalle: [{ serie: 1, peso: 100.25, repeticiones: 8 }],
      },
    ];
    await render(<EntrenamientosView entrenamientos={lista} diasConActividad={[hoy]} onEntrenamientosActualizados={jest.fn()} />);
    await act(async () => {});
    expect(screen.getByText('1 serie · máx 100,25 kg · volumen 802 kg')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Ver 1 serie' }));
    expect(screen.getByText('100,25 kg × 8')).toBeTruthy();
  });

  it('el 1RM y el peso corporal siguen con 1 decimal', () => {
    expect(formatearKg(116.54)).toBe('116,5');
    expect(textoPesoCorto(74.46)).toBe('74,5');
    expect(textoPesoCorto(0)).toBe('—');
  });
});

describe('CA-4: «Otro» de Estudio no corta lo tecleado', () => {
  it('«45,5» se queda en el campo y da el error de minutos enteros', async () => {
    const MATERIAS = [{ id: 'm1', nombre: 'Cálculo', color: '#fff' }];
    await render(
      <SesionEstudioModal visible materias={MATERIAS} fechaSeleccionada="2026-11-28" onCerrar={jest.fn()} onGuardar={jest.fn()} />
    );
    const campo = screen.getByLabelText('Minutos, otro valor');
    expect(campo.props.maxLength).toBe(5);
    await fireEvent.changeText(campo, '45,5');
    expect(screen.getByLabelText('Minutos, otro valor').props.value).toBe('45,5');
    expect(screen.getByText('Escribe minutos enteros entre 1 y 720.')).toBeTruthy();
  });
});

describe('CA-5: un solo rango de peso', () => {
  it('sanitizarPesoKg respeta 20–300 y redondea a 1 decimal', () => {
    expect(storage.sanitizarPesoKg(280)).toBe(280);
    expect(storage.sanitizarPesoKg(19)).toBe(20);
    expect(storage.sanitizarPesoKg(301)).toBe(300);
    expect(storage.sanitizarPesoKg(72.46)).toBe(72.5);
  });
});

describe('CA-6: Configuración usa el mismo peso', () => {
  const PERFIL = {
    nombre: 'Prueba',
    sexo: 'Hombre',
    fechaNacimiento: '1996-05-10',
    alturaCm: 178,
    pesoKgBase: 80,
    pesoKgActual: 62.5,
    fechaInicioEntreno: '2024-02-01',
    objetivo: 'Mantenimiento',
    onboardingCompletado: true,
  };
  const ayer = () => {
    const d = new Date();
    return storage.obtenerFechaLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
  };

  it('con registros: el último peso válido y «Último registro»', async () => {
    const cambiosFisicos = [
      { id: 'h', fecha: storage.obtenerFechaLocal(), pesoKg: null, creadoEn: 3 },
      { id: 'a', fecha: ayer(), pesoKg: 82.5, creadoEn: 2 },
    ];
    await render(<PanelConfiguracionLateral visible onCerrar={jest.fn()} perfilUsuario={PERFIL} cambiosFisicos={cambiosFisicos} />);
    await act(async () => {});
    expect(screen.getByText('82,5 kg')).toBeTruthy();
    expect(screen.getByText('Último registro')).toBeTruthy();
    expect(screen.getByLabelText('Peso: 82,5 kilos, último registro')).toBeTruthy();
  });

  it('sin registros: el del perfil y «Del perfil»; sin perfil completo, «—»', async () => {
    await render(<PanelConfiguracionLateral visible onCerrar={jest.fn()} perfilUsuario={PERFIL} />);
    await act(async () => {});
    expect(screen.getByText('62,5 kg')).toBeTruthy();
    expect(screen.getByText('Del perfil')).toBeTruthy();
    await screen.unmount();
    await render(
      <PanelConfiguracionLateral visible onCerrar={jest.fn()} perfilUsuario={{ ...PERFIL, onboardingCompletado: false }} />
    );
    await act(async () => {});
    expect(screen.getByLabelText('Peso: sin dato')).toBeTruthy();
  });
});

describe('CA-8: horas en 24 h', () => {
  it('la báscula parte de una hora de 0 a 23 sin periodo', () => {
    const estado = obtenerEstadoHoraInicial(new Date(2026, 10, 29, 21, 5));
    expect(estado.hora).toBe(21);
    expect(estado).not.toHaveProperty('periodo');
    expect(obtenerEstadoHoraInicial(new Date(2026, 10, 29, 0, 30)).hora).toBe(0);
  });

  it('el resumen de Estudio dice «Generado a las 21:05», también con un registro viejo', async () => {
    const entrada = { hora12h: '9:05 PM', modeloUsado: 'gemini', resultado: { veredicto: 7.5, resumenSimple: 'Bien.' } };
    await render(<ResumenEstudioCard esHoy hayDatos entradaResumen={entrada} onAnalizar={jest.fn()} />);
    expect(screen.getByText(/Generado a las 21:05/)).toBeTruthy();
    expect(screen.getByText('7,5')).toBeTruthy();
  });
});
