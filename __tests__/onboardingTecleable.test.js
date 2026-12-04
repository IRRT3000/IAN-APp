/**
 * Spec 095: onboarding tecleable y sin valores por defecto (CA-1 a CA-4, CA-5 de UI, CA-6, CA-7 y CA-8 de UI).
 */
import '../test-utils/setupComponentes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { render, screen } from '@testing-library/react-native';
import * as storage from '../src/services/storage';
import * as accesibilidad from '../src/utils/accesibilidad';
import * as preferenciaMetaAgua from '../src/services/preferenciaMetaAgua';
import * as preferenciaMetaSemanal from '../src/services/preferenciaMetaSemanal';
import * as preferenciaPesoObjetivo from '../src/services/preferenciaPesoObjetivo';
import OnboardingBienvenidaModal from '../src/components/OnboardingBienvenidaModal';
import { pasosDelFlujo } from '../src/components/onboarding/base';
import { etiquetaObjetivo } from '../src/utils/textosObjetivo';
import {
  DATOS_ALTA,
  avanzarTiempo,
  escribir,
  pulsarEtiqueta,
  pulsarTexto,
  rellenarPasoActual,
  rellenarYContinuar,
} from '../test-utils/altaOnboarding';

// Spec 312 (CA-8d): la cabecera dice «Paso N de M»; aquí se comprueba N con cualquier total.
const AHORA = new Date(2026, 10, 23, 10, 0, 0);
const ANIO = AHORA.getFullYear();

const PERFIL_COMPLETO = {
  nombre: 'Prueba',
  sexo: 'Mujer',
  fechaNacimiento: '1995-04-12',
  alturaCm: 165,
  pesoKgBase: 60.5,
  fechaInicioEntreno: '2024-01-15',
  objetivo: 'Definición',
  onboardingCompletado: true,
};

let guardado;
let guardarPeso;
let anunciarError;

// Spec 181: sin el borrador del alta de un test anterior.
beforeEach(async () => {
  await AsyncStorage.clear();
});

beforeEach(() => {
  jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
  jest.spyOn(Math, 'random').mockReturnValue(0.5);
  guardado = jest
    .spyOn(storage, 'guardarPerfilCompletoUsuario')
    .mockImplementation(async (perfil) => ({ ...perfil, onboardingCompletado: true, id: 'perfil-prueba' }));
  guardarPeso = jest.spyOn(preferenciaPesoObjetivo, 'guardarPesoObjetivo').mockImplementation(async (kg) => kg);
  anunciarError = jest.spyOn(accesibilidad, 'anunciarError').mockImplementation(() => {});
  jest.spyOn(preferenciaMetaAgua, 'guardarMetaAgua').mockResolvedValue(2500);
  jest.spyOn(storage, 'guardarMetaNutricion').mockResolvedValue({ modo: 'auto' });
  jest.spyOn(storage, 'cargarMetaNutricion').mockResolvedValue({ modo: 'auto' });
  jest.spyOn(preferenciaMetaSemanal, 'cargarMetaSemanal').mockResolvedValue(3);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const montar = async (props = {}) => {
  const r = await render(<OnboardingBienvenidaModal visible onCerrar={jest.fn()} {...props} />);
  await avanzarTiempo();
  return r;
};

// Spec 249: Objetivo es el último paso del alta corta; su botón es «Guardar perfil».
const guardarObjetivo = async (datos = DATOS_ALTA) => {
  await rellenarPasoActual(datos);
  await pulsarTexto('Guardar perfil');
};

const valorDe = (etiqueta) => screen.getByLabelText(etiqueta).props.value;
const invalido = (etiqueta) => screen.getByLabelText(etiqueta).props['aria-invalid'];

describe('CA-1: la bienvenida dice cuánto dura y nombra los cuatro pilares', () => {
  test('dice cuánto dura sin contar preguntas (Spec 152, CA-2) y «Estudio, sueño y ánimo»', async () => {
    await montar();
    // Spec 249: el alta corta tiene 5 pasos con cualquier objetivo, y la bienvenida lo dice.
    expect([pasosDelFlujo({ objetivo: 'Recomposición' }).length, pasosDelFlujo({ objetivo: 'Volumen' }).length]).toEqual([5, 5]);
    expect(screen.getByText(/Menos de 1 minuto para empezar\./)).toBeTruthy(); // Spec 248: tras la frase de qué es IXN
    expect(screen.queryByText(/Son \d+ preguntas/)).toBeNull();
    // Spec 248: pilares en lenguaje llano.
    expect(screen.getByText('Cuida tus hábitos')).toBeTruthy();
    expect(screen.getByText('Agua, sueño, ánimo y estudio en un mismo mapa.')).toBeTruthy();
  });

  test('ningún archivo del onboarding dice «seis preguntas» ni «6 preguntas»', () => {
    const carpeta = path.resolve('src/components/onboarding');
    const archivos = [
      path.resolve('src/components/OnboardingBienvenidaModal.jsx'),
      ...fs.readdirSync(carpeta).map((f) => path.join(carpeta, f)),
    ];
    const conTexto = archivos.filter((a) => /seis preguntas|6 preguntas/i.test(fs.readFileSync(a, 'utf8')));
    expect(conTexto).toEqual([]);
  });
});

describe('CA-2: sin valores por defecto', () => {
  const DATOS_INVENTADOS = /(182|\b74\b|2010|26\/11)/;

  test.each([
    ['sin perfil', undefined],
    ['con un perfil saltado (Spec 093)', { ...storage.PERFIL_USUARIO_BASE, onboardingSaltado: true }],
  ])('%s: nada elegido, campos vacíos y edad «— años»', async (_caso, perfilInicial) => {
    await montar({ perfilInicial });
    await pulsarTexto('Empezar');
    await pulsarTexto('Continuar');

    // Sexo
    expect(screen.getByLabelText('Seleccionar Hombre')).not.toBeChecked();
    expect(screen.getByLabelText('Seleccionar Mujer')).not.toBeChecked();
    await rellenarYContinuar(1);

    // Nacimiento
    ['Día de nacimiento', 'Mes de nacimiento', 'Año de nacimiento'].forEach((e) => expect(valorDe(e)).toBe(''));
    expect(screen.getByText('— años')).toBeTruthy();
    expect(screen.queryAllByText(DATOS_INVENTADOS)).toHaveLength(0);
    await rellenarYContinuar(1, { ...DATOS_ALTA, nacimiento: { dia: '14', mes: '3', anio: '1990' } });

    // Medidas
    ['Estatura en centímetros', 'Peso en kilos', 'Peso objetivo en kilos, opcional'].forEach((e) =>
      expect(valorDe(e)).toBe('')
    );
    expect(screen.queryAllByText(DATOS_INVENTADOS)).toHaveLength(0);
    expect(screen.getByText('— cm')).toBeTruthy();
    await rellenarYContinuar(1, { ...DATOS_ALTA, estatura: '170', peso: '70' });

    // Spec 249: tras las medidas va el objetivo; el inicio de entreno pasa a «Terminar mis metas».
    expect(screen.queryByText('¿Desde cuándo entrenas?')).toBeNull();

    // Objetivo
    ['Volumen', 'Definición', 'Mantenimiento', 'Recomposición'].forEach((o) =>
      expect(screen.getByLabelText(`Objetivo ${etiquetaObjetivo(o)}`)).not.toBeChecked()
    );
    expect(screen.queryByText(/^OBJETIVO · /)).toBeNull();
    expect(guardado).not.toHaveBeenCalled();
  });
});

describe('CA-3: «Continuar» sin responder no avanza', () => {
  test('sexo, nacimiento, medidas, experiencia y objetivo muestran su mensaje y lo anuncian una vez', async () => {
    await montar();
    await pulsarTexto('Empezar');
    await pulsarTexto('Continuar');

    // Spec 249: sin el paso de experiencia, Objetivo es el Paso 5 y su botón es «Guardar perfil».
    const casos = [
      ['Paso 2', 'Elige tu sexo para poder calcular tus calorías.'],
      ['Paso 3', 'Escribe el día, el mes y el año de nacimiento.'],
      ['Paso 4', 'Escribe tu estatura.'],
      ['Paso 5', 'Elige tu objetivo para calcular tu meta.'],
    ];
    for (const [paso, mensaje] of casos) {
      expect(screen.getByText(new RegExp(`^${paso} de \\d+$`))).toBeTruthy();
      anunciarError.mockClear();
      await pulsarTexto(paso === 'Paso 5' ? 'Guardar perfil' : 'Continuar');
      expect(screen.getByText(mensaje)).toBeTruthy();
      expect(screen.getByText(new RegExp(`^${paso} de \\d+$`))).toBeTruthy();
      expect(anunciarError).toHaveBeenCalledTimes(1);
      expect(anunciarError).toHaveBeenCalledWith(mensaje);
      if (paso === 'Paso 3') expect(invalido('Año de nacimiento')).toBe(true);
      expect(guardado).not.toHaveBeenCalled();
      if (paso !== 'Paso 5') await rellenarYContinuar(1);
    }
  });

  // Spec 249: la experiencia se valida ahora en «Terminar mis metas» (su primer paso).
  test('en «Terminar mis metas», la experiencia vacía muestra su mensaje y lo anuncia una vez', async () => {
    await montar({ modo: 'metas', perfilInicial: { ...PERFIL_COMPLETO, metasPendientes: true } });
    expect(screen.getByText('¿Desde cuándo entrenas?')).toBeTruthy();
    await escribir('Día de inicio', '');
    await escribir('Mes de inicio', '');
    await escribir('Año de inicio', '');
    anunciarError.mockClear();
    await pulsarTexto('Continuar');
    expect(screen.getByText('Escribe el día, el mes y el año de inicio.')).toBeTruthy();
    expect(screen.getByText(/^Paso 1 de \d+$/)).toBeTruthy();
    expect(anunciarError).toHaveBeenCalledTimes(1);
    expect(guardado).not.toHaveBeenCalled();
  });

  test('CA-5 (UI): «aria-invalid» se quita al escribir', async () => {
    await montar();
    await pulsarTexto('Empezar');
    await pulsarTexto('Continuar');
    await rellenarYContinuar(1);
    await pulsarTexto('Continuar');
    expect(invalido('Año de nacimiento')).toBe(true);
    await escribir('Año de nacimiento', '1990');
    expect(invalido('Año de nacimiento')).toBeFalsy();
    expect(invalido('Día de nacimiento')).toBe(true);
  });

  test('un 31 de abril se avisa al pulsar «Continuar» y no se corrige en silencio', async () => {
    await montar();
    await pulsarTexto('Empezar');
    await pulsarTexto('Continuar');
    await rellenarYContinuar(1);
    await escribir('Día de nacimiento', '31');
    await escribir('Mes de nacimiento', '4');
    await escribir('Año de nacimiento', '1990');
    expect(valorDe('Día de nacimiento')).toBe('31');
    await pulsarTexto('Continuar');
    expect(screen.getByText('Abril tiene 30 días.')).toBeTruthy();
    expect(invalido('Día de nacimiento')).toBe(true);
    expect(screen.getByText(/^Paso 3 de \d+$/)).toBeTruthy();
  });

  test('una estatura fuera de rango no avanza y dice el rango', async () => {
    await montar();
    await pulsarTexto('Empezar');
    await pulsarTexto('Continuar');
    await rellenarYContinuar(2);
    await escribir('Estatura en centímetros', '300');
    await escribir('Peso en kilos', '70');
    await pulsarTexto('Continuar');
    expect(screen.getByText('La estatura va de 120 a 230 cm.')).toBeTruthy();
    expect(invalido('Estatura en centímetros')).toBe(true);
    expect(screen.getByText(/^Paso 4 de \d+$/)).toBeTruthy();
  });
});

describe('CA-4: los datos se teclean', () => {
  test('1958-03-14, 168 cm y 82,5 kg se guardan tal cual', async () => {
    await montar();
    await pulsarTexto('Empezar');
    await pulsarTexto('Continuar');
    await rellenarYContinuar(1);

    expect(screen.getByLabelText('Año de nacimiento').props.keyboardType).toBe('number-pad');
    // Con el año vacío, «Aumentar año» parte del año actual − 40 (Spec 144).
    await pulsarEtiqueta('Aumentar año');
    expect(valorDe('Año de nacimiento')).toBe(String(ANIO - 40));
    await escribir('Año de nacimiento', '1958');
    await pulsarEtiqueta('Aumentar año');
    expect(valorDe('Año de nacimiento')).toBe('1959');
    await escribir('Año de nacimiento', '1958');
    await escribir('Mes de nacimiento', '3');
    await escribir('Día de nacimiento', '14');
    expect(screen.getByText('14/03/1958')).toBeTruthy();
    await pulsarTexto('Continuar');

    expect(screen.getByLabelText('Peso en kilos').props.keyboardType).toBe('decimal-pad');
    await escribir('Estatura en centímetros', '168');
    await escribir('Peso en kilos', '82,5');
    expect(valorDe('Peso en kilos')).toBe('82,5');
    await pulsarTexto('Continuar');

    // Spec 249: tras las medidas solo queda Objetivo; el inicio de entreno se guarda como hoy.
    await guardarObjetivo();
    expect(guardado).toHaveBeenCalledTimes(1);
    expect(guardado.mock.calls[0][0]).toMatchObject({
      fechaNacimiento: '1958-03-14',
      alturaCm: 168,
      pesoKgBase: 82.5,
      sexo: 'Hombre',
      objetivo: 'Mantenimiento',
      fechaInicioEntreno: '2026-11-23',
      metasPendientes: true,
    });
  });

  test('«82,» no se pisa mientras se escribe', async () => {
    await montar();
    await pulsarTexto('Empezar');
    await pulsarTexto('Continuar');
    await rellenarYContinuar(2);
    await escribir('Peso en kilos', '82,');
    expect(valorDe('Peso en kilos')).toBe('82,');
    await escribir('Peso en kilos', '82,57');
    expect(valorDe('Peso en kilos')).toBe('82,5');
  });
});

describe('CA-6: peso objetivo opcional', () => {
  const hastaMedidas = async () => {
    await montar();
    await pulsarTexto('Empezar');
    await pulsarTexto('Continuar');
    await rellenarYContinuar(2);
  };

  test('«70» se guarda una vez con guardarPesoObjetivo(70), antes que el perfil', async () => {
    await hastaMedidas();
    await rellenarYContinuar(1, { ...DATOS_ALTA, pesoObjetivo: '70' });
    await guardarObjetivo(); // Spec 249: sin el paso de experiencia
    expect(guardarPeso).toHaveBeenCalledTimes(1);
    expect(guardarPeso).toHaveBeenCalledWith(70);
    expect(guardarPeso.mock.invocationCallOrder[0]).toBeLessThan(guardado.mock.invocationCallOrder[0]);
  });

  test('vacío no la llama', async () => {
    await hastaMedidas();
    // Spec 249: medidas y Objetivo (sin el paso de experiencia).
    await rellenarYContinuar(1);
    await guardarObjetivo();
    expect(guardado).toHaveBeenCalledTimes(1);
    expect(guardarPeso).not.toHaveBeenCalled();
  });

  test('«500» no deja avanzar', async () => {
    await hastaMedidas();
    await rellenarPasoActual({ ...DATOS_ALTA, pesoObjetivo: '500' });
    await pulsarTexto('Continuar');
    expect(screen.getByText('El peso objetivo va de 20 a 300 kg.')).toBeTruthy();
    expect(invalido('Peso objetivo en kilos, opcional')).toBe(true);
    expect(screen.getByText(/^Paso 4 de \d+$/)).toBeTruthy();
  });

  test('si falla, sale el error, no se guarda el perfil y no se avanza', async () => {
    guardarPeso.mockRejectedValueOnce(new Error('disco lleno'));
    await hastaMedidas();
    await rellenarYContinuar(1, { ...DATOS_ALTA, pesoObjetivo: '70' });
    // Spec 249: Objetivo es el Paso 5 (sin el paso de experiencia).
    await guardarObjetivo();
    expect(screen.getByText('No se pudo guardar el peso objetivo. Inténtalo de nuevo o déjalo vacío.')).toBeTruthy();
    expect(screen.getByText(/^Paso 5 de \d+$/)).toBeTruthy();
    expect(guardado).not.toHaveBeenCalled();
  });

  test('en modoEdicion el campo no existe', async () => {
    await montar({ modoEdicion: true, perfilInicial: PERFIL_COMPLETO });
    await pulsarTexto('Continuar');
    await pulsarTexto('Continuar');
    await pulsarTexto('Continuar');
    expect(screen.getByText('Tu estatura y peso')).toBeTruthy();
    expect(screen.queryByLabelText('Peso objetivo en kilos, opcional')).toBeNull();
  });
});

describe('CA-7: con un perfil completo se cargan sus valores', () => {
  test('modoEdicion muestra 1995, 165 y «60,5»', async () => {
    await montar({ modoEdicion: true, perfilInicial: PERFIL_COMPLETO });
    expect(screen.getByText(/^Paso 1 de \d+$/)).toBeTruthy();
    await pulsarTexto('Continuar');
    expect(screen.getByLabelText('Seleccionar Mujer')).toBeChecked();
    await pulsarTexto('Continuar');
    expect(valorDe('Año de nacimiento')).toBe('1995');
    expect(valorDe('Mes de nacimiento')).toBe('4');
    expect(valorDe('Día de nacimiento')).toBe('12');
    await pulsarTexto('Continuar');
    expect(valorDe('Estatura en centímetros')).toBe('165');
    expect(valorDe('Peso en kilos')).toBe('60,5');
    await pulsarTexto('Continuar');
    expect(valorDe('Año de inicio')).toBe('2024');
  });
});

describe('CA-8 (UI): cada escena tiene su título como encabezado', () => {
  test('del hero a la celebración, getByRole("header") encuentra el título', async () => {
    await montar();
    expect(screen.getByRole('header', { name: 'Entrena, come y descansa mejor con IXN' })).toBeTruthy();
    await pulsarTexto('Empezar');
    // Spec 249: el alta corta va de Nombre a Objetivo y sale la celebración.
    const titulos = ['¿Cómo te llamas?', '¿Cuál es tu sexo?', '¿Cuándo naciste?', 'Tu estatura y peso'];
    for (const titulo of titulos) {
      expect(screen.getByRole('header', { name: titulo })).toBeTruthy();
      await rellenarYContinuar(1);
    }
    expect(screen.getByRole('header', { name: '¿Cuál es tu objetivo?' })).toBeTruthy();
    await guardarObjetivo();
    expect(screen.getByRole('header', { name: 'Perfil listo' })).toBeTruthy();
  });

  // Spec 249: la experiencia, las preguntas de metas y el resumen van en «Terminar mis metas».
  test('en «Terminar mis metas», de la experiencia al resumen, getByRole("header") encuentra el título', async () => {
    await montar({ modo: 'metas', perfilInicial: { ...PERFIL_COMPLETO, objetivo: 'Mantenimiento', metasPendientes: true } });
    expect(screen.getByRole('header', { name: '¿Desde cuándo entrenas?' })).toBeTruthy();
    await rellenarYContinuar(1);
    // Preguntas de metas (actividad, días, proteína y grasa).
    for (let i = 0; i < 4; i += 1) {
      expect(screen.getAllByRole('header')).toHaveLength(1);
      await rellenarYContinuar(1);
    }
    expect(screen.getByRole('header', { name: 'Esto es lo que te recomendamos' })).toBeTruthy();
  });
});
