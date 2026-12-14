/**
 * Spec 290: Físico sin cajas. Parte A: cifra principal, gráfica de línea, rangos, cifras, frase de ritmo
 * (CA-1 a CA-5) y barra fija «Anotar peso» (CA-9). Parte B: fotos (CA-6), historial en filas (CA-7),
 * perfil abajo con la hoja de objetivo (CA-8) y sin cajas ni números sueltos (CA-10).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import GraficaPeso, { fraseRitmo, textoResumenPeso } from '../src/components/cambioFisico/GraficaPeso';
import CambioFisicoView from '../src/components/CambioFisicoView';
import { TOKENS } from '../src/theme/tokens';
import { formatearKg } from '../src/utils/progresoEjercicio';
import { seriePeso, resumenPeso } from '../src/utils/evolucionPeso';
import { serieTendencia, sumarDias } from '../src/utils/tendenciaPeso';
import { ALTO_BARRA_ACCION_FIJA, altoBarraPestanas } from '../src/utils/barraPestanas';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as gemini from '../src/services/gemini';
import * as alertUtils from '../src/utils/alertUtils';
import { STORAGE_KEY_PERFIL, cargarPerfilUsuario } from '../src/services/storage';
import { etiquetaFechaConAnioSiOtro } from '../src/utils/etiquetasFecha';
import { RETARDO_TRAS_ALERTA_MS } from '../src/utils/textosIA';
import { obtenerFechaLocal } from '../src/utils/dateUtilsLocal';
import { releerClaveIA } from '../src/utils/useClaveIA';

const HOY = '2026-11-28';
const r = (fecha, pesoKg) => ({ id: fecha, fecha, pesoKg, creadoEn: 1 });
const estilo = (nodo) => StyleSheet.flatten(nodo.props.style) || {};
// 21 días hasta hoy bajando 0,1 kg al día.
const BAJANDO = Array.from({ length: 21 }, (_, i) => r(sumarDias('2026-11-08', i), 80 - i * 0.1));
const TENDENCIA_FINAL = () => {
  const s = serieTendencia(seriePeso(BAJANDO, { dias: 0, hoy: HOY }));
  return formatearKg(s[s.length - 1].tendenciaKg);
};

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('CA-1: cifra principal', () => {
  // Spec 306 (CA-7): la cifra es el último peso con «Hoy» o la fecha; la tendencia va en la línea de debajo.
  test('con 2 o más pesos: último peso en «kg» con «Hoy» y la línea de tendencia debajo', async () => {
    await render(<GraficaPeso registros={BAJANDO} hoy={HOY} />);
    const heroe = screen.getByTestId('hero-fisico');
    expect(heroe.props.accessibilityLabel).toBe('78 kg, Hoy');
    expect(screen.getByTestId('linea-tendencia').props.children).toMatch(new RegExp(`^Tendencia: ${TENDENCIA_FINAL()} kg`));
    expect(TENDENCIA_FINAL()).toMatch(/^\d+,\d$/);
  });

  test('si el último peso no es de hoy: «{peso} kg, {fecha corta}»', async () => {
    await render(<GraficaPeso registros={[r('2026-11-10', 80), r('2026-11-16', 79.6)]} hoy={HOY} />);
    expect(screen.getByTestId('hero-fisico').props.accessibilityLabel).toBe('79,6 kg, 16 nov');
  });

  test('de otro año, la fecha corta lleva el año', async () => {
    await render(<GraficaPeso registros={[r('2025-12-20', 80), r('2025-12-30', 79.6)]} hoy="2026-01-15" />);
    expect(screen.getByTestId('hero-fisico').props.accessibilityLabel).toBe('79,6 kg, 30 dic 2025');
  });

  test('con 1 peso: ese peso en «kg» y pide otro día; sin gráfica, cifras ni rangos', async () => {
    await render(<GraficaPeso registros={[r('2026-11-27', 78.4)]} hoy={HOY} />);
    expect(screen.getByTestId('hero-fisico').props.accessibilityLabel).toBe('78,4 kg, Anota otro día para ver tu tendencia');
    expect(screen.queryByRole('image')).toBeNull();
    expect(screen.queryByLabelText('Rango de la gráfica de peso')).toBeNull();
    expect(screen.queryByText('Cambio')).toBeNull();
  });

  test('sin pesos no hay cifra', async () => {
    await render(<GraficaPeso registros={[]} hoy={HOY} />);
    expect(screen.queryByTestId('hero-fisico')).toBeNull();
  });

  test('rango con menos de 2 puntos e historial con 2 o más: cifra, rangos y aviso en lugar de gráfica y cifras', async () => {
    await render(<GraficaPeso registros={[r('2026-08-01', 81), r('2026-11-27', 78.4)]} hoy={HOY} />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Últimos 30 días' }));
    expect(screen.getByTestId('hero-fisico')).toBeTruthy();
    expect(screen.getByText('Pocos pesos en este periodo. Elige un periodo más largo.')).toBeTruthy();
    expect(screen.queryByRole('image')).toBeNull();
    expect(screen.queryByText('Mínimo')).toBeNull();
    expect(screen.getAllByRole('radio')).toHaveLength(4);
  });
});

describe('CA-2: gráfica de línea SVG', () => {
  test('dos líneas (real y tendencia) y un punto final, sin barras; un solo nombre accesible', async () => {
    const tres = [r('2026-09-15', 80.1), r('2026-11-10', 79), r('2026-11-27', 78.4)];
    await render(<GraficaPeso registros={tres} hoy={HOY} />);
    const oculto = { includeHiddenElements: true };
    expect(screen.getByTestId('linea-peso-real', oculto)).toBeTruthy();
    expect(screen.getByTestId('linea-peso-tendencia', oculto)).toBeTruthy();
    expect(screen.getByTestId('punto-peso-final', oculto)).toBeTruthy();
    expect(screen.queryAllByTestId(/^(barra|tendencia)-peso-/, oculto)).toHaveLength(0);
    const imagenes = screen.getAllByRole('image');
    expect(imagenes).toHaveLength(1);
    const resumen = textoResumenPeso(resumenPeso(seriePeso(tres, { dias: 90, hoy: HOY })), 'en los últimos 90 días');
    expect(imagenes[0].props.accessibilityLabel.startsWith(resumen)).toBe(true);
    expect(screen.getByTestId('grafica-peso').props.accessible).toBe(true);
  });
});

describe('CA-3: rangos como texto', () => {
  test('radiogroup con radios; el elegido sin fondo y con raya de 2 px en accent; periodo dd/mm — dd/mm', async () => {
    await render(<GraficaPeso registros={BAJANDO} hoy={HOY} />);
    expect(screen.getByLabelText('Rango de la gráfica de peso').props.accessibilityRole).toBe('radiogroup');
    const elegido = screen.getByRole('radio', { name: 'Últimos 90 días' });
    expect(elegido).toBeChecked();
    expect(estilo(elegido).backgroundColor).toBeUndefined();
    const indicador = within(elegido).getByTestId('indicador-rango');
    expect(estilo(indicador).height).toBe(2);
    expect(estilo(indicador).backgroundColor).toBe(TOKENS.colors.accent);
    expect(screen.getAllByTestId('indicador-rango')).toHaveLength(1);
    // Spec 306 (CA-7): las fechas de inicio y fin van bajo la gráfica, cada una en su texto.
    expect(screen.getByText('08/11')).toBeTruthy();
    expect(screen.getByText('28/11')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Últimos 30 días' }));
    expect(screen.getByRole('radio', { name: 'Últimos 30 días' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Últimos 90 días' })).not.toBeChecked();
  });
});

describe('CA-4: tres columnas', () => {
  test('Cambio, Mínimo y Máximo sin fondo ni borde, agrupadas; sin «Actual»', async () => {
    await render(<GraficaPeso registros={[r('2026-09-15', 80.1), r('2026-11-10', 79), r('2026-11-27', 78.4)]} hoy={HOY} />);
    ['Cambio', 'Mínimo', 'Máximo'].forEach((t) => expect(screen.getByText(t)).toBeTruthy());
    expect(screen.queryByText('Actual')).toBeNull();
    const celdas = [
      screen.getByLabelText('Cambio: 1,7 kilos menos'),
      screen.getByLabelText('Mínimo: 78,4 kilos'),
      screen.getByLabelText('Máximo: 80,1 kilos'),
    ];
    celdas.forEach((c) => {
      expect(c.props.accessible).toBe(true);
      expect(estilo(c).backgroundColor).toBeUndefined();
      expect(estilo(c).borderWidth).toBeUndefined();
    });
  });
});

describe('CA-5: frase de ritmo', () => {
  test('fraseRitmo: casos exactos', () => {
    expect(fraseRitmo(-0.4, '')).toBe('Bajas 0,4 kg por semana.');
    expect(fraseRitmo(0.4, '')).toBe('Subes 0,4 kg por semana.');
    expect(fraseRitmo(0, '')).toBe('Te mantienes estable.');
    expect(fraseRitmo(0.001, '')).toBe('Te mantienes estable.');
    expect(fraseRitmo(null, '')).toBe('');
    expect(fraseRitmo(-0.4, 'A este ritmo llegas a 76 kg hacia el 12 ene 2027')).toBe(
      'Bajas 0,4 kg por semana. A este ritmo llegas a 76 kg hacia el 12 ene 2027.'
    );
  });

  test('un solo Text con borde izquierdo de 2 px en borderStrong y la ayuda debajo', async () => {
    await render(<GraficaPeso registros={BAJANDO} hoy={HOY} pesoObjetivo={76} />);
    const frase = screen.getByTestId('frase-ritmo');
    expect(frase.props.children).toMatch(/^Bajas .* kg por semana en los últimos \d+ días\. A este ritmo llegas a 76 kg hacia el .*\.$/);
    expect(estilo(frase).borderLeftWidth).toBe(TOKENS.borders.widthFocus);
    expect(estilo(frase).borderLeftColor).toBe(TOKENS.colors.borderStrong);
    expect(screen.getByText('Tu peso sin los altibajos de cada día: cambia poco a poco.')).toBeTruthy();
  });

  test('con estado «estable» no se repite «Tu peso está estable»', async () => {
    const plano = Array.from({ length: 21 }, (_, i) => r(sumarDias('2026-11-08', i), 80));
    await render(<GraficaPeso registros={plano} hoy={HOY} pesoObjetivo={76} />);
    expect(screen.getByTestId('frase-ritmo').props.children).toBe('Te mantienes estable.');
    expect(screen.queryByText(/Tu peso está estable/)).toBeNull();
  });

  test('peso viejo (> 21 días): solo el aviso, sin ritmo', async () => {
    await render(<GraficaPeso registros={[r('2026-09-01', 80), r('2026-09-10', 79.5), r('2026-09-20', 79)]} hoy={HOY} pesoObjetivo={76} />);
    expect(screen.getByTestId('frase-ritmo').props.children).toBe(
      'Tu último peso es de hace 69 días. Anota uno nuevo para ver tu ritmo.'
    );
    expect(screen.queryByText(/kg por semana/)).toBeNull();
  });
});

describe('CA-9: barra fija «Anotar peso»', () => {
  const montar = async (registros = []) => {
    await render(
      <CambioFisicoView cambiosExternos={registros} onCambioFisicoActualizado={jest.fn()} onPerfilActualizado={jest.fn()} />
    );
    await act(async () => {});
  };

  test('la barra lleva el único primario, con la etiqueta de siempre, y abre el modal de peso', async () => {
    await montar(BAJANDO);
    const barra = screen.getByTestId('barra-anotar-peso');
    const boton = within(barra).getByRole('button', { name: 'Anotar peso sin fotos' });
    expect(screen.getAllByRole('button', { name: 'Anotar peso sin fotos' })).toHaveLength(1);
    expect(boton).toHaveStyle({
      backgroundColor: TOKENS.colors.maqueta.areas.fisico.acento,
      minHeight: TOKENS.maqueta.botones.altoPrimario,
      borderRadius: TOKENS.maqueta.botones.radio,
    });
    expect(within(boton).getByText('Anotar peso')).toHaveStyle({ color: TOKENS.colors.maqueta.tintaSobreAcento });
    await fireEvent.press(boton);
    expect(screen.getByLabelText('Peso en kilogramos')).toBeTruthy();
  });

  test('la lista deja abajo el hueco de las pestañas y de la barra', async () => {
    await montar(BAJANDO);
    const contenido = StyleSheet.flatten(screen.getByTestId('lista-fisico').props.contentContainerStyle);
    expect(contenido.paddingBottom).toBe(altoBarraPestanas(34) + ALTO_BARRA_ACCION_FIJA + TOKENS.spacing.md);
  });

  test('el vacío tiene una sola forma de anotar peso, dentro de la guía', async () => {
    await montar([]);
    expect(screen.getByText('Anota tu peso o haz fotos para seguir tu cambio.')).toBeTruthy();
    expect(within(screen.getByTestId('guia-vacio-fisico')).getByRole('button', { name: 'Anotar peso sin fotos' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Anotar peso sin fotos' })).toHaveLength(1);
    expect(screen.queryByTestId('barra-anotar-peso')).toBeNull();
  });
});

// ---------------------------------------------------------------- Parte B
const PERFIL = {
  nombre: 'Prueba',
  sexo: 'Hombre',
  fechaNacimiento: '1996-05-10',
  alturaCm: 178,
  pesoKgBase: 80,
  fechaInicioEntreno: '2024-02-01',
  objetivo: 'Recomposición',
  onboardingCompletado: true,
};
const HOY_REAL = obtenerFechaLocal();
const chequeo = (id, fecha, extra = {}) => ({
  id,
  fecha,
  hora12h: '08:00',
  momentoDia: 'En ayunas',
  pesoKg: 80,
  urisFotos: [`file:///${id}-a.jpg`, `file:///${id}-b.jpg`],
  cantidadFotos: 2,
  resumenSimple: `Resumen ${id}.`,
  veredicto: 7,
  puntosClave: [],
  comparacionAnterior: null,
  ...extra,
});
const pesoSolo = (id, fecha, pesoKg) => ({ id, fecha, hora12h: '07:40', momentoDia: 'Mañana', pesoKg, soloPeso: true, urisFotos: [], cantidadFotos: 0 });

const montarVista = async (registros, props = {}) => {
  await render(
    <CambioFisicoView
      cambiosExternos={registros}
      perfilExterno={PERFIL}
      perfilUsuario={PERFIL}
      onCambioFisicoActualizado={jest.fn()}
      onPerfilActualizado={jest.fn()}
      {...props}
    />
  );
  await act(async () => {});
};

describe('CA-6: fotos', () => {
  afterEach(() => jest.restoreAllMocks());

  test('«Nuevas» y una miniatura por chequeo con fotos, como mucho 8 y del más nuevo al más viejo', async () => {
    const diez = Array.from({ length: 10 }, (_, i) => chequeo(`c${i}`, sumarDias(HOY_REAL, -i)));
    await montarVista([...diez, pesoSolo('p', sumarDias(HOY_REAL, -20), 81)]);
    expect(screen.getByRole('header', { name: 'Fotos' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Nuevas fotos de progreso' })).toBeTruthy();
    const miniaturas = screen.getAllByLabelText(/^Fotos del /);
    expect(miniaturas).toHaveLength(8);
    expect(miniaturas[0].props.accessibilityLabel).toBe(
      `Fotos del ${etiquetaFechaConAnioSiOtro(HOY_REAL, HOY_REAL, { conDiaSemana: false })}`
    );
    expect(miniaturas[7].props.accessibilityLabel).toBe(
      `Fotos del ${etiquetaFechaConAnioSiOtro(sumarDias(HOY_REAL, -7), HOY_REAL, { conDiaSemana: false })}`
    );
    // Sin fotos elegidas no hay contador ni título viejo.
    expect(screen.queryByText(/\/10 fotos/)).toBeNull();
    expect(screen.queryByText('Elige de 1 a 10 fotos')).toBeNull();
  });

  test('en nativo «Nuevas» pregunta Cámara o Galería; en la web abre la galería', async () => {
    const alerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
    await montarVista([]);
    await fireEvent.press(screen.getByRole('button', { name: 'Nuevas fotos de progreso' }));
    expect(alerta).toHaveBeenCalledWith('Nuevas fotos', '', expect.any(Array));
    expect(alerta.mock.calls[0][2].map((b) => b.text)).toEqual(['Cámara', 'Galería', 'Cancelar']);
    await screen.unmount();

    alerta.mockClear();
    jest.replaceProperty(Platform, 'OS', 'web');
    const galeria = jest.spyOn(ImagePicker, 'launchImageLibraryAsync').mockResolvedValue({ canceled: true });
    await montarVista([]);
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Nuevas fotos de progreso' }));
    });
    expect(alerta).not.toHaveBeenCalled();
    expect(galeria).toHaveBeenCalledTimes(1);
  });

  test('con 10 fotos elegidas «Nuevas» queda deshabilitada y se ve el contador', async () => {
    const assets = Array.from({ length: 10 }, (_, i) => ({ uri: `file:///n${i}.jpg`, base64: 'QUJD', width: 10, height: 10 }));
    jest.spyOn(ImagePicker, 'launchImageLibraryAsync').mockResolvedValue({ canceled: false, assets });
    jest.replaceProperty(Platform, 'OS', 'web');
    await montarVista([]);
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Nuevas fotos de progreso' }));
    });
    const nuevas = screen.getByRole('button', { name: 'Nuevas fotos de progreso' });
    expect(nuevas).toBeDisabled();
    expect(screen.getByText('10/10 fotos')).toBeTruthy();
  });

  test('«Comparar» solo con 2 o más chequeos y con clave; llama a la misma comparación que la fila', async () => {
    const compara = jest.spyOn(gemini, 'compararCambioFisicoConGemini').mockImplementation(() => new Promise(() => {}));
    // Sin clave: no hay «Comparar» en la sección.
    await montarVista([chequeo('b', HOY_REAL), chequeo('a', sumarDias(HOY_REAL, -3))]);
    expect(screen.queryByRole('button', { name: /^Comparar las fotos/ })).toBeNull();
    await screen.unmount();

    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('clave-de-prueba-1234567890');
    await act(async () => releerClaveIA());
    // Con clave y un solo chequeo (el peso suelto no cuenta): tampoco.
    await montarVista([chequeo('b', HOY_REAL), pesoSolo('p', sumarDias(HOY_REAL, -1), 80)]);
    expect(screen.queryByRole('button', { name: /^Comparar las fotos/ })).toBeNull();
    await screen.unmount();

    await montarVista([chequeo('b', HOY_REAL), pesoSolo('p', sumarDias(HOY_REAL, -1), 80), chequeo('a', sumarDias(HOY_REAL, -3))]);
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Comparar las fotos más recientes con las anteriores' }));
    });
    expect(compara).toHaveBeenCalledTimes(1);
    expect(compara).toHaveBeenCalledWith(
      expect.objectContaining({
        registroActual: expect.objectContaining({ id: 'b' }),
        registroAnterior: expect.objectContaining({ id: 'a' }),
      })
    );
  });
});

describe('CA-7: historial en filas', () => {
  const LISTA = [
    pesoSolo('p2', HOY_REAL, 79.6),
    chequeo('c2', HOY_REAL, { pesoKg: 80.1, veredicto: 7, resumenSimple: 'Más definición en hombros.' }),
    chequeo('c1', sumarDias(HOY_REAL, -5), { pesoKg: 81, veredicto: 6 }),
  ];

  test('sin Tarjeta ni ítems de fecha; la fecha solo en la primera fila de cada día', async () => {
    await montarVista(LISTA);
    const lista = screen.getByTestId('lista-fisico');
    expect(lista.props.data.some((i) => i.tipo === 'fecha')).toBe(false);
    expect(lista.props.data.map((i) => [i.id, i.primeroDelDia])).toEqual([
      ['p2', true],
      ['c2', false],
      ['c1', true],
    ]);
    expect(screen.getAllByLabelText(etiquetaFechaConAnioSiOtro(HOY_REAL, HOY_REAL))).toHaveLength(1);
    expect(screen.getAllByLabelText(etiquetaFechaConAnioSiOtro(sumarDias(HOY_REAL, -5), HOY_REAL))).toHaveLength(1);
    expect(screen.getByRole('header', { name: 'Historial, 3 registros' })).toBeTruthy();
  });

  test('peso suelto: «79,6 kg», «Peso · hora · momento» y borrar con su etiqueta', async () => {
    await montarVista(LISTA);
    expect(within(screen.getByLabelText('Peso: 79,6 kilogramos')).getByText('79,6 kg')).toBeTruthy();
    expect(screen.getByText('Peso · 07:40 · Mañana')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Borrar peso de 79,6 kg' })).toBeTruthy();
  });

  test('chequeo: rol button con aria-expanded; al tocar abre el detalle y al volver a tocar lo cierra', async () => {
    await montarVista(LISTA);
    const fila = () => screen.getByRole('button', { name: /, 80,1 kg, 2 fotos, nota 7 de 10$/ });
    expect(screen.getByText('80,1 kg · 2 fotos')).toBeTruthy();
    expect(screen.getByText('Más definición en hombros.').props.numberOfLines).toBe(2);
    expect(fila().props.accessibilityState?.expanded).toBe(false);
    expect(screen.queryByText('Resumen general')).toBeNull();
    await fireEvent.press(fila());
    expect(fila().props.accessibilityState?.expanded).toBe(true);
    expect(screen.getByText('Resumen general')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Borrar chequeo del / })).toBeTruthy();
    await fireEvent.press(fila());
    expect(fila().props.accessibilityState?.expanded).toBe(false);
    expect(screen.queryByText('Resumen general')).toBeNull();
  });
});

describe('CA-8: perfil abajo y hoja de objetivo', () => {
  afterEach(() => jest.restoreAllMocks());

  test('«Tu perfil» y los chips desaparecen; «Perfil» al final con sus filas', async () => {
    const editar = jest.fn();
    await montarVista([], { onAbrirEdicionPerfil: editar });
    expect(screen.queryByText('Tu perfil')).toBeNull();
    const lista = screen.getByTestId('lista-fisico');
    expect(lista.props.ListFooterComponent).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Objetivo, Perder grasa y ganar músculo' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Meta de peso, Sin meta' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Estatura, 178 cm' }));
    await fireEvent.press(screen.getByRole('button', { name: /^Edad y experiencia, \d+ años · \d+ años?$/ }));
    expect(editar).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('button', { name: 'Completar perfil' })).toBeNull();
  });

  test('sin perfil real: «Sin elegir», ninguna opción marcada y «Completar perfil» en lugar de Estatura y Edad', async () => {
    const completar = jest.fn();
    const sinPerfil = { objetivo: 'Mantenimiento', onboardingSaltado: true, onboardingCompletado: false };
    await montarVista([], { perfilExterno: sinPerfil, perfilUsuario: sinPerfil, onCompletarPerfil: completar });
    expect(screen.queryByText('Estatura')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Completar perfil' }));
    expect(completar).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Objetivo, Sin elegir' }));
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(4);
    radios.forEach((radio) => expect(radio).not.toBeChecked());
  });

  test('la hoja marca el objetivo activo, se cierra al elegir y aplica `cambiarObjetivo` después', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify(PERFIL));
    await montarVista([]);
    await fireEvent.press(screen.getByRole('button', { name: 'Objetivo, Perder grasa y ganar músculo' }));
    expect(screen.getByLabelText('Objetivo').props.accessibilityRole).toBe('radiogroup');
    expect(screen.getByRole('radio', { name: 'Perder grasa y ganar músculo' })).toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: 'Ganar músculo' }));
    // La hoja ya se cerró y el cambio aún no se aplicó.
    expect(screen.queryByRole('radio')).toBeNull();
    expect((await cargarPerfilUsuario()).objetivo).toBe('Recomposición');
    await act(async () => {
      await new Promise((resolver) => setTimeout(resolver, RETARDO_TRAS_ALERTA_MS + 10));
    });
    expect((await cargarPerfilUsuario()).objetivo).toBe('Volumen');
  });

  test('la fila «Meta de peso» abre el modal y la meta guardada llega a la fila y a la gráfica', async () => {
    await montarVista(BAJANDO.map((x) => ({ ...x, soloPeso: true, urisFotos: [] })));
    await fireEvent.press(screen.getByRole('button', { name: 'Meta de peso, Sin meta' }));
    await fireEvent.changeText(screen.getByLabelText('Meta de peso en kilogramos'), '76');
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Guardar meta de peso' }));
    });
    expect(screen.getByRole('button', { name: 'Meta de peso, 76 kg' })).toBeTruthy();
  });
});

describe('CA-10: sin cajas ni números sueltos', () => {
  const RAIZ = path.resolve('src', 'components', 'cambioFisico');
  const ARCHIVOS = ['renderCabeceraLista.js', 'renderizarTarjetaCambio.js', 'GraficaPeso.jsx'];
  const leer = (archivo) => fs.readFileSync(path.join(RAIZ, archivo), 'utf8');
  const MEDIDA = /^(margin|padding|width|height|minWidth|minHeight|maxWidth|maxHeight|top|right|bottom|left|gap|rowGap|columnGap|borderRadius|borderWidth|borderLeftWidth|borderTopWidth|borderBottomWidth|lineHeight|fontSize)\w*$/;

  // Propiedades de un bloque de estilo con un número escrito a mano o un color hex.
  const sueltos = (bloque) =>
    [...bloque.matchAll(/(\w+):\s*(-?\d[\d.]*|'#[0-9a-fA-F]+')/g)]
      .filter(([, prop, valor]) => valor.startsWith("'#") || (MEDIDA.test(prop) && Number(valor) !== 0))
      .map(([texto]) => texto);

  // Bloque `clave: { … }` (sin llaves anidadas) de un archivo de estilos.
  const bloqueDe = (fuente, clave) => fuente.match(new RegExp(`\\n\\s*${clave}: \\{([^{}]*)\\}`))?.[1] ?? '';

  test.each(ARCHIVOS)('%s no importa ni pinta Tarjeta', (archivo) => {
    const fuente = leer(archivo);
    expect(fuente).not.toMatch(/import[^;]*\bTarjeta\b[^;]*from/);
    expect(fuente).not.toMatch(/<Tarjeta\b/);
  });

  test.each(ARCHIVOS)('%s no tiene estilos en línea con números ni hex', (archivo) => {
    const fuente = leer(archivo);
    expect(fuente.match(/style=\{\{[^}]*\}\}/g) ?? []).toEqual([]);
    expect(fuente).not.toMatch(/#[0-9a-fA-F]{3,8}\b'/);
  });

  test('los estilos que usan la cabecera y las filas salen de tokens', () => {
    const estilos = ['estilosParte1.js', 'estilosParte2.js', 'estilosParte3.js'].map(leer).join('\n');
    const claves = new Set(
      ARCHIVOS.slice(0, 2).flatMap((a) => [...leer(a).matchAll(/styles\.(\w+)/g)].map((m) => m[1]))
    );
    const malos = [...claves].flatMap((clave) => {
      const bloque = bloqueDe(estilos, clave);
      expect(bloque).not.toBe('');
      return sueltos(bloque).map((s) => `${clave} → ${s}`);
    });
    expect(malos).toEqual([]);
  });

  test('GraficaPeso: su StyleSheet sale de tokens', () => {
    const fuente = leer('GraficaPeso.jsx');
    const hoja = fuente.slice(fuente.indexOf('StyleSheet.create('));
    expect(sueltos(hoja)).toEqual([]);
  });
});
