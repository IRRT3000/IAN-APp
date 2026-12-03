/**
 * Spec 290: Físico sin cajas. Parte A: cifra principal, gráfica de línea, rangos, cifras, frase de ritmo
 * (CA-1 a CA-5) y barra fija «Anotar peso» (CA-9).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import GraficaPeso, { fraseRitmo, textoResumenPeso } from '../src/components/cambioFisico/GraficaPeso';
import CambioFisicoView from '../src/components/CambioFisicoView';
import { TOKENS } from '../src/theme/tokens';
import { formatearKg } from '../src/utils/progresoEjercicio';
import { seriePeso, resumenPeso } from '../src/utils/evolucionPeso';
import { serieTendencia, sumarDias } from '../src/utils/tendenciaPeso';
import { ALTO_BARRA_ACCION_FIJA, altoBarraPestanas } from '../src/utils/barraPestanas';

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
  test('con 2 o más pesos: tendencia con «kg de tendencia» y «Hoy pesaste X kg»', async () => {
    await render(<GraficaPeso registros={BAJANDO} hoy={HOY} />);
    const heroe = screen.getByTestId('hero-fisico');
    expect(heroe.props.accessibilityLabel).toBe(`${TENDENCIA_FINAL()} kg de tendencia, Hoy pesaste 78 kg`);
    expect(TENDENCIA_FINAL()).toMatch(/^\d+,\d$/);
  });

  test('si el último peso no es de hoy: «El {fecha corta} pesaste X kg»', async () => {
    await render(<GraficaPeso registros={[r('2026-11-10', 80), r('2026-11-16', 79.6)]} hoy={HOY} />);
    expect(screen.getByTestId('hero-fisico').props.accessibilityLabel).toMatch(/, El 16 nov pesaste 79,6 kg$/);
  });

  test('de otro año, la fecha corta lleva el año', async () => {
    await render(<GraficaPeso registros={[r('2025-12-20', 80), r('2025-12-30', 79.6)]} hoy="2026-01-15" />);
    expect(screen.getByTestId('hero-fisico').props.accessibilityLabel).toMatch(/, El 30 dic 2025 pesaste 79,6 kg$/);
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
    expect(screen.getByText('08/11 — 28/11')).toBeTruthy();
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
    expect(frase.props.children).toMatch(/^Bajas .* kg por semana\. A este ritmo llegas a 76 kg hacia el .*\.$/);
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
    await fireEvent.press(boton);
    expect(screen.getByLabelText('Peso en kilogramos')).toBeTruthy();
  });

  test('la lista deja abajo el hueco de las pestañas y de la barra', async () => {
    await montar(BAJANDO);
    const contenido = StyleSheet.flatten(screen.getByTestId('lista-fisico').props.contentContainerStyle);
    expect(contenido.paddingBottom).toBe(altoBarraPestanas(34) + ALTO_BARRA_ACCION_FIJA + TOKENS.spacing.md);
  });

  test('el estado vacío no tiene botón', async () => {
    await montar([]);
    expect(screen.getByText('Anota tu peso o haz fotos para seguir tu cambio.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Anotar peso' })).toBeNull();
    expect(screen.getByTestId('barra-anotar-peso')).toBeTruthy();
  });
});
