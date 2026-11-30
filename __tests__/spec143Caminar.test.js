/**
 * Spec 143: caminar fácil desde Inicio (tarjeta y fila «Caminé» de «Registrar») y avisos del navegador en la web
 * (recordatorios y fin de descanso).
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import MenuBienvenida from '../src/components/MenuBienvenida';
import HojaRegistro from '../src/components/inicio/HojaRegistro';
import SeccionRecordatorios from '../src/components/configuracion/SeccionRecordatorios';
import SeccionRecordatoriosHabito, { NOTA_WEB } from '../src/components/configuracion/SeccionRecordatoriosHabito';
import { siguienteAccion } from '../src/utils/siguienteAccion';
import { anotarCaminata, caminoHoy } from '../src/services/caminata';
import { cargarEntrenamientos, obtenerFechaLocal } from '../src/services/storage';
import { AREAS_SALUD, AVISO_AREA_ENTRENO, cargarAreas, guardarAreas, recargarAreas } from '../src/services/preferenciaAreas';
import {
  NOTA_AVISOS_WEB,
  VENTANA_AVISOS_WEB_MS,
  __reiniciarNotificacionesWebParaTests,
  avisosWebDisponibles,
  avisosWebProgramados,
  programarWeb,
} from '../src/services/notificacionesWeb';
import {
  CLAVE_RECORDATORIOS_HABITO,
  __reiniciarRecordatoriosParaTests,
  guardarConfigHabito,
  pedirPermisoNotificaciones,
  permisoConcedido,
  reprogramarRecordatorios,
} from '../src/services/recordatorios';
import {
  CUERPO_AVISO_DESCANSO,
  ID_AVISO_DESCANSO,
  TITULO_AVISO_DESCANSO,
  __reiniciarAvisoDescansoParaTests,
  cancelarAvisoDescanso,
  programarAvisoDescanso,
} from '../src/services/avisoDescanso';
import { configHabitosPorDefecto } from '../src/utils/recordatoriosHabito';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);
jest.mock('../src/utils/alertUtils', () => ({ mostrarAlerta: jest.fn() }));

const osOriginal = Platform.OS;
const setIntervalOriginal = global.setInterval;
const tieneNotificationOriginal = Object.prototype.hasOwnProperty.call(global, 'Notification');
const notificationOriginal = global.Notification;
const tieneDocumentOriginal = Object.prototype.hasOwnProperty.call(global, 'document');
const documentOriginal = global.document;

const HOY = obtenerFechaLocal();
const boton = (nombre) => screen.getByRole('button', { name: nombre });
const vaciar = () =>
  act(async () => {
    for (let i = 0; i < 30; i += 1) await Promise.resolve();
  });

/** `Notification` simulado: registra cada aviso lanzado. */
const simularNotification = (permiso = 'granted') => {
  const lanzados = [];
  function NotificationFalsa(titulo, opciones) {
    lanzados.push({ titulo, ...opciones });
  }
  NotificationFalsa.permission = permiso;
  NotificationFalsa.requestPermission = jest.fn(async () => {
    NotificationFalsa.permission = 'granted';
    return 'granted';
  });
  global.Notification = NotificationFalsa;
  return { lanzados, Notification: NotificationFalsa };
};

beforeEach(async () => {
  await AsyncStorage.clear();
  await recargarAreas();
  jest.clearAllMocks();
  __reiniciarNotificacionesWebParaTests();
  __reiniciarRecordatoriosParaTests();
  __reiniciarAvisoDescansoParaTests();
});

afterEach(() => {
  __reiniciarNotificacionesWebParaTests();
  __reiniciarAvisoDescansoParaTests();
  jest.useRealTimers();
  global.setInterval = setIntervalOriginal;
  Platform.OS = osOriginal;
  if (tieneNotificationOriginal) global.Notification = notificationOriginal;
  else delete global.Notification;
  if (tieneDocumentOriginal) global.document = documentOriginal;
  else delete global.document;
});

// ---------------------------------------------------------------------------------------------------------------
// Caminar
// ---------------------------------------------------------------------------------------------------------------

const BASE = {
  perfilCompleto: true,
  hayMeta: true,
  ejerciciosHoy: 0,
  diasEntrenadosSemana: 0,
  metaSemanal: 0,
  proteinas: 0,
  metaProteinas: 120,
  aguaMl: 0,
  metaAgua: 3000,
  comidasHoy: 0,
  hoyHayActividad: true,
  areas: [...AREAS_SALUD],
};

describe('CA-1 y CA-3: regla «caminar» de siguienteAccion', () => {
  test('sin entreno y sin caminata: va por delante de comida, agua y proteína', () => {
    for (const hora of [8, 13, 20]) {
      expect(siguienteAccion({ ...BASE, sinEntreno: true, caminoHoy: false }, hora)).toEqual({
        id: 'caminar',
        texto: '¿Empezamos a caminar 10 minutos? Cuando vuelvas, anótalo aquí.',
        accion: { id: 'caminar', texto: 'Caminé 10 min', icono: 'navigation' },
      });
    }
  });

  test('con caminata hoy o sin el dato, la regla no sale; el perfil incompleto y el regreso van antes', () => {
    expect(siguienteAccion({ ...BASE, sinEntreno: true, caminoHoy: true }, 9).id).toBe('comida-pendiente');
    expect(siguienteAccion({ ...BASE }, 9).id).toBe('comida-pendiente');
    expect(siguienteAccion({ ...BASE, sinEntreno: true, perfilCompleto: false, hayMeta: false }, 9).id).toBe('perfil');
    expect(
      siguienteAccion({ ...BASE, sinEntreno: true, hoyHayActividad: false, diasSinActividad: 5 }, 9).id
    ).toBe('regreso');
  });
});

describe('CA-2: servicio de caminata', () => {
  test('anotarCaminata guarda un cardio de caminar de hoy y marca Entreno', async () => {
    await guardarAreas([...AREAS_SALUD]);
    const r = await anotarCaminata(10, HOY);
    expect(r.entrenoMarcado).toBe(true);
    expect(r.lista[0]).toMatchObject({ tipo: 'cardio', actividad: 'caminar', ejercicio: 'Caminar', minutos: 10, fecha: HOY });
    expect((await cargarEntrenamientos())[0]).toMatchObject({ tipo: 'cardio', actividad: 'caminar', minutos: 10 });
    expect(await cargarAreas()).toContain('entreno');
    expect(caminoHoy(r.lista, HOY)).toBe(true);
    expect(caminoHoy(r.lista, '2000-01-01')).toBe(false);
    expect(caminoHoy(null, HOY)).toBe(false);
    // Ya marcado: no lo vuelve a marcar.
    expect((await anotarCaminata(20, HOY)).entrenoMarcado).toBe(false);
  });

  test('minutos fuera de rango lanzan y no guardan', async () => {
    await expect(anotarCaminata(0, HOY)).rejects.toThrow();
    await expect(anotarCaminata(721, HOY)).rejects.toThrow();
    expect(await cargarEntrenamientos()).toEqual([]);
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
  diasEntrenoSemana: 0,
  nivelActividad: 'ligera',
  onboardingCompletado: true,
};

/** Inicio con App simulado: la lista de entrenamientos y las áreas viven en el estado del host. */
const montarInicio = async ({ perfil = PERFIL, areasIniciales = [...AREAS_SALUD] } = {}) => {
  const actualizados = jest.fn();
  function Host() {
    const [lista, setLista] = useState([]);
    return (
      <MenuBienvenida
        fechaHoy={HOY}
        entrenamientos={lista}
        resumenAnual={{}}
        perfilUsuario={perfil}
        areasActivas={areasIniciales}
        datosCargados
        comidasHoy={0}
        onRegistrar={jest.fn()}
        onIrAFitnessTracker={jest.fn()}
        onIrANutricion={jest.fn()}
        onIrAEstudio={jest.fn()}
        onIrAHeatmap={jest.fn()}
        onEntrenamientosActualizados={(nueva) => {
          actualizados(nueva);
          setLista(nueva);
        }}
      />
    );
  }
  await guardarAreas(areasIniciales);
  await render(<Host />);
  await vaciar();
  return actualizados;
};

describe('CA-1, CA-2, CA-3 y CA-5: tarjeta de Inicio', () => {
  test('perfil con 0 días y áreas de salud: la tarjeta guarda una caminata, marca Entreno y pasa a la siguiente', async () => {
    const actualizados = await montarInicio();
    expect(screen.getByText('¿Empezamos a caminar 10 minutos? Cuando vuelvas, anótalo aquí.')).toBeTruthy();
    await act(async () => {
      await fireEvent.press(boton('Caminé 10 min'));
    });
    await vaciar();
    expect(actualizados).toHaveBeenCalledTimes(1);
    const guardados = await cargarEntrenamientos();
    expect(guardados).toHaveLength(1);
    expect(guardados[0]).toMatchObject({ tipo: 'cardio', actividad: 'caminar', minutos: 10, fecha: HOY });
    expect(await cargarAreas()).toContain('entreno');
    expect(screen.queryByText('¿Empezamos a caminar 10 minutos? Cuando vuelvas, anótalo aquí.')).toBeNull();
  });

  test('CA-5: un doble toque rápido guarda una sola caminata', async () => {
    await montarInicio();
    const b = boton('Caminé 10 min');
    await act(async () => {
      fireEvent.press(b);
      fireEvent.press(b);
    });
    await vaciar();
    expect(await cargarEntrenamientos()).toHaveLength(1);
  });

  test('perfil de 3 días o sin el dato: no hay tarjeta; con 3 días y Entreno desmarcado, tampoco fila «Caminé»', async () => {
    await montarInicio({ perfil: { ...PERFIL, diasEntrenoSemana: 3 } });
    expect(screen.queryByText(/¿Empezamos a caminar/)).toBeNull();
    await fireEvent.press(boton('Registrar algo'));
    expect(screen.queryByTestId('fila-caminar')).toBeNull();
    await screen.unmount();
    const { diasEntrenoSemana: _omitido, ...sinDato } = PERFIL;
    await montarInicio({ perfil: sinDato });
    expect(screen.queryByText(/¿Empezamos a caminar/)).toBeNull();
  });

  test('perfil con 0 días: la hoja «Registrar» tiene la fila «Caminé»', async () => {
    await montarInicio();
    await fireEvent.press(boton('Registrar algo'));
    expect(screen.getByTestId('fila-caminar')).toBeTruthy();
  });
});

describe('CA-4 y CA-5: fila «Caminé» de la hoja «Registrar»', () => {
  const montarHoja = async () => {
    await render(
      <HojaRegistro
        visible
        fechaHoy={HOY}
        mostrarCaminar
        onCaminata={(m) => anotarCaminata(m, HOY)}
        onCerrar={jest.fn()}
        onElegir={jest.fn()}
      />
    );
  };

  test('«20 min» guarda 20 minutos y lo anuncia; con Entreno desmarcado añade el aviso del área', async () => {
    await montarHoja();
    await act(async () => {
      await fireEvent.press(boton('20 min: anotar una caminata de 20 minutos'));
    });
    expect((await cargarEntrenamientos())[0]).toMatchObject({ actividad: 'caminar', minutos: 20, fecha: HOY });
    expect(screen.getByText('Caminata de 20 minutos anotada')).toBeTruthy();
    await screen.unmount();
    await guardarAreas([...AREAS_SALUD]);
    await montarHoja();
    await act(async () => {
      await fireEvent.press(boton('10 min: anotar una caminata de 10 minutos'));
    });
    expect(screen.getByText(`Caminata de 10 minutos anotada. ${AVISO_AREA_ENTRENO}`)).toBeTruthy();
  });

  test('«Otra cantidad» valida de 1 a 720', async () => {
    await montarHoja();
    await fireEvent.press(boton('Otra cantidad de minutos caminados'));
    const campo = screen.getByLabelText('Minutos que caminaste, de 1 a 720');
    for (const malo of ['0', '721', '4,5', 'abc']) {
      await fireEvent.changeText(campo, malo);
      await act(async () => {
        await fireEvent.press(boton('Anotar estos minutos de caminata'));
      });
      expect(screen.getByText('Escribe los minutos en números enteros, de 1 a 720.')).toBeTruthy();
    }
    expect(await cargarEntrenamientos()).toEqual([]);
    await fireEvent.changeText(campo, '720');
    await act(async () => {
      await fireEvent.press(boton('Anotar estos minutos de caminata'));
    });
    expect((await cargarEntrenamientos())[0]).toMatchObject({ minutos: 720 });
    expect(screen.getByText('Caminata de 720 minutos anotada')).toBeTruthy();
  });

  test('CA-5: doble toque rápido en «30 min» guarda una sola caminata', async () => {
    await montarHoja();
    const b = boton('30 min: anotar una caminata de 30 minutos');
    await act(async () => {
      fireEvent.press(b);
      fireEvent.press(b);
    });
    await vaciar();
    expect(await cargarEntrenamientos()).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Avisos en la web
// ---------------------------------------------------------------------------------------------------------------

describe('notificacionesWeb', () => {
  test('sin `Notification` o fuera de la web no hay avisos', () => {
    Platform.OS = 'web';
    delete global.Notification;
    expect(avisosWebDisponibles()).toBe(false);
    simularNotification();
    Platform.OS = 'android';
    expect(avisosWebDisponibles()).toBe(false);
    Platform.OS = 'web';
    expect(avisosWebDisponibles()).toBe(true);
    // Permiso negado: se queda como antes (la nota del teléfono).
    simularNotification('denied');
    expect(avisosWebDisponibles()).toBe(false);
  });

  test('programarWeb solo programa lo de las próximas 24 h y un constructor que lanza no rompe nada', () => {
    Platform.OS = 'web';
    jest.useFakeTimers();
    simularNotification();
    const ahora = Date.now();
    programarWeb([
      { id: 'a', fechaHora: new Date(ahora + 60000), cuerpo: 'A' },
      { id: 'b', fechaHora: new Date(ahora + VENTANA_AVISOS_WEB_MS + 1000), cuerpo: 'B' },
      { id: 'c', fechaHora: new Date(ahora - 1000), cuerpo: 'C' },
    ]);
    expect(avisosWebProgramados()).toEqual(['a']);
    global.Notification = Object.assign(
      function Rota() {
        throw new TypeError('Illegal constructor');
      },
      { permission: 'granted' }
    );
    expect(() => jest.advanceTimersByTime(60000)).not.toThrow();
    expect(avisosWebProgramados()).toEqual([]);
  });

  test('un aviso que llega más de 15 min tarde (equipo suspendido) se descarta', () => {
    Platform.OS = 'web';
    jest.useFakeTimers();
    const { lanzados } = simularNotification();
    const ahora = Date.now();
    programarWeb([
      { id: 'tarde', fechaHora: new Date(ahora + 60000), cuerpo: 'Tarde' },
      { id: 'a-tiempo', fechaHora: new Date(ahora + 120000), cuerpo: 'A tiempo' },
    ]);
    jest.setSystemTime(ahora + 60000 + 20 * 60000);
    jest.advanceTimersByTime(60000);
    expect(lanzados).toEqual([]);
    expect(avisosWebProgramados()).toEqual(['a-tiempo']);
    jest.setSystemTime(ahora + 120000);
    jest.advanceTimersByTime(60000);
    expect(lanzados).toHaveLength(1);
  });
});

/** Datos frescos para `reprogramarRecordatorios`: hoy, ahora y nada hecho. */
const datosHoy = () => {
  const ahora = new Date();
  return { hoy: obtenerFechaLocal(ahora), ahora, hora: 20, hayActividadHoy: false, hechoHoy: {}, ultimoRespaldo: null };
};

/** Hábito «entreno» encendido a las `h:m` todos los días (el reloj falso se fija 1 minuto antes). */
const encenderEntreno = async (h, m) => {
  const config = configHabitosPorDefecto();
  config.entreno = { ...config.entreno, activo: true, horas: [{ h, m }], dias: [0, 1, 2, 3, 4, 5, 6] };
  await AsyncStorage.setItem(CLAVE_RECORDATORIOS_HABITO, JSON.stringify(config));
};

describe('CA-6: recordatorios en la web', () => {
  test('permiso y petición usan el navegador', async () => {
    Platform.OS = 'web';
    const { Notification } = simularNotification('default');
    expect(await permisoConcedido()).toBe(false);
    expect(await pedirPermisoNotificaciones()).toBe(true);
    expect(Notification.requestPermission).toHaveBeenCalledTimes(1);
    expect(await permisoConcedido()).toBe(true);
  });

  test('un hábito activo lanza el aviso del navegador con su texto; apagado antes, no sale', async () => {
    Platform.OS = 'web';
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
    jest.setSystemTime(new Date(2026, 10, 30, 10, 14, 0));
    const { lanzados } = simularNotification();
    await encenderEntreno(10, 15);
    expect(await reprogramarRecordatorios(async () => datosHoy())).toBe(true);
    expect(avisosWebProgramados().some((id) => id.startsWith('ixn-habito-entreno-'))).toBe(true);
    jest.advanceTimersByTime(59000);
    expect(lanzados).toEqual([]);
    jest.advanceTimersByTime(2000);
    expect(lanzados).toHaveLength(1);
    expect(lanzados[0].titulo).toBe('IXN');
    expect(typeof lanzados[0].body).toBe('string');
    expect(lanzados[0].body.length).toBeGreaterThan(0);

    // Otra vez, pero se apaga antes de la hora.
    lanzados.length = 0;
    jest.setSystemTime(new Date(2026, 10, 30, 11, 14, 0));
    await encenderEntreno(11, 15);
    await reprogramarRecordatorios(async () => datosHoy());
    expect(avisosWebProgramados()).not.toEqual([]);
    await guardarConfigHabito('entreno', { activo: false });
    expect(avisosWebProgramados()).toEqual([]);
    jest.advanceTimersByTime(5 * 60000);
    expect(lanzados).toEqual([]);
  });

  test('sin permiso no programa nada', async () => {
    Platform.OS = 'web';
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
    jest.setSystemTime(new Date(2026, 10, 30, 10, 14, 0));
    simularNotification('denied');
    await encenderEntreno(10, 15);
    expect(await reprogramarRecordatorios(async () => datosHoy())).toBe(false);
    expect(avisosWebProgramados()).toEqual([]);
  });
});

describe('CA-7: aviso de fin de descanso en la web', () => {
  test('con la pestaña oculta lanza «Descanso terminado»; visible, no; saltar lo cancela', async () => {
    Platform.OS = 'web';
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
    const { lanzados } = simularNotification();
    global.document = { visibilityState: 'hidden' };
    expect(await programarAvisoDescanso(30)).toBe(true);
    jest.advanceTimersByTime(30000);
    expect(lanzados).toEqual([{ titulo: TITULO_AVISO_DESCANSO, body: CUERPO_AVISO_DESCANSO, tag: ID_AVISO_DESCANSO }]);

    lanzados.length = 0;
    global.document = { visibilityState: 'visible' };
    await programarAvisoDescanso(30);
    jest.advanceTimersByTime(30000);
    expect(lanzados).toEqual([]);

    global.document = { visibilityState: 'hidden' };
    await programarAvisoDescanso(30);
    await cancelarAvisoDescanso();
    jest.advanceTimersByTime(30000);
    expect(lanzados).toEqual([]);
  });
});

describe('CA-8: Configuración en la web', () => {
  test('sin `Notification`, la nota de siempre y nada falla', async () => {
    Platform.OS = 'web';
    delete global.Notification;
    await render(<SeccionRecordatoriosHabito />);
    await vaciar();
    expect(screen.getByText(NOTA_WEB)).toBeTruthy();
    expect(screen.queryByText(NOTA_AVISOS_WEB)).toBeNull();
    expect(await reprogramarRecordatorios(async () => datosHoy())).toBe(false);
    expect(await programarAvisoDescanso(30)).toBe(false);
  });

  test('con avisos web, la interfaz del teléfono con la nota de la pestaña abierta', async () => {
    Platform.OS = 'web';
    simularNotification();
    await render(<SeccionRecordatoriosHabito />);
    await vaciar();
    expect(screen.queryByText(NOTA_WEB)).toBeNull();
    expect(screen.getByText(NOTA_AVISOS_WEB)).toBeTruthy();
    expect(screen.getAllByRole('switch').length).toBeGreaterThan(0);
    await screen.unmount();
    await render(<SeccionRecordatorios />);
    await vaciar();
    expect(screen.getByRole('switch', { name: 'Recordatorio diario' })).toBeTruthy();
    expect(screen.getByRole('switch', { name: /Avisar al terminar el descanso/ })).toBeTruthy();
  });
});

describe('useRecordatorios en la web', () => {
  test('pone un intervalo de una hora y lo limpia al desmontar', async () => {
    Platform.OS = 'web';
    simularNotification();
    const limpiar = jest.fn();
    const handles = [];
    global.setInterval = jest.fn((fn, ms) => {
      handles.push(ms);
      return 'intervalo-falso';
    });
    const clearOriginal = global.clearInterval;
    global.clearInterval = jest.fn((h) => {
      if (h === 'intervalo-falso') limpiar();
      else clearOriginal(h);
    });
    try {
      const { renderHook } = require('@testing-library/react-native');
      const { useRecordatorios, INTERVALO_WEB_MS } = require('../src/utils/useRecordatorios');
      const r = await renderHook(() => useRecordatorios({ datosCargados: true, entrenamientos: [], comidas: [], sesionesEstudio: [], cambiosFisicos: [], perfil: null, version: 0 }));
      expect(handles).toContain(INTERVALO_WEB_MS);
      await r.unmount();
      expect(limpiar).toHaveBeenCalledTimes(1);
    } finally {
      global.clearInterval = clearOriginal;
    }
  });
});
