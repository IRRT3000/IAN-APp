/**
 * Spec 275, etapa 275a: la regla única para el objetivo (CA-1), la prop que calcula Entrenos (CA-2), la tarjeta
 * «La última vez» (CA-4 y CA-8), «M:SS» en segundos (CA-9, funciones puras), «±5 s» (CA-10) y las fechas de la
 * gráfica bajo su punto (CA-11). Live Mode se sustituye por un doble que guarda sus props. Sin llamadas a Gemini.
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as alertas from '../src/utils/alertUtils';
import * as storage from '../src/services/storage';
import EntrenamientosView from '../src/components/EntrenamientosView';
import LiveModeModal from '../src/components/LiveModeModal';
import TarjetaUltimaSesion, { etiquetaRepetir } from '../src/components/entrenamientos/TarjetaUltimaSesion';
import { textosAjuste } from '../src/components/entrenamientos/BotonesAjusteSerie';
import GraficaEjercicio from '../src/components/entrenamientos/GraficaEjercicio';
import { STORAGE_KEY_RUTINAS } from '../src/services/rutinas';
import { decidirProgresion, objetivoDesdeProgresion } from '../src/utils/progresionSugerida';
import { minutosEnCurso, segundosDesdeMinutos } from '../src/utils/entradaNumerica';

jest.mock('../src/components/LiveModeModal', () => {
  const doble = jest.fn(() => null);
  return { __esModule: true, default: doble, textoGuardadoRutina: () => '' };
});
jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);

const ADULTO = { onboardingCompletado: true, fechaNacimiento: '1995-05-05' };
let n = 0;
const reg = (fecha, series, ejercicio = 'Press banca', implemento = 'Barra') => ({
  id: `r${(n += 1)}`,
  ejercicio,
  fecha,
  grupoMuscular: 'Pecho',
  implemento,
  creadoEn: n,
  series: series.length,
  seriesDetalle: series.map(([peso, repeticiones], i) => ({ serie: i + 1, peso, repeticiones })),
});
const x3 = (peso, reps = 8) => [[peso, reps], [peso, reps], [peso, reps]];
const vaciar = () =>
  act(async () => {
    for (let i = 0; i < 25; i += 1) await Promise.resolve();
  });

let espiaAlerta;
beforeEach(async () => {
  await AsyncStorage.clear();
  espiaAlerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
});
afterEach(() => {
  espiaAlerta.mockRestore();
});

describe('CA-1: objetivoDesdeProgresion', () => {
  const ULTIMA = { fecha: '2026-11-29' };
  const decision = (tipo, extra = {}) => ({
    tipo,
    modo: 'carga',
    basadaEn: '2026-11-29',
    series: [
      { peso: 70, repeticiones: 9 },
      { peso: 70, repeticiones: 8 },
    ],
    motivo: { codigo: 'ultimaCompletada', soloPrimera: true },
    ...extra,
  });

  it('undefined sin decisión, con pocos datos o con otra última sesión', () => {
    expect(objetivoDesdeProgresion(null, ULTIMA)).toBeUndefined();
    expect(objetivoDesdeProgresion(decision('pocosDatos', { series: [] }), ULTIMA)).toBeUndefined();
    expect(objetivoDesdeProgresion(decision('subirReps', { basadaEn: '2026-11-20' }), ULTIMA)).toBeUndefined();
    expect(objetivoDesdeProgresion(decision('subirReps'), null)).toBeUndefined();
  });

  it('null con repetir', () => {
    expect(objetivoDesdeProgresion(decision('repetir'), ULTIMA)).toBeNull();
  });

  it('subirPeso → peso, subirReps → reps, descarga → descarga, con las series y el porqué', () => {
    const d = decision('subirReps');
    const r = objetivoDesdeProgresion(d, ULTIMA);
    expect(r).toEqual({
      tipo: 'reps',
      series: [
        { peso: 70, repeticiones: 9 },
        { peso: 70, repeticiones: 8 },
      ],
      explicacion: 'Completaste todas las series la última vez.',
    });
    expect(r.series[0]).not.toBe(d.series[0]);
    expect(objetivoDesdeProgresion(decision('subirPeso', { motivo: { codigo: 'dosCompletadas' } }), ULTIMA)).toMatchObject({
      tipo: 'peso',
      explicacion: 'Completaste todas las series en tus 2 últimas sesiones.',
    });
    expect(objetivoDesdeProgresion(decision('descarga', { motivo: { codigo: 'estancamiento' } }), ULTIMA)).toMatchObject({
      tipo: 'descarga',
      explicacion: 'Llevas 3 sesiones sin superar tu mejor marca.',
    });
  });

  it('series de tiempo sin `segundos` y sin mutar la decisión', () => {
    const d = decision('subirReps', { modo: 'tiempo', series: [{ peso: 0, repeticiones: 35, segundos: true }] });
    const copia = JSON.parse(JSON.stringify(d));
    expect(objetivoDesdeProgresion(d, ULTIMA).series).toEqual([{ peso: 0, repeticiones: 35 }]);
    expect(d).toEqual(copia);
  });
});

describe('CA-4 y CA-8: TarjetaUltimaSesion', () => {
  const HOY = storage.obtenerFechaLocal();
  const sesion = (fecha, k = 3) => ({ fecha, series: x3(70).slice(0, k).map(([peso, repeticiones]) => ({ peso, repeticiones })) });

  it('con la sesión de hoy dice «hoy» en el título y en «Repetir»', async () => {
    await render(<TarjetaUltimaSesion ultimaSesion={sesion(HOY)} onRepetir={() => {}} />);
    expect(screen.getByText('La última vez · hoy')).toBeTruthy();
    expect(etiquetaRepetir(sesion(HOY))).toBe('Repetir las 3 series de hoy');
    expect(etiquetaRepetir(sesion(HOY, 1))).toBe('Repetir la serie de hoy');
  });

  it('con otra fecha, igual que antes', () => {
    expect(etiquetaRepetir(sesion('2020-01-02'))).toMatch(/^Repetir las 3 series del /);
    expect(etiquetaRepetir(sesion('2020-01-02'))).not.toMatch(/hoy/);
  });

  it('usa `objetivo.explicacion` si existe; si no, la de la Spec 083', async () => {
    const objetivo = { tipo: 'reps', series: [{ peso: 70, repeticiones: 9 }], explicacion: 'Completaste todas las series la última vez.' };
    const { rerender } = await render(<TarjetaUltimaSesion ultimaSesion={sesion('2020-01-02')} objetivo={objetivo} />);
    expect(screen.getByText('Completaste todas las series la última vez.')).toBeTruthy();
    const { explicacion, ...sinExplicacion } = objetivo;
    expect(explicacion).toBeTruthy();
    await rerender(<TarjetaUltimaSesion ultimaSesion={sesion('2020-01-02')} objetivo={sinExplicacion} />);
    expect(screen.getByText('Una repetición más que la última vez')).toBeTruthy();
  });
});

describe('CA-9: segundosDesdeMinutos y minutosEnCurso', () => {
  it('estricta', () => {
    expect(segundosDesdeMinutos('1:30')).toBe('90');
    expect(segundosDesdeMinutos('0:45')).toBe('45');
    expect(segundosDesdeMinutos(' 2:00 ')).toBe('120');
    for (const t of ['1:75', ':30', '1:3', '1:', '90', '0:00', '']) expect(segundosDesdeMinutos(t)).toBeNull();
  });

  it('al cerrar acepta cero o un dígito tras «:»', () => {
    const cerrar = (t) => segundosDesdeMinutos(t, { alCerrar: true });
    expect(cerrar('1:')).toBe('60');
    expect(cerrar('1:3')).toBe('63');
    expect(cerrar('0:5')).toBe('5');
    expect(cerrar('1:30')).toBe('90');
    for (const t of ['0:', '0:0', ':30', '1:75']) expect(cerrar(t)).toBeNull();
  });

  it('minutosEnCurso', () => {
    for (const t of ['1:', '12:', '1:3']) expect(minutosEnCurso(t)).toBe(true);
    for (const t of ['1:7', ':3', '1:30', '1']) expect(minutosEnCurso(t)).toBe(false);
  });
});

describe('CA-10: textosAjuste', () => {
  it('sin segundos, igual que antes', () => {
    expect(textosAjuste('repeticiones', 2)).toEqual({
      menos: { texto: '−1\u00A0rep', etiqueta: '−1\u00A0rep: restar a la serie 2' },
      mas: { texto: '+1\u00A0rep', etiqueta: '+1\u00A0rep: sumar a la serie 2' },
    });
    expect(textosAjuste('peso', 1, { segundos: true }).mas.texto).toBe('+2,5\u00A0kg');
  });

  it('con segundos, «±5 s»', () => {
    expect(textosAjuste('repeticiones', 3, { segundos: true })).toEqual({
      menos: { texto: '−5\u00A0s', etiqueta: '−5\u00A0s: restar a la serie 3' },
      mas: { texto: '+5\u00A0s', etiqueta: '+5\u00A0s: sumar a la serie 3' },
    });
  });
});

describe('CA-11: fechas de la gráfica bajo su punto', () => {
  const puntosDe = (k) =>
    Array.from({ length: k }, (_, i) => {
      const d = new Date(2026, 0, 1 + i * 3);
      return { fecha: storage.obtenerFechaLocal(d), valor: 60 + i, esRecord: i === k - 1, agrupado: null };
    });
  const oculto = (id) => screen.getByTestId(id, { includeHiddenElements: true });
  const estiloPlano = (nodo) => Object.assign({}, ...[nodo.props.style].flat(Infinity).filter(Boolean));
  const montar = async (puntos, ancho) => {
    await render(<GraficaEjercicio puntos={puntos} metrica="pesoMaximo" resumen="R" hoy="2026-12-03" />);
    await fireEvent(screen.getByTestId('grafica-ejercicio-bloque'), 'layout', { nativeEvent: { layout: { width: ancho } } });
  };

  it('con 4 puntos a 412 px, el centro de cada fecha coincide con su punto', async () => {
    const puntos = puntosDe(4);
    await montar(puntos, 412);
    for (const p of puntos) {
      const e = estiloPlano(oculto(`fecha-eje-${p.fecha}`));
      const cx = oculto(`punto-${p.fecha}`).props.cx;
      expect(e.textAlign).toBe('center');
      expect(Math.abs(e.left + e.width / 2 - cx)).toBeLessThanOrEqual(1);
    }
  });

  it('con muchos puntos, la primera y la última no se salen del borde', async () => {
    const puntos = puntosDe(30);
    await montar(puntos, 320);
    const anchoFilas = estiloPlano(oculto(`fecha-eje-${puntos[0].fecha}`).parent).width;
    const primera = estiloPlano(oculto(`fecha-eje-${puntos[0].fecha}`));
    const ultima = estiloPlano(oculto(`fecha-eje-${puntos[29].fecha}`));
    expect(primera.left).toBeGreaterThanOrEqual(0);
    expect(ultima.left).toBeGreaterThanOrEqual(0);
    expect(ultima.left + ultima.width).toBeLessThanOrEqual(anchoFilas + 1e-6);
  });
});

describe('CA-2: Entrenos pasa `objetivoProgresion` a Live Mode', () => {
  const haceDias = (d) => {
    const f = new Date();
    return storage.obtenerFechaLocal(new Date(f.getFullYear(), f.getMonth(), f.getDate() - d));
  };
  const RUTINA = {
    id: 'r1',
    nombre: 'Pecho',
    ejercicios: [{ ejercicio: 'Press banca', grupoMuscular: 'Pecho', implemento: 'Barra', series: 3, repeticiones: 8 }],
    creadoEn: 1,
    actualizadoEn: 1,
  };
  function Entrenos({ inicial }) {
    const [lista, setLista] = useState(inicial);
    return <EntrenamientosView entrenamientos={lista} onEntrenamientosActualizados={setLista} perfilUsuario={ADULTO} />;
  }
  const abrirLiveMode = async (lista) => {
    await AsyncStorage.setItem(storage.STORAGE_KEY, JSON.stringify(lista));
    await AsyncStorage.setItem(STORAGE_KEY_RUTINAS, JSON.stringify([RUTINA]));
    await render(<Entrenos inicial={lista} />);
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Rutinas: abrir la lista' }));
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Empezar rutina Pecho' }));
    await vaciar();
  };
  const propsLiveMode = () => LiveModeModal.mock.calls[LiveModeModal.mock.calls.length - 1][0];

  beforeEach(() => LiveModeModal.mockClear());

  it('con 4 sesiones de banca, el objetivo de la regla de la 271', async () => {
    const lista = [reg(haceDias(12), x3(60)), reg(haceDias(9), x3(62.5)), reg(haceDias(6), x3(65)), reg(haceDias(3), x3(70))];
    await abrirLiveMode(lista);
    expect(propsLiveMode().visible).toBe(true);
    expect(decidirProgresion({ entrenamientos: lista, nombre: 'Press banca', rutinas: [RUTINA], menor: false }).tipo).toBe('subirReps');
    expect(propsLiveMode().objetivoProgresion).toEqual({
      tipo: 'reps',
      series: [
        { peso: 70, repeticiones: 9 },
        { peso: 70, repeticiones: 8 },
        { peso: 70, repeticiones: 8 },
      ],
      explicacion: 'Completaste todas las series la última vez.',
    });
  });

  it('con 2 sesiones, undefined (la Spec 083 sigue)', async () => {
    await abrirLiveMode([reg(haceDias(6), x3(67.5)), reg(haceDias(3), x3(70))]);
    expect(propsLiveMode().visible).toBe(true);
    expect(propsLiveMode().objetivoProgresion).toBeUndefined();
  });
});
