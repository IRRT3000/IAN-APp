/**
 * Spec 114: pequeños pedidos de los testers (CA-1 a CA-7).
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import MenuBienvenida from '../src/components/MenuBienvenida';
import HojaRegistro, { OPCIONES_REGISTRO } from '../src/components/inicio/HojaRegistro';
import TarjetaAgua from '../src/components/nutricion/TarjetaAgua';
import HojaMetaEstudio from '../src/components/estudio/HojaMetaEstudio';
import GestionMateriasModal from '../src/components/GestionMateriasModal';
import SesionEstudioModal from '../src/components/SesionEstudioModal';
import HojaGlosario from '../src/components/base/HojaGlosario';
import MapaCalorAnual from '../src/components/heatmap/MapaCalorAnual';
import ModalProgresoEjercicio from '../src/components/entrenamientos/ModalProgresoEjercicio';
import SeccionRespaldo, { PASOS_PASAR_RESPALDO } from '../src/components/SeccionRespaldo';
import FranjaCronometro from '../src/components/inicio/FranjaCronometro';
import EstudioConCrono from '../test-utils/EstudioConCrono';
import BarraCronometroEstudio from '../src/components/estudio/BarraCronometroEstudio';
import { CLAVE_CRONOMETRO_ESTUDIO } from '../src/services/cronometroEstudioStorage';
import { GLOSARIO } from '../src/constants/glosario';
import { useCronometroEstudio, __reiniciarCronometroEstudioParaTests } from '../src/utils/useCronometroEstudio';
import { TEXTO_TOPE_CRONOMETRO } from '../src/utils/cronometroEstudio';
import { cantidadAguaValida } from '../src/utils/cantidadAgua';
import {
  META_ESTUDIO_POR_DEFECTO,
  esMetaEstudioValida,
  metaEstudioValida,
  resolverMetaEstudio,
} from '../src/utils/metaEstudio';
import { materiasActivas, validarMateria } from '../src/utils/validacionEstudio';
import {
  STORAGE_KEY_AGUA,
  STORAGE_KEY_META_ESTUDIO,
  cargarAgua,
  cargarMetaEstudio,
  guardarMetaEstudio,
  obtenerFechaLocal,
} from '../src/services/storage';
import { STORAGE_KEY_MATERIAS, archivarMateria, cargarMaterias } from '../src/services/estudioStorage';
import { construirRespaldo, esClavePermitida, restaurarRespaldo, validarRespaldo } from '../src/services/respaldo';
import { anunciar } from '../src/utils/accesibilidad';
import { vibrarAviso } from '../src/services/haptics';
import { __reiniciarCandadoAguaParaTests } from '../src/utils/useSumarVaso';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));
jest.mock('../src/services/haptics', () => {
  const real = jest.requireActual('../src/services/haptics');
  const simulado = {};
  Object.keys(real).forEach((k) => {
    simulado[k] = typeof real[k] === 'function' ? jest.fn(() => Promise.resolve()) : real[k];
  });
  return simulado;
});

const HOY = obtenerFechaLocal();
const PERFIL = {
  nombre: 'Ian',
  alturaCm: 180,
  pesoKgActual: 80,
  pesoKgBase: 80,
  sexo: 'Hombre',
  objetivo: 'Mantenimiento',
  fechaNacimiento: '1996-01-01',
  diasEntrenoSemana: 4,
  nivelActividad: 'ligera',
  onboardingCompletado: true,
};
const boton = (nombre) => screen.getByRole('button', { name: nombre });

const montarInicio = async (props = {}) => {
  const h = { onIrAEstudio: jest.fn(), onRegistrar: jest.fn(), onIrAFitnessTracker: jest.fn(), onIrANutricion: jest.fn() };
  await render(
    <MenuBienvenida fechaHoy={HOY} entrenamientos={[]} resumenAnual={{}} perfilUsuario={PERFIL} {...h} {...props} />
  );
  await act(async () => {});
  return h;
};

beforeEach(async () => {
  jest.clearAllMocks();
  __reiniciarCandadoAguaParaTests();
  __reiniciarCronometroEstudioParaTests();
  await AsyncStorage.clear();
});
afterEach(() => {
  jest.useRealTimers();
});

describe('CA-1: meta de estudio propia', () => {
  test('validación pura: enteros de 5 a 720; texto, 0, 721 y decimales no', () => {
    expect(metaEstudioValida('30')).toEqual({ ok: true, valor: 30 });
    expect(metaEstudioValida(' 720 ')).toEqual({ ok: true, valor: 720 });
    expect(metaEstudioValida('5').ok).toBe(true);
    for (const malo of ['0', '4', '721', 'abc', '', '30,5', '-10', '1e2']) {
      expect(metaEstudioValida(malo).ok).toBe(false);
    }
    expect(esMetaEstudioValida(30)).toBe(true);
    expect(esMetaEstudioValida('30')).toBe(false);
    expect(esMetaEstudioValida(9999)).toBe(false);
    expect(resolverMetaEstudio(undefined)).toBe(META_ESTUDIO_POR_DEFECTO);
    expect(META_ESTUDIO_POR_DEFECTO).toBe(60);
  });

  test('storage: sin clave 60; guardar 30 y leer 30; dañada o fuera de rango, 60; guardar inválido lanza', async () => {
    expect(await cargarMetaEstudio()).toBe(60);
    await guardarMetaEstudio(30);
    expect(await cargarMetaEstudio()).toBe(30);
    await AsyncStorage.setItem(STORAGE_KEY_META_ESTUDIO, '{roto');
    expect(await cargarMetaEstudio()).toBe(60);
    await AsyncStorage.setItem(STORAGE_KEY_META_ESTUDIO, '9999');
    expect(await cargarMetaEstudio()).toBe(60);
    await expect(guardarMetaEstudio(0)).rejects.toThrow();
    await expect(guardarMetaEstudio(721)).rejects.toThrow();
  });

  test('Inicio: con meta 30 y 30 min el anillo está completo y dice «30 de 30»; sin meta, de 60', async () => {
    await montarInicio({ minutosEstudioHoy: 30, metaEstudioMin: 30 });
    expect(boton('Estudio: 30 de 30 minutos. Abrir Estudio')).toBeTruthy();
    const celda = within(screen.getByTestId('anillo-celda-estudio'));
    expect(celda.getByTestId('anillo-progreso', { includeHiddenElements: true }).props['aria-valuenow']).toBe(100);
    await screen.unmount();
    await montarInicio({ minutosEstudioHoy: 30 });
    expect(boton('Estudio: 30 de 60 minutos. Abrir Estudio')).toBeTruthy();
  });

  test('la hoja de la meta: 0, 721 y texto muestran error y no guardan; 30 guarda', async () => {
    const onGuardar = jest.fn(() => Promise.resolve());
    const onCerrar = jest.fn();
    await render(<HojaMetaEstudio visible metaActual={60} onGuardar={onGuardar} onCerrar={onCerrar} />);
    expect(screen.getByRole('header', { name: 'Meta diaria de estudio' })).toBeTruthy();
    expect(screen.getAllByRole('radio').map((r) => r.props.accessibilityLabel)).toEqual(
      ['15 minutos', '30 minutos', '45 minutos', '60 minutos', '90 minutos']
    );
    const campo = screen.getByLabelText('Meta diaria de estudio en minutos, de 5 a 720');
    for (const malo of ['0', '721', 'abc']) {
      await fireEvent.changeText(campo, malo);
      await fireEvent.press(boton('Guardar meta'));
      expect(screen.getByText('Escribe minutos enteros entre 5 y 720.')).toBeTruthy();
      expect(campo.props['aria-invalid']).toBe(true);
    }
    expect(onGuardar).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('radio', { name: '30 minutos' }));
    expect(screen.getByRole('radio', { name: '30 minutos', checked: true })).toBeTruthy();
    await act(async () => {
      await fireEvent.press(boton('Guardar meta'));
    });
    expect(onGuardar).toHaveBeenCalledWith(30);
    expect(onCerrar).toHaveBeenCalled();
  });

  test('Estudio muestra la meta y «Cambiar» abre la hoja; guardar llama al callback de App', async () => {
    const onCambiarMetaEstudio = jest.fn(() => Promise.resolve());
    await render(
      <EstudioConCrono
        sesionesExternas={[]}
        materiasExternas={[]}
        datosCargados
        metaEstudioMin={45}
        onCambiarMetaEstudio={onCambiarMetaEstudio}
      />
    );
    await act(async () => {});
    // Spec 291 (CA-1): «Meta diaria: 45 min» pasa a la cifra del día con «de 45 min».
    expect(screen.getByText('de 45 min')).toBeTruthy();
    await fireEvent.press(boton('Cambiar meta diaria de estudio'));
    await fireEvent.changeText(screen.getByLabelText('Meta diaria de estudio en minutos, de 5 a 720'), '90');
    await act(async () => {
      await fireEvent.press(boton('Guardar meta'));
    });
    expect(onCambiarMetaEstudio).toHaveBeenCalledWith(90);
  });

  test('respaldo: la meta viaja; restaurar sin la clave deja 60 y con 9999 se omite (el resto sigue)', async () => {
    expect(esClavePermitida(STORAGE_KEY_META_ESTUDIO)).toBe(true);
    await guardarMetaEstudio(30);
    const { datos } = await construirRespaldo();
    expect(datos[STORAGE_KEY_META_ESTUDIO]).toBe('30');

    const base = { app: 'mi-fitness-app', version: 1, creado: '2026-11-29', fotos: [] };
    const sinClave = validarRespaldo({ ...base, datos: { '@fitness_tracker_entrenamientos_v1': '[]' } });
    expect(sinClave.ok).toBe(true);
    await restaurarRespaldo(sinClave);
    expect(await cargarMetaEstudio()).toBe(60);

    await guardarMetaEstudio(30);
    const conMala = validarRespaldo({
      ...base,
      datos: { [STORAGE_KEY_META_ESTUDIO]: '9999', [STORAGE_KEY_AGUA]: JSON.stringify({ [HOY]: 500 }) },
    });
    expect(conMala.ok).toBe(true);
    expect(conMala.datos[STORAGE_KEY_META_ESTUDIO]).toBeUndefined();
    await restaurarRespaldo(conMala);
    expect(await cargarMetaEstudio()).toBe(60);
    expect((await cargarAgua())[HOY]).toBe(500);

    const conBuena = validarRespaldo({ ...base, datos: { [STORAGE_KEY_META_ESTUDIO]: '90' } });
    await restaurarRespaldo(conBuena);
    expect(await cargarMetaEstudio()).toBe(90);
  });
});

describe('CA-2: archivar materias', () => {
  const MATERIAS = [
    { id: 'm1', nombre: 'Cálculo', categoria: 'Escuela', creadaEn: 1 },
    { id: 'm2', nombre: 'Física', categoria: 'Escuela', creadaEn: 2 },
  ];
  const SESIONES = [
    { id: 's1', materiaId: 'm2', fecha: HOY, minutos: 30, tema: 'Ondas', comprension: null, apuntes: '', creadaEn: 1 },
  ];

  test('archivarMateria solo pone o quita `archivada`, sin cambiar el id', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_MATERIAS, JSON.stringify(MATERIAS));
    const archivadas = await archivarMateria('m2', true);
    expect(archivadas[1]).toEqual({ ...MATERIAS[1], archivada: true });
    expect(archivadas[0]).toEqual(MATERIAS[0]);
    const recuperadas = await archivarMateria('m2', false);
    expect(recuperadas[1]).toEqual(MATERIAS[1]);
    expect(Object.prototype.hasOwnProperty.call(recuperadas[1], 'archivada')).toBe(false);
    await expect(archivarMateria('nada', true)).rejects.toThrow('Materia no encontrada.');
  });

  test('crear una con el nombre de una archivada pide recuperarla', () => {
    const lista = [{ ...MATERIAS[0], archivada: true }];
    expect(validarMateria({ nombre: 'cálculo', categoria: 'Escuela' }, lista).errores.nombre).toBe(
      'Ya existe en Archivadas: recupérala.'
    );
    expect(validarMateria({ nombre: 'cálculo', categoria: 'Escuela' }, MATERIAS).errores.nombre).toBe(
      'Ya existe una materia con este nombre.'
    );
    expect(materiasActivas(lista)).toEqual([]);
    expect(materiasActivas(lista, 'm1')).toEqual(lista);
  });

  test('Gestionar materias: «Archivar» la pasa a «Archivadas (1)» y «Recuperar» la devuelve', async () => {
    function Host() {
      const [materias, setMaterias] = useState(MATERIAS);
      return (
        <GestionMateriasModal
          visible
          materias={materias}
          conteoPorMateria={{ m2: 1 }}
          onCerrar={jest.fn()}
          onArchivarMateria={async (id, archivada) => {
            const nuevas = await archivarMateria(id, archivada);
            setMaterias(nuevas);
            return nuevas;
          }}
        />
      );
    }
    await AsyncStorage.setItem(STORAGE_KEY_MATERIAS, JSON.stringify(MATERIAS));
    await render(<Host />);
    await act(async () => {
      await fireEvent.press(boton('Archivar materia Física'));
    });
    expect(screen.queryByRole('button', { name: 'Archivar materia Física' })).toBeNull();
    const plegable = boton('Archivadas, 1');
    expect(plegable).toBeCollapsed();
    await fireEvent.press(plegable);
    expect(boton('Archivadas, 1')).toBeExpanded();
    await act(async () => {
      await fireEvent.press(boton('Recuperar materia Física'));
    });
    expect(boton('Archivar materia Física')).toBeTruthy();
    expect((await cargarMaterias())[1].archivada).toBeUndefined();
  });

  test('el selector de «Nueva sesión» no la muestra; al editar una sesión suya, sí', async () => {
    const lista = [MATERIAS[0], { ...MATERIAS[1], archivada: true }];
    const comun = { visible: true, fechaSeleccionada: HOY, fechaHoy: HOY, materias: lista, onCerrar: jest.fn(), onGuardar: jest.fn() };
    const vista = await render(<SesionEstudioModal {...comun} esEdicion={false} />);
    expect(screen.getByRole('radio', { name: 'Materia Cálculo' })).toBeTruthy();
    expect(screen.queryByRole('radio', { name: 'Materia Física' })).toBeNull();
    await vista.unmount();
    await render(<SesionEstudioModal {...comun} esEdicion sesionInicial={SESIONES[0]} />);
    expect(screen.getByRole('radio', { name: 'Materia Física', checked: true })).toBeTruthy();
  });

  test('con todas archivadas, «Nueva sesión» no elige ninguna (mismo flujo que sin materias)', async () => {
    const lista = MATERIAS.map((m) => ({ ...m, archivada: true }));
    await render(
      <SesionEstudioModal visible fechaSeleccionada={HOY} fechaHoy={HOY} materias={lista} onCerrar={jest.fn()} onGuardar={jest.fn()} />
    );
    expect(screen.queryAllByRole('radio', { name: /^Materia / })).toHaveLength(0);
    expect(boton('Nueva materia')).toBeTruthy();
  });

  test('Estudio: la archivada no sale en los filtros; sus sesiones siguen; archivar la del filtro vuelve a «Todas»', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_MATERIAS, JSON.stringify(MATERIAS));
    function Host() {
      const [materias, setMaterias] = useState(MATERIAS);
      return (
        <EstudioConCrono
          sesionesExternas={SESIONES}
          materiasExternas={materias}
          datosCargados
          onSesionesActualizadas={jest.fn()}
          onMateriasActualizadas={setMaterias}
        />
      );
    }
    await render(<Host />);
    await act(async () => {});
    await fireEvent.press(screen.getByRole('tab', { name: 'Filtrar por Física' }));
    expect(screen.getByRole('tab', { name: 'Filtrar por Física', selected: true })).toBeTruthy();
    await fireEvent.press(boton('Abrir gestión de materias'));
    await act(async () => {
      await fireEvent.press(boton('Archivar materia Física'));
    });
    expect(screen.queryByRole('tab', { name: 'Filtrar por Física' })).toBeNull();
    expect(screen.getByRole('tab', { name: 'Filtrar por Todas', selected: true })).toBeTruthy();
    // La sesión de la materia archivada sigue en el día.
    // Spec 291 (CA-3): la fila titula «Materia · Tema».
    expect(screen.getAllByText(/Ondas/).length).toBeGreaterThan(0);
  });

  test('respaldo: la materia archivada va y vuelve con `archivada`', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_MATERIAS, JSON.stringify([MATERIAS[0], { ...MATERIAS[1], archivada: true }]));
    const respaldo = await construirRespaldo();
    await AsyncStorage.clear();
    const validado = validarRespaldo(JSON.parse(JSON.stringify(respaldo)));
    expect(validado.ok).toBe(true);
    await restaurarRespaldo(validado);
    expect((await cargarMaterias())[1]).toEqual({ ...MATERIAS[1], archivada: true });
  });
});

describe('CA-3: agua más rápida', () => {
  test('cantidadAguaValida: 50–2000 con coma, redondea', () => {
    expect(cantidadAguaValida('330')).toEqual({ ok: true, ml: 330 });
    expect(cantidadAguaValida('330,5')).toEqual({ ok: true, ml: 331 });
    expect(cantidadAguaValida('50').ok).toBe(true);
    expect(cantidadAguaValida('2000').ok).toBe(true);
    for (const malo of ['0', '49', '2001', 'abc', '', '-100', '1e3']) {
      expect(cantidadAguaValida(malo).ok).toBe(false);
    }
  });

  const montarHoja = async (aguaInicial = 0) => {
    if (aguaInicial) await AsyncStorage.setItem(STORAGE_KEY_AGUA, JSON.stringify({ [HOY]: aguaInicial }));
    function Host() {
      const [ml, setMl] = useState(aguaInicial);
      return <HojaRegistro visible fechaHoy={HOY} aguaMl={ml} metaAgua={2000} onAguaSumada={setMl} onCerrar={jest.fn()} onElegir={jest.fn()} />;
    }
    await render(<Host />);
  };
  const leerHoy = async () => (await cargarAgua())[HOY] ?? 0;

  test('hoja: «+500 ml» suma 500 y «Otra cantidad» 330 y 330,5 → 331', async () => {
    await montarHoja();
    await act(async () => {
      await fireEvent.press(boton('500 ml: sumar medio litro de agua'));
    });
    expect(await leerHoy()).toBe(500);
    expect(screen.getByText('Sumaste 500 ml')).toBeTruthy();
    const otra = boton('Otra cantidad de agua');
    expect(otra).toBeCollapsed();
    await fireEvent.press(otra);
    const campo = screen.getByLabelText('Otra cantidad de agua, en mililitros, de 50 a 2000');
    await fireEvent.changeText(campo, '330');
    await act(async () => {
      await fireEvent.press(boton('Sumar esta cantidad de agua'));
    });
    expect(await leerHoy()).toBe(830);
    await fireEvent.changeText(screen.getByLabelText('Otra cantidad de agua, en mililitros, de 50 a 2000'), '330,5');
    await act(async () => {
      await fireEvent.press(boton('Sumar esta cantidad de agua'));
    });
    expect(await leerHoy()).toBe(1161);
  });

  test('hoja: «0», «2001» y «abc» dan error y no suman', async () => {
    await montarHoja();
    await fireEvent.press(boton('Otra cantidad de agua'));
    for (const malo of ['0', '2001', 'abc']) {
      await fireEvent.changeText(screen.getByLabelText('Otra cantidad de agua, en mililitros, de 50 a 2000'), malo);
      await act(async () => {
        await fireEvent.press(boton('Sumar esta cantidad de agua'));
      });
      expect(screen.getByText('Escribe de 50 a 2000 ml.')).toBeTruthy();
    }
    expect(await leerHoy()).toBe(0);
  });

  test('cerca del tope suma solo hasta 10 L y lo dice; con 10 L los botones se desactivan', async () => {
    await montarHoja(9800);
    await act(async () => {
      await fireEvent.press(boton('500 ml: sumar medio litro de agua'));
    });
    expect(await leerHoy()).toBe(10000);
    expect(screen.getByText('Sumaste 200 ml (tope de 10 L)')).toBeTruthy();
    expect(anunciar).toHaveBeenCalledWith('Sumaste 200 mililitros de agua, tope de 10 litros');
    expect(boton('500 ml: sumar medio litro de agua')).toBeDisabled();
    expect(boton('250 ml: sumar un vaso de agua')).toBeDisabled();
    expect(boton('Otra cantidad de agua')).toBeDisabled();
  });

  test('tarjeta de Nutrición: «+ 500 ml» y «Otra cantidad»', async () => {
    await render(<TarjetaAgua fecha={HOY} metaGuardada={2000} />);
    await waitFor(() => expect(screen.getByText('0 ml de 2 L')).toBeTruthy());
    await act(async () => {
      await fireEvent.press(boton('+ 500 ml: añadir medio litro de agua'));
    });
    await waitFor(() => expect(screen.getByText('500 ml de 2 L')).toBeTruthy());
    await fireEvent.press(boton('Otra cantidad de agua'));
    await fireEvent.changeText(screen.getByLabelText('Otra cantidad de agua, en mililitros, de 50 a 2000'), '330');
    await act(async () => {
      await fireEvent.press(boton('Sumar esta cantidad de agua'));
    });
    await waitFor(() => expect(screen.getByText('830 ml de 2 L')).toBeTruthy());
    expect(await leerHoy()).toBe(830);
  });
});

describe('CA-4: «Ánimo y sueño» en Registrar', () => {
  test('la hoja tiene la opción y al tocarla se abre el registro (sin llamar a onRegistrar)', async () => {
    expect(OPCIONES_REGISTRO.map((o) => o.tipo)).toContain('checkin');
    await AsyncStorage.setItem(
      '@fitness_tracker_checkin_v1',
      JSON.stringify({ [HOY]: { animo: 4, suenoHoras: 7 } })
    );
    const h = await montarInicio();
    // Con los dos datos el registro no está abierto (Spec 158: ni siquiera es la tarjeta del día, ya no está pendiente).
    await waitFor(() => expect(boton('Ánimo: 4 de 5, Bien. Registrar ánimo y sueño')).toBeTruthy());
    expect(screen.queryByRole('radio', { name: 'Ánimo: 4 de 5, Bien' })).toBeNull();
    await fireEvent.press(boton('Registrar algo'));
    await fireEvent.press(boton(/^Ánimo y sueño: cómo te sientes/));
    expect(screen.queryByRole('header', { name: 'Registrar' })).toBeNull();
    await waitFor(() => expect(screen.getByRole('radio', { name: 'Ánimo: 4 de 5, Bien' })).toBeTruthy(), { timeout: 2000 });
    expect(h.onRegistrar).not.toHaveBeenCalled();
  });

  test('sin el registro cargado la opción se ve desactivada', async () => {
    await render(<HojaRegistro visible fechaHoy={HOY} checkinDisponible={false} onCerrar={jest.fn()} onElegir={jest.fn()} />);
    expect(boton(/^Ánimo y sueño: cómo te sientes/)).toBeDisabled();
  });
});

describe('CA-5: cronómetro visible en Inicio', () => {
  const INICIO = new Date(2026, 10, 29, 10, 0, 0);
  let oyentes = [];
  const estadoOriginal = AppState.currentState;

  beforeEach(() => {
    jest.useFakeTimers({ now: INICIO, doNotFake: ['nextTick', 'queueMicrotask'] });
    AppState.currentState = 'active';
    oyentes = [];
    jest.spyOn(AppState, 'addEventListener').mockImplementation((tipo, fn) => {
      oyentes.push(fn);
      return { remove: jest.fn() };
    });
  });
  afterEach(() => {
    AppState.currentState = estadoOriginal;
    AppState.addEventListener.mockRestore?.();
  });
  const avanzar = async (ms) => {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(ms);
    });
  };

  // Hace de App: una instancia del hook compartida por la franja (Inicio) y la barra (Estudio).
  let cronoActual = null;
  function Host({ vista }) {
    const crono = useCronometroEstudio();
    cronoActual = crono;
    if (!(crono.cargado && crono.estado)) return null;
    const franja = (
      <FranjaCronometro
        estado={crono.estado}
        marcaMs={crono.marcaMs}
        enTope={crono.enTope}
        onPausar={crono.pausar}
        onReanudar={crono.reanudar}
        onAbrirEstudio={jest.fn()}
      />
    );
    if (vista !== 'ambas') return franja;
    // La misma instancia alimenta la franja (Inicio) y la barra (Estudio), como en App.
    return (
      <>
        {franja}
        <BarraCronometroEstudio
          estado={crono.estado}
          marcaMs={crono.marcaMs}
          reanudarDeshabilitado={crono.enTope}
          onPausar={crono.pausar}
          onReanudar={crono.reanudar}
          onTerminar={jest.fn()}
          onDescartar={jest.fn()}
        />
      </>
    );
  }

  test('sin cronómetro no hay franja; en marcha, tiempo y «Pausar»; en pausa, «Seguir»', async () => {
    await render(<Host vista="inicio" />);
    await avanzar(0);
    expect(screen.queryByTestId('franja-cronometro')).toBeNull();
    await act(async () => {
      await cronoActual.iniciar();
    });
    expect(screen.getByTestId('franja-cronometro')).toBeTruthy();
    await avanzar(65000);
    expect(screen.getByText('01:05')).toBeTruthy();
    await fireEvent.press(boton('Pausar el cronómetro de estudio'));
    await avanzar(0);
    expect(boton('Seguir el cronómetro de estudio')).toBeTruthy();
    await avanzar(60000);
    expect(screen.getByText('01:05')).toBeTruthy();
  });

  test('una sola instancia: pausar en la franja se ve en la barra de Estudio', async () => {
    await render(<Host vista="ambas" />);
    await avanzar(0);
    await act(async () => {
      await cronoActual.iniciar();
    });
    expect(screen.getByTestId('cronometro-pausar')).toBeTruthy();
    await fireEvent.press(boton('Pausar el cronómetro de estudio'));
    await avanzar(0);
    expect(screen.getByTestId('cronometro-reanudar')).toBeTruthy();
    expect(screen.queryByTestId('cronometro-pausar')).toBeNull();
  });

  test('«Borrar todo» con el cronómetro en marcha: recargar quita la franja y no vuelve a guardarse', async () => {
    await render(<Host vista="inicio" />);
    await avanzar(0);
    await act(async () => {
      await cronoActual.iniciar();
    });
    expect(screen.getByTestId('franja-cronometro')).toBeTruthy();
    await act(async () => {
      await AsyncStorage.removeItem(CLAVE_CRONOMETRO_ESTUDIO);
      await cronoActual.recargar();
    });
    await avanzar(65000);
    expect(screen.queryByTestId('franja-cronometro')).toBeNull();
    expect(await AsyncStorage.getItem(CLAVE_CRONOMETRO_ESTUDIO)).toBeNull();
  });

  test('Inicio con la franja y el hook en App: «Abrir Estudio» llama a onIrAEstudio y el tope avisa fuera de Estudio', async () => {
    function HostInicio({ onIrAEstudio }) {
      const crono = useCronometroEstudio();
      cronoActual = crono;
      return (
        <MenuBienvenida fechaHoy={HOY} entrenamientos={[]} resumenAnual={{}} perfilUsuario={PERFIL} crono={crono} onIrAEstudio={onIrAEstudio} />
      );
    }
    const onIrAEstudio = jest.fn();
    await render(<HostInicio onIrAEstudio={onIrAEstudio} />);
    await avanzar(0);
    await act(async () => {
      await cronoActual.iniciar();
    });
    const inicio = JSON.stringify(screen.toJSON());
    expect(screen.getByTestId('franja-cronometro')).toBeTruthy();
    expect(inicio.indexOf('franja-cronometro')).toBeLessThan(inicio.indexOf('anillos-fila'));
    await fireEvent.press(boton('Abrir Estudio'));
    expect(onIrAEstudio).toHaveBeenCalled();
    jest.clearAllMocks();
    jest.setSystemTime(Date.now() + 721 * 60000);
    await avanzar(1000);
    expect(anunciar).toHaveBeenCalledWith(TEXTO_TOPE_CRONOMETRO);
    expect(vibrarAviso).toHaveBeenCalledTimes(1);
    expect(boton('Seguir el cronómetro de estudio')).toBeDisabled();
    expect(screen.getByText('Llegaste al máximo de 12 horas')).toBeTruthy();
  });
});

describe('CA-6: «¿Qué significa?»', () => {
  test('la hoja tiene título y un encabezado por término; Atrás la cierra', async () => {
    const onCerrar = jest.fn();
    await render(<HojaGlosario visible onCerrar={onCerrar} />);
    const encabezados = screen.getAllByRole('header');
    expect(encabezados[0].props.children).toBe('¿Qué significa?');
    expect(encabezados).toHaveLength(GLOSARIO.length + 1);
    expect(screen.getByRole('header', { name: '1RM estimado' })).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Colores del mapa' })).toBeTruthy();
    expect(screen.getByText(/Niveles del 0 al 4: 0, nada; 1, poco/)).toBeTruthy();
    const buscarModal = (nodo) => {
      if (!nodo) return null;
      if (Array.isArray(nodo)) return nodo.map(buscarModal).find(Boolean) ?? null;
      if (nodo.type === 'Modal') return nodo;
      return buscarModal(nodo.children);
    };
    await act(async () => {
      buscarModal(screen.toJSON()).props.onRequestClose();
    });
    expect(onCerrar).toHaveBeenCalledTimes(1);
  });

  test('se abre desde la leyenda de Inicio (fuera del role=img) y desde «Tu año»', async () => {
    await montarInicio();
    const botonInicio = boton('¿Qué significa?');
    const leyenda = screen.getByTestId('leyenda-niveles');
    expect(within(leyenda).queryByRole('button', { name: '¿Qué significa?' })).toBeNull();
    await fireEvent.press(botonInicio);
    expect(screen.getByRole('header', { name: '¿Qué significa?' })).toBeTruthy();
    await fireEvent.press(boton('Entendido'));
    expect(screen.queryByRole('header', { name: '¿Qué significa?' })).toBeNull();
    await screen.unmount();

    await render(<MapaCalorAnual resumenAnual={{}} year={2026} fechaHoy={HOY} />);
    await fireEvent.press(boton('¿Qué significa?'));
    expect(screen.getByRole('header', { name: '¿Qué significa?' })).toBeTruthy();
  });

  test('se abre desde Progreso del ejercicio y la hoja queda encima', async () => {
    await render(<ModalProgresoEjercicio visible nombreEjercicio="Press banca" entrenamientos={[]} onCerrar={jest.fn()} />);
    await act(async () => {});
    await fireEvent.press(boton('¿Qué significa?'));
    expect(screen.getByRole('header', { name: '¿Qué significa?' })).toBeTruthy();
    // Spec 309 (CA-2): la hoja y el modal se cierran con «Cerrar»; la de la hoja (encima) es la última.
    await fireEvent.press(screen.getAllByRole('button', { name: 'Cerrar' }).at(-1));
    expect(screen.queryByRole('header', { name: '¿Qué significa?' })).toBeNull();
    expect(boton('Cerrar')).toBeTruthy();
  });
});

describe('CA-7: pasar el respaldo a otro teléfono', () => {
  test('el desplegable muestra los 4 pasos con aria-expanded', async () => {
    await render(<SeccionRespaldo />);
    const desplegable = boton('Cómo pasar tus datos a otro teléfono');
    expect(desplegable).toBeCollapsed();
    expect(screen.queryByTestId('pasos-pasar-respaldo')).toBeNull();
    await fireEvent.press(desplegable);
    expect(boton('Cómo pasar tus datos a otro teléfono')).toBeExpanded();
    expect(PASOS_PASAR_RESPALDO).toHaveLength(4);
    PASOS_PASAR_RESPALDO.forEach((paso, i) => expect(screen.getByLabelText(`Paso ${i + 1}: ${paso}`)).toBeTruthy());
    expect(PASOS_PASAR_RESPALDO.join(' ')).toMatch(/correo, Drive o WhatsApp/);
    expect(PASOS_PASAR_RESPALDO.join(' ')).toMatch(/«Restaurar»/);
  });
});
