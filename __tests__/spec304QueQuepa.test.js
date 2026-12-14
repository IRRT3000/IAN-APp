/**
 * Spec 304: que todo quepa y se lea (CA-1 a CA-6).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import EstadoVacio from '../src/components/base/EstadoVacio';
import HojaRegistro from '../src/components/inicio/HojaRegistro';
import HeatmapDayCell from '../src/components/heatmap/HeatmapDayCell';
import MonthBlock from '../src/components/heatmap/MonthBlock';
import { mesesDesdePrimerRegistro } from '../src/components/heatmap/MapaCalorAnual';
import AnillosDelDia from '../src/components/inicio/AnillosDelDia';
import EstudioView from '../src/components/EstudioView';
import * as deshacer from '../src/utils/deshacer';
import { altoBarraPestanas } from '../src/utils/barraPestanas';
import { __reiniciarCandadoAguaParaTests, useSumarVaso } from '../src/utils/useSumarVaso';
import { cargarAgua } from '../src/services/storage';
import { PALETA_CLARA, TOKENS } from '../src/theme/tokens';

jest.mock('../src/utils/alertUtils', () => ({ mostrarAlerta: jest.fn() }));

const C = TOKENS.colors;
const OSCURO = { ...TOKENS.colors };
const plano = (estilo) => StyleSheet.flatten(typeof estilo === 'function' ? estilo({ pressed: false }) : estilo) || {};
const leer = (relativo) => fs.readFileSync(path.resolve(relativo), 'utf8');
const luminancia = (hex) => {
  const canales = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lineal = canales.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lineal[0] + 0.7152 * lineal[1] + 0.0722 * lineal[2];
};
const contraste = (a, b) => {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

describe('CA-1: vacíos sin filas fantasma', () => {
  test('EstadoVacio no pinta vista previa aunque se le pase', async () => {
    await render(<EstadoVacio frase="Aún no hay comidas hoy." vistaPrevia={3} />);
    expect(screen.queryByTestId('estado-vacio-vista-previa', { includeHiddenElements: true })).toBeNull();
    expect(screen.queryAllByTestId('estado-vacio-fila', { includeHiddenElements: true })).toHaveLength(0);
  });

  test.each(['src/components/NutricionView.jsx', 'src/components/EstudioView.jsx', 'src/components/base/EstadoVacio.jsx'])(
    '%s no menciona vistaPrevia ni filas fantasma',
    (archivo) => {
      const codigo = leer(archivo);
      expect(codigo).not.toMatch(/vistaPrevia/);
      expect(codigo).not.toMatch(/filasVistaPrevia|filaFantasma/);
    }
  );
});

describe('CA-2: nada tapado por lo fijo', () => {
  test('Inicio: hueco = pestañas + barra Registrar (alto medido, Spec 308) + spacing.xl', () => {
    const inicio = leer('src/components/MenuBienvenida.jsx');
    expect(inicio).toMatch(/altoFijoAbajo = altoBarraPestanas\(insets\.bottom, baja\) \+ \(puedeRegistrar \? altoBarraRegistrar : 0\)/);
    expect(inicio).toMatch(/paddingBottom: altoFijoAbajo \+ TOKENS\.spacing\.xl/);
  });

  test('Estudio: hueco = pestañas + spacing.xl y el alto medido cuando aparece la barra fija', async () => {
    const vista = (cargado) => <EstudioView datosCargados crono={{ cargado, estado: null }} />;
    const relleno = () => plano(screen.getByTestId('lista-estudio').props.contentContainerStyle).paddingBottom;
    const base = altoBarraPestanas(34) + TOKENS.spacing.xl;
    const { rerender } = await render(vista(false));
    expect(screen.getByTestId('guia-vacio-estudio')).toBeTruthy();
    expect(screen.queryByTestId('barra-nueva-sesion')).toBeNull();
    expect(relleno()).toBe(base);

    await rerender(vista(true));
    const barra = screen.getByTestId('barra-nueva-sesion');
    await fireEvent(barra, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 76 } } });
    expect(relleno()).toBe(base + 76);
  });
});

describe('CA-3: la hoja «Registrar» cabe', () => {
  const HOY = '2026-12-04';

  beforeEach(async () => {
    await AsyncStorage.clear();
    __reiniciarCandadoAguaParaTests();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const montar = () =>
    render(<HojaRegistro visible fechaHoy={HOY} aguaMl={0} mostrarCaminar onCaminata={async () => ({ entrenoMarcado: false })} />);

  test('el contenido se desplaza dentro del alto máximo de la hoja', async () => {
    await montar();
    const codigo = leer('src/components/inicio/HojaRegistro.jsx');
    // Spec 308 (CA-3): el ScrollView pasa a varias líneas (añade el hueco de la franja).
    expect(codigo).toMatch(/<ScrollView\s+style=\{styles\.desplazable\}/);
    expect(codigo).toMatch(/desplazable: \{ flexShrink: 1 \}/);
    expect(codigo).toMatch(/maxHeight: Math\.round\(height \* 0\.85\)/);
  });

  test('las filas de chips de Caminé y Agua empiezan en el borde izquierdo, con «Otra cantidad» en la fila', async () => {
    await montar();
    const codigo = leer('src/components/inicio/HojaRegistro.jsx');
    expect(codigo).toMatch(/botonesAgua: \{[^}]*flexWrap: 'wrap'[^}]*justifyContent: 'flex-start'/);
    expect(screen.getByRole('button', { name: 'Otra cantidad de minutos caminados' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '250 ml: sumar un vaso de agua' })).toBeTruthy();
  });

  test('la franja «Sumaste…» no reserva hueco: solo aparece al sumar, superpuesta (Spec 308 CA-3)', async () => {
    await montar();
    expect(screen.queryByTestId('franja-sumado')).toBeNull();
  });

  test('sumar agua desde la hoja: una sola confirmación, sin aviso flotante', async () => {
    const ofrecer = jest.spyOn(deshacer, 'ofrecerDeshacer');
    await montar();
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: '250 ml: sumar un vaso de agua' }));
    });
    expect(screen.getByText('Sumaste 250 ml')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Deshacer: Sumaste 250 ml' })).toBeTruthy();
    expect(ofrecer).not.toHaveBeenCalled();
    expect(plano(screen.getByTestId('franja-sumado').props.style).position).toBe('absolute');
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Deshacer: Sumaste 250 ml' }));
    });
    expect(screen.queryByText('Sumaste 250 ml')).toBeNull();
    expect((await cargarAgua())[HOY] ?? 0).toBe(0);
  });
});

describe('CA-3: useSumarVaso por defecto sigue ofreciendo el aviso', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    __reiniciarCandadoAguaParaTests();
  });
  afterEach(() => jest.restoreAllMocks());

  test('sin la opción nueva, la suma lanza el aviso flotante como antes', async () => {
    const ofrecer = jest.spyOn(deshacer, 'ofrecerDeshacer');
    let api;
    function Sonda() {
      api = useSumarVaso('2026-12-04');
      return null;
    }
    await render(<Sonda />);
    await act(async () => {
      await api.sumar(250);
    });
    expect(ofrecer).toHaveBeenCalledTimes(1);
  });
});

describe('CA-4: días del calendario legibles', () => {
  test('el día futuro no lleva opacity y su número va en textMuted sobre surface', async () => {
    await render(<HeatmapDayCell fechaStr="2026-12-20" dia={20} isFuture tamanoGrande tamanoCelda={27} />);
    const celda = screen.getByRole('button');
    const estilo = plano(celda.props.style);
    // Tocable pone opacity 1 en reposo; lo que importa es que no la hunda.
    expect(estilo.opacity ?? 1).toBe(1);
    expect(leer('src/components/heatmap/HeatmapDayCell.jsx')).not.toMatch(/opacity:/);
    expect(estilo.backgroundColor).toBe(C.surface);
    expect(plano(screen.getByText('20').props.style).color).toBe(C.textMuted);
  });

  test('textMuted sobre surface ≥ 4,5:1 en oscuro y en claro', () => {
    expect(contraste(OSCURO.textMuted, OSCURO.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(PALETA_CLARA.textMuted, PALETA_CLARA.surface)).toBeGreaterThanOrEqual(4.5);
  });

  test.each([27, 30, 34, 40])('celda de %i: área táctil ≥ 44×44 con hitSlop', async (tamano) => {
    await render(<HeatmapDayCell fechaStr="2026-12-01" dia={1} tamanoGrande tamanoCelda={tamano} onPress={() => {}} />);
    const { hitSlop } = screen.getByRole('button').props;
    expect(tamano + hitSlop.left + hitSlop.right).toBeGreaterThanOrEqual(TOKENS.touchTarget.minSize);
    expect(tamano + hitSlop.top + hitSlop.bottom).toBeGreaterThanOrEqual(TOKENS.touchTarget.minSize);
    // La celda visible no cambia de tamaño.
    expect(plano(screen.getByRole('button').props.style).width).toBe(tamano);
  });
});

describe('CA-5: Tu año ordenado', () => {
  test('cabecera de días con iniciales de una letra en una línea', async () => {
    await render(<MonthBlock year={2026} monthIndex={11} fechaHoy="2026-12-04" tamanoGrande />);
    const iniciales = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
    const textos = screen.getAllByText(/^[LMJVSD]$/);
    expect(textos.map((t) => t.props.children)).toEqual(iniciales);
    textos.forEach((t) => expect(t.props.numberOfLines).toBe(1));
    expect(screen.queryByText('Mi')).toBeNull();
  });

  test('empieza en el mes del primer registro del año mostrado', () => {
    expect(mesesDesdePrimerRegistro({ '2026-09-03': {}, '2026-11-01': {} }, 2026)).toEqual([8, 9, 10, 11]);
  });

  test('sin registros, con claves mal formadas o con el primer registro de otro año: los 12 meses', () => {
    const doce = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    expect(mesesDesdePrimerRegistro({}, 2026)).toEqual(doce);
    expect(mesesDesdePrimerRegistro(undefined, 2026)).toEqual(doce);
    expect(mesesDesdePrimerRegistro({ basura: {}, '2026-9-3': {} }, 2026)).toEqual(doce);
    expect(mesesDesdePrimerRegistro({ '2025-05-01': {} }, 2026)).toEqual(doce);
  });

  test('MapaCalorAnual pinta los meses de mesesDesdePrimerRegistro, sin lista fija', () => {
    const codigo = leer('src/components/heatmap/MapaCalorAnual.jsx');
    expect(codigo).toMatch(/const mesesIndices = mesesDesdePrimerRegistro\(resumenAnual, year\);/);
    expect(codigo).toMatch(/mesesIndices\.map\(/);
    expect(codigo).not.toMatch(/new Date\(['"`]?\d{4}-\d{2}-\d{2}|new Date\(primera/);
  });
});

describe('CA-6: anillos completos a 360 dp', () => {
  const anillos = [
    { clave: 'calorias', etiqueta: 'Calorías', icono: 'pie-chart', valor: 0, meta: 2030, cifra: '0', metaTexto: '/ 2030', etiquetaAccesible: 'Calorías' },
    { clave: 'agua', etiqueta: 'Agua', icono: 'droplet', valor: 0, meta: 2500, cifra: '0 ml', metaTexto: '/ 2,5 L', etiquetaAccesible: 'Agua' },
  ];

  test('la meta sale entera, sin encogerse, centrada y sin ajuste de letra', async () => {
    await render(<AnillosDelDia anillos={anillos} />);
    ['/ 2030', '/ 2,5 L'].forEach((meta) => {
      const texto = screen.getByText(meta);
      const estilo = plano(texto.props.style);
      expect(estilo.flexShrink).toBe(0);
      expect(estilo.maxWidth).toBe('100%');
      expect(estilo.textAlign).toBe('center');
      expect(texto.props.adjustsFontSizeToFit).toBeUndefined();
    });
  });
});
