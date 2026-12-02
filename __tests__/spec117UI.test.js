/**
 * Spec 117: pantallas. Botón «Resumen del día» en Inicio y su hoja (CA-1, CA-2, CA-3, I4, M2, M4) y la tarjeta
 * «Plan de repaso» de Estudio (CA-4, M6). Claves falsas y Gemini simulado: `global.fetch` no debe llamarse.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Speech from 'expo-speech';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as gemini from '../src/services/gemini';
import * as alertas from '../src/utils/alertUtils';
import * as accesibilidad from '../src/utils/accesibilidad';
import * as sonidos from '../src/services/sonidos';
import MenuBienvenida from '../src/components/MenuBienvenida';
import HojaResumenDia from '../src/components/inicio/HojaResumenDia';
import TarjetaPlanRepaso from '../src/components/estudio/TarjetaPlanRepaso';
import { BotonIA } from '../src/components/base';
import * as avisoPrivacidad from '../src/services/avisoPrivacidadIA';
import { __reiniciarVozParaTests } from '../src/utils/voz';
import { obtenerFechaLocal, STORAGE_KEY_META_NUTRICION } from '../src/services/storage';
import { datosResumenDia, textoResumenDia } from '../src/utils/resumenDia';
import { claveResumenDia, __reiniciarResumenDiaParaTests } from '../src/services/resumenDia';
import { clavePlanRepaso, __reiniciarPlanRepasoParaTests } from '../src/services/planRepaso';
import { NOTA_PRIVACIDAD_IA, TITULO_SIN_CLAVE_IA } from '../src/utils/textosIA';

const SecureStore = require('expo-secure-store');

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const HOY = obtenerFechaLocal();
const CLAVE = 'clave-de-prueba-1234567890';
const SUFIJO = '. No disponible: activa la IA gratis en Configuración.';
const PERFIL = {
  nombre: 'Ian',
  sexo: 'Hombre',
  fechaNacimiento: '1996-01-01',
  alturaCm: 180,
  pesoKgActual: 80,
  pesoKgBase: 80,
  objetivo: 'Mantenimiento',
  diasEntrenoSemana: 4,
  nivelActividad: 'ligera',
  onboardingCompletado: true,
};
const DATOS = datosResumenDia({ ejercicios: 3, kcal: 1240, metaKcal: 2080, aguaMl: 1500, metaAgua: 2000, suenoHoras: 7, minutosEstudio: 30 });
const TEXTO = textoResumenDia(DATOS);

let espiaAlerta;
beforeEach(async () => {
  await AsyncStorage.clear();
  SecureStore.__reiniciar();
  __reiniciarResumenDiaParaTests();
  __reiniciarPlanRepasoParaTests();
  Speech.speak.mockClear();
  Speech.stop.mockClear();
  __reiniciarVozParaTests();
  avisoPrivacidad.__reiniciarAvisoPrivacidadParaTests();
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  espiaAlerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
  global.fetch = jest.fn();
  await AsyncStorage.setItem(
    STORAGE_KEY_META_NUTRICION,
    JSON.stringify({ modo: 'manual', calorias: 2080, proteinas: 150, carbohidratos: 200, grasas: 60 })
  );
});
afterEach(() => {
  jest.restoreAllMocks();
  delete global.fetch;
});

const vaciar = async () => {
  await act(async () => {});
  await act(async () => {});
};
const conClave = () => jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(CLAVE);
const botonesAlerta = () => espiaAlerta.mock.calls[espiaAlerta.mock.calls.length - 1][2];
const hoja = (props = {}) => (
  <HojaResumenDia visible fecha={HOY} datos={DATOS} texto={TEXTO} onCerrar={jest.fn()} onIrAConfiguracion={jest.fn()} {...props} />
);

describe('Inicio: botón «Resumen del día» (I7)', () => {
  test('aparece con los datos cargados y abre la hoja con el texto de los anillos', async () => {
    await render(
      <MenuBienvenida
        fechaHoy={HOY}
        entrenamientos={[]}
        resumenAnual={{}}
        perfilUsuario={PERFIL}
        caloriasHoy={1240}
        minutosEstudioHoy={30}
        datosCargados
        onIrANutricion={jest.fn()}
        onIrAEstudio={jest.fn()}
        onIrAFitnessTracker={jest.fn()}
      />
    );
    await vaciar();
    const boton = await waitFor(() => screen.getByRole('button', { name: 'Resumen del día' }));
    await fireEvent.press(boton);
    await vaciar();
    expect(screen.getByTestId('texto-resumen-dia').props.children).toBe('Hoy: 1240 de 2080 kcal y 30 min de estudio.');
  });

  test('sin datos cargados no aparece', async () => {
    await render(<MenuBienvenida fechaHoy={HOY} entrenamientos={[]} resumenAnual={{}} perfilUsuario={PERFIL} />);
    await vaciar();
    expect(screen.queryByRole('button', { name: 'Resumen del día' })).toBeNull();
  });
});

describe('Hoja «Resumen del día»', () => {
  test('CA-1 y M2: texto exacto, título como encabezado y sin anuncio del texto al abrir', async () => {
    const anuncio = jest.spyOn(accesibilidad, 'anunciar');
    await render(hoja());
    await vaciar();
    expect(screen.getByRole('header', { name: 'Resumen del día' })).toBeTruthy();
    expect(screen.getByText(TEXTO)).toBeTruthy();
    expect(anuncio.mock.calls.some(([m]) => m === TEXTO)).toBe(false);
  });

  test('CA-2: «Leer en voz alta» habla en español, «Detener» para y cerrar también', async () => {
    const onCerrar = jest.fn();
    await render(hoja({ onCerrar }));
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Leer en voz alta el resumen del día' }));
    await vaciar();
    expect(Speech.speak).toHaveBeenCalledWith(TEXTO, expect.objectContaining({ language: expect.stringMatching(/^es-(ES|MX)$/) }));
    const parar = screen.getByRole('button', { name: 'Detener la lectura' });
    const antes = Speech.stop.mock.calls.length;
    await fireEvent.press(parar);
    expect(Speech.stop.mock.calls.length).toBeGreaterThan(antes);
    const antesCerrar = Speech.stop.mock.calls.length;
    await fireEvent.press(screen.getByRole('button', { name: 'Cerrar el resumen del día' }));
    expect(Speech.stop.mock.calls.length).toBeGreaterThan(antesCerrar);
    expect(onCerrar).toHaveBeenCalledTimes(1);
  });

  test('CA-2: al desmontar se detiene', async () => {
    const { unmount } = await render(hoja());
    await vaciar();
    const antes = Speech.stop.mock.calls.length;
    await unmount();
    expect(Speech.stop.mock.calls.length).toBeGreaterThan(antes);
  });

  test('CA-3 e I4: sin clave, apagado con 0 llamadas; «Ir a Configuración» cierra la hoja y luego abre', async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask'] });
    try {
      const onCerrar = jest.fn();
      const onIrAConfiguracion = jest.fn();
      await render(hoja({ onCerrar, onIrAConfiguracion }));
      await vaciar();
      const boton = await waitFor(() => screen.getByRole('button', { name: `Resumen con IA${SUFIJO}` }));
      await fireEvent.press(boton);
      expect(espiaAlerta.mock.calls[0][0]).toBe(TITULO_SIN_CLAVE_IA);
      const ir = botonesAlerta().find((b) => b.text === 'Ir a Configuración');
      await act(async () => ir.onPress());
      await act(async () => {
        await jest.advanceTimersByTimeAsync(250);
      });
      expect(onCerrar).toHaveBeenCalledTimes(1);
      expect(onIrAConfiguracion).not.toHaveBeenCalled();
      await act(async () => {
        await jest.advanceTimersByTimeAsync(500);
      });
      expect(onIrAConfiguracion).toHaveBeenCalledTimes(1);
      expect(global.fetch).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  test('M4: con clave y sin datos de hoy, se ve, dice por qué y no llama', async () => {
    conClave();
    const vacio = datosResumenDia({});
    await render(hoja({ datos: vacio, texto: textoResumenDia(vacio) }));
    await vaciar();
    const boton = await waitFor(() =>
      screen.getByRole('button', { name: 'Resumen con IA. No disponible: Registra algo hoy para que la IA lo resuma.' })
    );
    expect(screen.getByText('Hoy aún no hay registros.')).toBeTruthy();
    await fireEvent.press(boton);
    expect(espiaAlerta.mock.calls[0][1]).toBe('Registra algo hoy para que la IA lo resuma.');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('CA-3: con clave falsa y Gemini simulado muestra el texto, lo guarda y se puede leer', async () => {
    conClave();
    const espia = jest
      .spyOn(gemini, 'resumirDiaConGemini')
      .mockResolvedValue({ resumen: { resumen: 'Llevas un buen día.', animo: 'Sigue así.' }, modeloUsado: 'm' });
    await render(hoja());
    await vaciar();
    await fireEvent.press(await waitFor(() => screen.getByRole('button', { name: 'Resumen con IA' })));
    await vaciar();
    expect(espia).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Llevas un buen día.')).toBeTruthy();
    expect(JSON.parse(await AsyncStorage.getItem(claveResumenDia(HOY))).resumen.animo).toBe('Sigue así.');
    await fireEvent.press(screen.getByRole('button', { name: 'Leer en voz alta el resumen con IA' }));
    await vaciar();
    expect(Speech.speak).toHaveBeenCalledWith('Llevas un buen día. Sigue así.', expect.anything());
  });

  test('CA-3: una respuesta inválida da error y no se guarda', async () => {
    conClave();
    jest.spyOn(gemini, 'resumirDiaConGemini').mockRejectedValue(new Error('Gemini devolvió una respuesta incompleta.'));
    await render(hoja());
    await vaciar();
    await fireEvent.press(await waitFor(() => screen.getByRole('button', { name: 'Resumen con IA' })));
    await vaciar();
    expect(espiaAlerta.mock.calls[0][0]).toBe('No se pudo hacer el resumen');
    expect(await AsyncStorage.getItem(claveResumenDia(HOY))).toBeNull();
  });
});

describe('BotonIA con `motivoNoDisponible`', () => {
  test('no gasta la nota de privacidad; sale cuando ya hay datos', async () => {
    conClave();
    const espia = jest.spyOn(avisoPrivacidad, 'reclamarAvisoPrivacidadIA');
    const { rerender } = await render(
      <BotonIA texto="Resumen con IA" apartado="inicio" motivoNoDisponible="Registra algo hoy para que la IA lo resuma" onPress={jest.fn()} />
    );
    await vaciar();
    expect(espia).not.toHaveBeenCalled();
    expect(screen.queryByText(NOTA_PRIVACIDAD_IA)).toBeNull();
    await rerender(<BotonIA texto="Resumen con IA" apartado="inicio" onPress={jest.fn()} />);
    await vaciar();
    expect(espia).toHaveBeenCalledWith('inicio');
    expect(screen.getByText(NOTA_PRIVACIDAD_IA)).toBeTruthy();
  });
});

describe('Errores con la hoja ya cerrada', () => {
  test('solo se anuncia, sin diálogo', async () => {
    conClave();
    let fallar;
    jest.spyOn(gemini, 'resumirDiaConGemini').mockImplementation(() => new Promise((_, rej) => { fallar = rej; }));
    const anuncio = jest.spyOn(accesibilidad, 'anunciar');
    const { rerender } = await render(hoja());
    await vaciar();
    await fireEvent.press(await waitFor(() => screen.getByRole('button', { name: 'Resumen con IA' })));
    await rerender(hoja({ visible: false }));
    await act(async () => fallar(new Error('Sin conexión.')));
    await vaciar();
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(anuncio).toHaveBeenCalledWith('No se pudo hacer el resumen. Sin conexión.');
  });
});

describe('Estudio: «Plan de repaso»', () => {
  const MATERIAS = [{ id: 'm1', nombre: 'Física' }];
  const SESIONES = [{ id: 's1', materiaId: 'm1', tema: 'Vectores', fecha: HOY, minutos: 30, comprension: 'No tanto', apuntes: '' }];

  test('sin clave: apagado y 0 llamadas', async () => {
    await render(<TarjetaPlanRepaso fechaHoy={HOY} sesiones={SESIONES} materias={MATERIAS} onIrAConfiguracion={jest.fn()} />);
    await vaciar();
    const boton = await waitFor(() => screen.getByRole('button', { name: `Plan de repaso con IA${SUFIJO}` }));
    await fireEvent.press(boton);
    expect(espiaAlerta.mock.calls[0][0]).toBe(TITULO_SIN_CLAVE_IA);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('M6: sin sesiones en 14 días se ve, dice por qué y no llama', async () => {
    conClave();
    const espia = jest.spyOn(gemini, 'planRepasoConGemini');
    await render(<TarjetaPlanRepaso fechaHoy={HOY} sesiones={[]} materias={MATERIAS} />);
    await vaciar();
    const boton = await waitFor(() =>
      screen.getByRole('button', { name: 'Plan de repaso con IA. No disponible: Registra una sesión de estudio para tener un plan.' })
    );
    await fireEvent.press(boton);
    expect(espiaAlerta.mock.calls[0][1]).toBe('Registra una sesión de estudio para tener un plan.');
    expect(espia).not.toHaveBeenCalled();
  });

  test('CA-4: con clave falsa muestra los temas validados y guarda el plan', async () => {
    conClave();
    jest.spyOn(gemini, 'planRepasoConGemini').mockResolvedValue({
      plan: { items: [{ materia: 'Física', tema: 'Vectores', cuando: 'hoy', motivo: 'Marcaste comprensión baja.' }] },
      modeloUsado: 'm',
    });
    await render(<TarjetaPlanRepaso fechaHoy={HOY} sesiones={SESIONES} materias={MATERIAS} />);
    await vaciar();
    await fireEvent.press(await waitFor(() => screen.getByRole('button', { name: 'Plan de repaso con IA' })));
    await vaciar();
    expect(screen.getByText('Física: Vectores')).toBeTruthy();
    expect(screen.getByText('Hoy')).toBeTruthy();
    expect(JSON.parse(await AsyncStorage.getItem(clavePlanRepaso(HOY))).plan.items).toHaveLength(1);
  });
});
