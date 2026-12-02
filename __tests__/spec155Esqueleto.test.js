/**
 * Spec 155: la IA responde al instante. CA-1 (esqueleto al pulsar), CA-2 (entrada por partes al llegar),
 * CA-3 (con «Quitar animaciones» el esqueleto es estático y el resultado aparece de una vez),
 * CA-4 (el esqueleto va oculto al lector, contenedor con aria-busy y anuncios una sola vez) y CA-5.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Reanimated from 'react-native-reanimated';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as servicioAnalisis from '../src/services/analisisSesion';
import * as constancia from '../src/services/constancia';
import * as accesibilidad from '../src/utils/accesibilidad';
import * as sonidos from '../src/services/sonidos';
import TarjetaAnalisisSesion from '../src/components/entrenamientos/TarjetaAnalisisSesion';
import TarjetaSemanaPasada from '../src/components/inicio/TarjetaSemanaPasada';
import TarjetaConsejoDelDia, { ESPERA_ANUNCIO_CONSEJO } from '../src/components/inicio/TarjetaConsejoDelDia';
import Esqueleto, { DURACION_BRILLO, DURACION_PARTE, PASO_PARTE } from '../src/components/base/Esqueleto';
import { fijarQuitarAnimaciones } from '../src/utils/estadoPantalla';
import { obtenerFechaLocal } from '../src/services/storage';

const HOY = obtenerFechaLocal();
const REGISTROS = [
  { id: 'e1', ejercicio: 'Sentadilla', fecha: HOY, creadoEn: 1, grupoMuscular: 'Piernas', series: 1, repeticiones: 8, pesoMaximo: 80, seriesDetalle: [{ serie: 1, peso: 80, repeticiones: 8 }] },
];
const ANALISIS = {
  resumen: 'Buena sesión de pierna.',
  puntos: ['Mantienes 80 kg.', 'La segunda serie bajó una rep.'],
  sugerencia: { ejercicio: 'Sentadilla', texto: 'Busca 8 reps en las dos series.' },
};
const OCULTOS = { includeHiddenElements: true };

let anuncios;
let repetir;
beforeEach(async () => {
  await AsyncStorage.clear();
  servicioAnalisis.__reiniciarAnalisisSesionParaTests();
  jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('clave-de-prueba-1234567890');
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  anuncios = jest.spyOn(accesibilidad, 'anunciar').mockImplementation(() => {});
  repetir = jest.spyOn(Reanimated, 'withRepeat');
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
  fijarQuitarAnimaciones(false);
});

const vaciar = async () => {
  await act(async () => {});
  await act(async () => {});
};
const textosAnunciados = () => anuncios.mock.calls.map(([t]) => t);
// Nodos con animación de entrada (Reanimated `entering`) bajo un testID.
const conEntrada = (nodo) => {
  let n = 0;
  const recorrer = (x) => {
    if (!x || typeof x !== 'object') return;
    if (x.props?.entering) n += 1;
    (x.children || []).forEach(recorrer);
  };
  recorrer(nodo);
  return n;
};

describe('Esqueleto', () => {
  it('constantes del movimiento: brillo 1.2 s, partes de 200 ms cada 60 ms', () => {
    expect(DURACION_BRILLO).toBe(1200);
    expect(DURACION_PARTE).toBe(200);
    expect(PASO_PARTE).toBe(60);
  });

  it('va oculto al lector, el brillo arranca en bucle y se cancela al desmontar', async () => {
    const cancelar = jest.spyOn(Reanimated, 'cancelAnimation');
    const r = await render(<Esqueleto />);
    const nodo = screen.getByTestId('esqueleto-ia', OCULTOS);
    expect(nodo.props['aria-hidden']).toBe(true);
    expect(nodo.props.importantForAccessibility).toBe('no-hide-descendants');
    expect(screen.queryByTestId('esqueleto-ia')).toBeNull();
    expect(repetir).toHaveBeenCalledTimes(1);
    cancelar.mockClear();
    await r.unmount();
    expect(cancelar).toHaveBeenCalled();
  });

  it('CA-3: con «Quitar animaciones» desde el primer render, el bucle no arranca', async () => {
    fijarQuitarAnimaciones(true);
    await render(<Esqueleto />);
    expect(screen.getByTestId('esqueleto-ia', OCULTOS)).toBeTruthy();
    expect(repetir).not.toHaveBeenCalled();
  });
});

describe('Análisis de la sesión', () => {
  const montarYAnalizar = async () => {
    let resolver;
    jest.spyOn(servicioAnalisis, 'analizarSesionDelDia').mockImplementation(() => new Promise((r) => (resolver = r)));
    await render(<TarjetaAnalisisSesion fecha={HOY} registrosDelDia={REGISTROS} entrenamientos={REGISTROS} />);
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Analizar mi sesión con IA' }));
    return (entrada) => act(async () => resolver(entrada));
  };
  const ENTRADA = { fecha: HOY, analisis: ANALISIS, creadoEn: 1 };

  it('CA-1 y CA-4: al pulsar, esqueleto oculto al lector en un contenedor aria-busy y un anuncio', async () => {
    await montarYAnalizar();
    const contenedor = screen.getByTestId('analisis-sesion-cargando');
    expect(contenedor.props['aria-busy']).toBe(true);
    expect(screen.getByTestId('esqueleto-ia', OCULTOS)).toBeTruthy();
    expect(textosAnunciados()).toEqual(['Analizando tu sesión']);
  });

  it('CA-2 y CA-5: el resultado sustituye al esqueleto y entra por partes; «Análisis listo» una vez', async () => {
    const resolver = await montarYAnalizar();
    await resolver(ENTRADA);
    await vaciar();
    expect(screen.queryByTestId('esqueleto-ia', OCULTOS)).toBeNull();
    expect(screen.getByText(ANALISIS.resumen)).toBeTruthy();
    // Veredicto, 2 viñetas y la «Próxima vez»: 4 partes con entrada.
    expect(conEntrada(screen.getByTestId('analisis-sesion'))).toBe(4);
    expect(textosAnunciados()).toEqual(['Analizando tu sesión', 'Análisis listo']);
  });

  it('CA-3: con «Quitar animaciones» el esqueleto no brilla y el resultado aparece de una vez', async () => {
    fijarQuitarAnimaciones(true);
    const resolver = await montarYAnalizar();
    expect(screen.getByTestId('esqueleto-ia', OCULTOS)).toBeTruthy();
    expect(repetir).not.toHaveBeenCalled();
    await resolver(ENTRADA);
    await vaciar();
    expect(conEntrada(screen.getByTestId('analisis-sesion'))).toBe(0);
  });

  it('un análisis ya guardado se ve sin entrada por partes', async () => {
    await AsyncStorage.setItem(servicioAnalisis.claveAnalisisSesion(HOY), JSON.stringify(ENTRADA));
    await render(<TarjetaAnalisisSesion fecha={HOY} registrosDelDia={REGISTROS} entrenamientos={REGISTROS} />);
    await vaciar();
    expect(conEntrada(screen.getByTestId('analisis-sesion'))).toBe(0);
  });
});

describe('Tu semana pasada', () => {
  it('esqueleto al pulsar, explicación por partes al llegar y anuncios una vez', async () => {
    let resolver;
    jest.spyOn(constancia, 'explicarSemana').mockImplementation(() => new Promise((r) => (resolver = r)));
    const EXPLICACION = { explicacion: 'Entrenaste 3 días.', sugerencia: 'Suma un día de pierna.' };
    const props = { datos: { lunes: '2026-11-23' }, lineas: ['3 días activos'], onSaltar: jest.fn() };
    const r = await render(<TarjetaSemanaPasada {...props} onExplicada={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Explicar mi semana con IA' }));
    await vaciar();
    expect(screen.getByTestId('explicacion-semana-cargando').props['aria-busy']).toBe(true);
    expect(screen.getByTestId('esqueleto-ia', OCULTOS)).toBeTruthy();
    expect(textosAnunciados()).toEqual(['Preparando la explicación de tu semana']);
    await act(async () => resolver(EXPLICACION));
    await r.rerender(<TarjetaSemanaPasada {...props} explicacion={EXPLICACION} onExplicada={jest.fn()} />);
    await vaciar();
    expect(screen.queryByTestId('esqueleto-ia', OCULTOS)).toBeNull();
    expect(conEntrada(screen.getByTestId('explicacion-semana'))).toBe(2);
    expect(textosAnunciados()).toEqual(['Preparando la explicación de tu semana', 'Explicación lista']);
  });
});

describe('Consejo del día', () => {
  const CONSEJO = { titulo: 'Bebe agua', consejo: 'Te faltan 3 vasos.', area: 'agua', accion: 'agua' };

  it('con carga larga: esqueleto, «Preparando tu consejo» a los 400 ms, consejo por partes y «Consejo listo»', async () => {
    jest.useFakeTimers();
    const r = await render(<TarjetaConsejoDelDia consejo={null} cargando fechaHoy={HOY} />);
    // Antes de 400 ms no se pinta el esqueleto (una carga rápida no parpadea).
    expect(screen.queryByTestId('esqueleto-ia', OCULTOS)).toBeNull();
    expect(textosAnunciados()).toEqual([]);
    await act(async () => jest.advanceTimersByTime(ESPERA_ANUNCIO_CONSEJO));
    expect(screen.getByTestId('consejo-del-dia-cargando').props['aria-busy']).toBe(true);
    expect(screen.getByTestId('esqueleto-ia', OCULTOS)).toBeTruthy();
    expect(textosAnunciados()).toEqual(['Preparando tu consejo']);
    await r.rerender(<TarjetaConsejoDelDia consejo={CONSEJO} cargando={false} fechaHoy={HOY} />);
    expect(screen.queryByTestId('esqueleto-ia', OCULTOS)).toBeNull();
    expect(conEntrada(screen.getByTestId('consejo-del-dia'))).toBe(2);
    expect(textosAnunciados()).toEqual(['Preparando tu consejo', 'Consejo listo']);
  });

  it('el consejo guardado que llega enseguida no se anuncia', async () => {
    jest.useFakeTimers();
    const r = await render(<TarjetaConsejoDelDia consejo={null} cargando fechaHoy={HOY} />);
    await act(async () => jest.advanceTimersByTime(ESPERA_ANUNCIO_CONSEJO - 50));
    expect(screen.queryByTestId('esqueleto-ia', OCULTOS)).toBeNull();
    await r.rerender(<TarjetaConsejoDelDia consejo={CONSEJO} cargando={false} fechaHoy={HOY} />);
    await act(async () => jest.advanceTimersByTime(ESPERA_ANUNCIO_CONSEJO * 2));
    expect(textosAnunciados()).toEqual([]);
    // Sin esqueleto visto, en cada visita el consejo aparece de una vez (sin entrada por partes).
    expect(conEntrada(screen.getByTestId('consejo-del-dia'))).toBe(0);
  });

  it('sin carga previa el consejo aparece sin entrada por partes', async () => {
    await render(<TarjetaConsejoDelDia consejo={CONSEJO} fechaHoy={HOY} />);
    expect(conEntrada(screen.getByTestId('consejo-del-dia'))).toBe(0);
  });
});
