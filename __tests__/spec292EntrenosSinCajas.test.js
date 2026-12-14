/**
 * Spec 292: Entrenos sin cajas. Parte A: cifra de la semana (CA-1), cifras sin `Tarjeta` (CA-2),
 * atajos de texto (CA-3), filas de ejercicio y cardio (CA-4) y CA-7 en lo que toca la Parte A.
 * Parte B: «Analizar mi sesión» en fila y resultado sin caja (CA-5), plan activo sin caja (CA-6) y CA-7 de la Parte B.
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import EntrenamientosView from '../src/components/EntrenamientosView';
import TarjetaCardio from '../src/components/entrenamientos/TarjetaCardio';
import TarjetaAnalisisSesion from '../src/components/entrenamientos/TarjetaAnalisisSesion';
import TarjetaPlanActivo from '../src/components/entrenamientos/TarjetaPlanActivo';
import { claveAnalisisSesion, __reiniciarAnalisisSesionParaTests } from '../src/services/analisisSesion';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import { TOKENS } from '../src/theme/tokens';
import * as storage from '../src/services/storage';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/LiveModeModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);

let mockMotivacion = null;
jest.mock('../src/utils/useMotivacionEntrenos', () => ({
  useMotivacionEntrenos: () => mockMotivacion,
}));

const semanaDe = (dias, meta) => ({
  semana: { diasEntrenados: dias, meta, cumplida: dias >= meta, cuenta: 'entreno', dias: [] },
  meta,
  cuenta: 'entreno',
  cuentaGuardada: 'entreno',
  cargado: true,
  cambiarMeta: jest.fn(),
});

const plano = (estilo) => StyleSheet.flatten(typeof estilo === 'function' ? estilo({ pressed: false }) : estilo) || {};
const leer = (relativo) => fs.readFileSync(path.resolve(relativo), 'utf8').replace(/\r\n/g, '\n');
const quitarComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const bloqueEstilo = (codigo, nombre) => {
  const una = codigo.match(new RegExp(`\\n  ${nombre}: \\{([^\\n]*)\\},\\n`));
  if (una) return una[1];
  const m = codigo.match(new RegExp(`\\n  ${nombre}: \\{\\n([\\s\\S]*?)\\n  \\},\\n`));
  return m ? m[1] : null;
};

const REGISTRO = {
  id: 'r1',
  ejercicio: 'Press banca',
  grupoMuscular: 'Pecho',
  implemento: 'Mancuerna',
  series: 2,
  repeticiones: 10,
  pesoMaximo: 60,
  volumenTotal: 1200,
  creadoEn: 1,
  seriesDetalle: [
    { serie: 1, peso: 60, repeticiones: 10 },
    { serie: 2, peso: 60, repeticiones: 10 },
  ],
};

const montar = async (lista) => {
  await render(<EntrenamientosView entrenamientos={lista} onEntrenamientosActualizados={jest.fn()} />);
  await act(async () => {});
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  mockMotivacion = semanaDe(3, 4);
});

describe('CA-1: cifra de la semana', () => {
  test('3 de 4: cifra con «3», «de 4 entrenos esta semana» y etiqueta leída', async () => {
    await montar([]);
    const heroe = screen.getByTestId('hero-entrenos');
    expect(heroe.props.accessibilityLabel).toBe('Esta semana: 3 de 4 días');
    expect(plano(within(heroe).getByText('3').props.style).color).toBe(TOKENS.colors.maqueta.areas.entrenos.acento);
    expect(screen.getByText('de 4 entrenos esta semana')).toBeTruthy();
    expect(screen.queryByText(/días esta semana/)).toBeNull();
  });

  test('4 de 4: cumplida y etiqueta «meta cumplida»', async () => {
    mockMotivacion = semanaDe(4, 4);
    await montar([]);
    const heroe = screen.getByTestId('hero-entrenos');
    expect(heroe.props.accessibilityLabel).toBe('Esta semana: meta cumplida, 4 días');
    expect(plano(within(heroe).getByText('4').props.style).color).toBe(TOKENS.colors.maqueta.areas.entrenos.acento);
    expect(screen.queryByText(/Meta cumplida ·/)).toBeNull();
  });

  test('medio día: la cifra visible usa coma como la etiqueta (2,5)', async () => {
    mockMotivacion = semanaDe(2.5, 4);
    await montar([]);
    expect(within(screen.getByTestId('hero-entrenos')).getByText('2,5')).toBeTruthy();
    expect(screen.getByTestId('hero-entrenos').props.accessibilityLabel).toBe('Esta semana: 2,5 de 4 días');
  });

  test('con otra cuenta no hay cifra de la semana', async () => {
    mockMotivacion = { ...semanaDe(3, 4), cuenta: 'estudio' };
    await montar([]);
    expect(screen.queryByTestId('hero-entrenos')).toBeNull();
  });

  test('sin icono zap ni fila de texto de la semana; la cifra va antes de las métricas', () => {
    const codigo = quitarComentarios(leer('src/components/EntrenamientosView.jsx'));
    expect(codigo).not.toMatch(/name="zap"/);
    expect(codigo).not.toMatch(/textoFilaSemana\.visible/);
    expect(codigo.indexOf('testID="hero-entrenos"')).toBeLessThan(codigo.indexOf('style={[styles.filaMetricas, styles.filaMetricasArriba]}'));
    expect(codigo).toMatch(/testID="linea-ventana-entrenos"/);
  });
});

describe('CA-2: accesibilidad de las cifras', () => {
  test('«Kilos movidos» admite dos líneas y la fila de métricas se alinea arriba', async () => {
    await montar([{ ...REGISTRO, fecha: storage.obtenerFechaLocal() }]);
    const kilos = screen.getByLabelText('Kilos movidos: 1200 kg');
    expect(within(kilos).getByText('Kilos movidos').props.numberOfLines).toBe(2);
    expect(plano(kilos.parent.props.style)).toMatchObject({ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' });
  });

  test('las métricas del resumen conservan sus etiquetas', async () => {
    await montar([{ ...REGISTRO, fecha: storage.obtenerFechaLocal() }]);
    expect(screen.getByLabelText('Ejercicios: 1')).toBeTruthy();
    expect(screen.getByLabelText('Kilos movidos: 1200 kg')).toBeTruthy();
    const codigo = quitarComentarios(leer('src/components/EntrenamientosView.jsx'));
    expect(codigo).not.toMatch(/<Tarjeta[\s>]/);
    expect(codigo).not.toMatch(/^\s+Tarjeta,$/m);
  });
});

test('Spec 328: margen de Entrenos, botones de maqueta y separación de «Hoy»', async () => {
  await montar([{ ...REGISTRO, fecha: storage.obtenerFechaLocal() }]);
  const { marginLeft, marginRight } = plano(screen.root.props.style);
  expect([marginLeft, marginRight].map((margen) => TOKENS.layout.screenMargin + margen)).toEqual([18, 18]);

  const hoy = screen.getByRole('header', { name: /^Hoy/ });
  expect(plano(hoy.parent.props.style).marginTop).toBe(26);

  for (const texto of ['Rutinas', 'Cardio', 'Catálogo', 'Empezar ejercicio']) {
    const etiqueta = screen.getByText(texto);
    expect(plano(etiqueta.props.style).fontSize).toBe(15);
  }
  expect(TOKENS.maqueta.entrenos.iconoAccion).toBe(20);
  expect(quitarComentarios(leer('src/components/EntrenamientosView.jsx'))).toMatch(/<Feather name=\{icono\} size=\{M\.entrenos\.iconoAccion\}/);
});

describe('CA-3: atajos de texto', () => {
  test('Rutinas, Cardio y Catálogo conservan sus etiquetas y hay un solo primario', async () => {
    await montar([]);
    const codigo = quitarComentarios(leer('src/components/EntrenamientosView.jsx'));
    const botones = [...codigo.matchAll(/<AccionEntrenos\b([\s\S]*?)\/>/g)].map((m) => m[1]);
    const por = (texto) => botones.find((b) => b.includes(`texto="${texto}"`));
    for (const [texto, icono, etiqueta] of [
      ['Rutinas', 'list', 'etiqueta="Rutinas: abrir la lista"'],
      ['Cardio', 'clock', "'Cardio: registrar'"],
      ['Catálogo', 'search', 'etiqueta="Buscar en catálogo de ejercicios"'],
    ]) {
      const b = por(texto);
      expect(b).not.toMatch(/\bprimaria\b/);
      expect(b).toContain(`icono="${icono}"`);
      expect(b).toContain(etiqueta);
    }
    expect(botones.filter((b) => /^\s+primaria\s*$/m.test(b))).toHaveLength(1);
    expect(codigo).not.toMatch(/<Chip\b/);
    expect(screen.getByRole('button', { name: 'Buscar en catálogo de ejercicios' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Rutinas: abrir la lista' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cardio: registrar' })).toBeTruthy();
  });
});

describe('CA-4: filas sin caja', () => {
  test('fila de fuerza: línea fina, acciones de texto y series sin fondo', async () => {
    await montar([{ ...REGISTRO, fecha: storage.obtenerFechaLocal() }]);
    const progreso = screen.getByRole('button', { name: 'Ver progreso de Press banca' });
    const alternar = screen.getByRole('button', { name: 'Ver 2 series' });
    const mas = screen.getByRole('button', { name: 'Más opciones de Press banca' });
    for (const b of [progreso, alternar, mas]) {
      const e = plano(b.props.style);
      expect(e.backgroundColor).toBeUndefined();
      expect(e.borderWidth).toBeUndefined();
      expect(e.borderRadius).toBeUndefined();
    }
    expect(screen.getByRole('button', { name: 'Ver 2 series', expanded: false })).toBeTruthy();
    await fireEvent.press(alternar);
    expect(screen.getByRole('button', { name: 'Ocultar series', expanded: true })).toBeTruthy();
    const serie = screen.getAllByText('60 kg × 10')[0];
    let nodo = serie.parent;
    while (nodo) {
      expect(plano(nodo.props?.style).backgroundColor).toBeUndefined();
      if (nodo.props?.nativeID === 'entreno-r1') break;
      nodo = nodo.parent;
    }
    await fireEvent.press(mas);
    const editar = screen.getByRole('button', { name: 'Editar Press banca' });
    expect(plano(editar.props.style).backgroundColor).toBeUndefined();
    expect(plano(editar.props.style).borderWidth).toBeUndefined();
    expect(screen.getByRole('button', { name: 'Borrar Press banca' })).toBeTruthy();
  });

  test('estilos de la fila de fuerza, «Récord» y cardio sin caja', () => {
    const vista = leer('src/components/EntrenamientosView.jsx');
    const fila = bloqueEstilo(vista, 'tarjetaEntrenamiento');
    expect(fila).toMatch(/borderBottomWidth: StyleSheet\.hairlineWidth/);
    expect(fila).not.toMatch(/backgroundColor|borderRadius|borderWidth|padding:/);
    expect(bloqueEstilo(vista, 'badgeRecordTarjeta')).not.toMatch(/backgroundColor|borderRadius/);
    expect(bloqueEstilo(vista, 'textoBadgeRecordTarjeta')).toMatch(/color: C\.accent/);
    expect(vista).toMatch(/accessibilityLabel="Nuevo récord personal"/);
    expect(vista).not.toMatch(/chipSerieDetalle|seccionDesglose/);

    const cardio = leer('src/components/entrenamientos/TarjetaCardio.jsx');
    expect(bloqueEstilo(cardio, 'tarjeta')).toMatch(/borderBottomWidth: StyleSheet\.hairlineWidth/);
    expect(bloqueEstilo(cardio, 'tarjeta')).not.toMatch(/backgroundColor|borderRadius|borderWidth:/);
    expect(bloqueEstilo(cardio, 'icono')).not.toMatch(/backgroundColor|borderRadius/);

    const menu = leer('src/components/entrenamientos/MenuOpcionesRegistro.jsx');
    for (const nombre of ['botonMas', 'botonEditar']) {
      expect(bloqueEstilo(menu, nombre)).not.toMatch(/backgroundColor|borderRadius|borderWidth|borderColor/);
      expect(bloqueEstilo(menu, nombre)).toMatch(/minHeight: TOKENS\.touchTarget\.minSize/);
    }
  });

  test('cardio en fila: su «⋯» sin caja y Editar/Borrar conservan nombre', async () => {
    const item = { id: 'c1', tipo: 'cardio', ejercicio: 'Caminar', minutos: 30, fecha: '2026-12-03' };
    await render(<TarjetaCardio item={item} onEditar={jest.fn()} onBorrar={jest.fn()} />);
    const mas = screen.getByRole('button', { name: 'Más opciones de Caminar' });
    expect(plano(mas.props.style).backgroundColor).toBeUndefined();
    await fireEvent.press(mas);
    expect(screen.getByRole('button', { name: 'Editar Caminar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Borrar Caminar' })).toBeTruthy();
  });
});

describe('CA-7: sin hex ni números sueltos en lo tocado (Parte A)', () => {
  const ESTILOS_TOCADOS = {
    'src/components/EntrenamientosView.jsx': [
      'filaSecundarios',
      'atajoApilado',
      'bloqueSemana',
      'textoVentana',
      'tarjetaEntrenamiento',
      'cabeceraTarjeta',
      'badgeRecordTarjeta',
      'iconoRecordTarjeta',
      'textoBadgeRecordTarjeta',
      'filaAccionesTarjeta',
      'botonAccionTarjeta',
      'textoAccionTarjeta',
      'iconoAccionTarjeta',
      'iconoAlternarDesglose',
      'listaSeries',
      'lineaSerie',
    ],
    'src/components/entrenamientos/TarjetaCardio.jsx': ['tarjeta', 'cabecera'],
    'src/components/entrenamientos/MenuOpcionesRegistro.jsx': ['botonMas', 'botonEditar'],
  };
  test.each(Object.entries(ESTILOS_TOCADOS))('%s', (archivo, nombres) => {
    const codigo = leer(archivo);
    for (const nombre of nombres) {
      const bloque = bloqueEstilo(codigo, nombre);
      expect([nombre, bloque === null]).toEqual([nombre, false]);
      expect([nombre, bloque]).not.toEqual([nombre, expect.stringMatching(/#[0-9a-fA-F]{3,8}\b/)]);
      expect([nombre, bloque]).not.toEqual([nombre, expect.stringMatching(/:\s*-?\d+(\.\d+)?\s*(,|$)/m)]);
    }
  });
});

describe('CA-5: «Analizar mi sesión» en fila y resultado sin caja', () => {
  const HOY = storage.obtenerFechaLocal();
  const FUERZA = [
    { id: 'e1', ejercicio: 'Sentadilla', fecha: HOY, creadoEn: 1, grupoMuscular: 'Piernas', series: 1, repeticiones: 8, pesoMaximo: 80, seriesDetalle: [{ serie: 1, peso: 80, repeticiones: 8 }] },
  ];
  const montarAnalisis = async () => {
    await render(<TarjetaAnalisisSesion fecha={HOY} registrosDelDia={FUERZA} entrenamientos={FUERZA} />);
    await act(async () => {});
    await act(async () => {});
  };
  beforeEach(() => {
    __reiniciarAnalisisSesionParaTests();
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('clave-falsa-de-prueba');
  });
  afterEach(() => jest.restoreAllMocks());

  test('sin análisis: fila con título, detalle, etiqueta y testID', async () => {
    await montarAnalisis();
    const fila = screen.getByTestId('boton-analizar-sesion');
    expect(fila.props.accessibilityLabel).toBe('Analizar mi sesión con IA');
    expect(within(fila).getByText('Analizar mi sesión')).toBeTruthy();
    expect(within(fila).getByText('La IA revisa tus series y te dice qué subir')).toBeTruthy();
    expect(within(fila).queryByTestId('marca-ia', { includeHiddenElements: true })).toBeNull();
  });

  test('resultado: mismos testID y «Próxima vez» con raya de acento sin fondo', async () => {
    await AsyncStorage.setItem(
      claveAnalisisSesion(HOY),
      JSON.stringify({
        fecha: HOY,
        analisis: { resumen: 'Sesión sólida.', puntos: ['Igualas la última vez.'], sugerencia: { ejercicio: 'Sentadilla', texto: 'Sube a 82,5 kg.' } },
        creadoEn: 1,
      })
    );
    await montarAnalisis();
    expect(screen.getByTestId('analisis-sesion')).toBeTruthy();
    expect(screen.getByTestId('analisis-sesion-veredicto')).toBeTruthy();
    const proxima = plano(screen.getByTestId('analisis-sesion-proxima').props.style);
    expect(proxima.backgroundColor).toBeUndefined();
    expect(proxima.borderRadius).toBeUndefined();
    expect(proxima.borderLeftWidth).toBe(TOKENS.borders.widthFocus);
    expect(proxima.borderLeftColor).toBe(TOKENS.colors.accent);
    expect(screen.getByRole('button', { name: 'Volver a analizar mi sesión con IA' })).toBeTruthy();
  });

  test('ni la carga ni el resultado usan `Tarjeta`', () => {
    const codigo = quitarComentarios(leer('src/components/entrenamientos/TarjetaAnalisisSesion.jsx'));
    expect(codigo).not.toMatch(/<Tarjeta\b/);
    expect(codigo).not.toMatch(/import \{[^}]*\bTarjeta\b[^}]*\} from '\.\.\/base'/);
    expect(codigo).toMatch(/testID="analisis-sesion-cargando"/);
  });
});

describe('CA-6: plan activo sin caja', () => {
  const RESUMEN = { plan: { titulo: 'Fuerza básica' }, semana: 2, sesion: 'B', terminado: false };
  test.each([
    ['en curso', RESUMEN],
    ['terminado', { ...RESUMEN, terminado: true, sesionesHechas: 12 }],
  ])('%s: sin fondo, borde ni radio', async (_n, resumen) => {
    await render(
      <TarjetaPlanActivo resumen={resumen} onEmpezarSesion={jest.fn()} onComoVa={jest.fn()} onDejar={jest.fn()} onVerPlantillas={jest.fn()} onRepetir={jest.fn()} />
    );
    const estilo = plano(screen.getByTestId('tarjeta-plan-activo').props.style);
    expect(estilo.backgroundColor).toBeUndefined();
    expect(estilo.borderWidth).toBeUndefined();
    expect(estilo.borderRadius).toBeUndefined();
    expect(screen.getAllByText(/Empiezo de cero/).length).toBeGreaterThan(0);
  });
});

describe('CA-7: sin hex ni números sueltos en lo tocado (Parte B)', () => {
  const ESTILOS_TOCADOS = {
    'src/components/entrenamientos/TarjetaAnalisisSesion.jsx': ['bloque', 'carga', 'sugerencia'],
  };
  test.each(Object.entries(ESTILOS_TOCADOS))('%s', (archivo, nombres) => {
    const codigo = leer(archivo);
    for (const nombre of nombres) {
      const bloque = bloqueEstilo(codigo, nombre);
      expect([nombre, bloque === null]).toEqual([nombre, false]);
      expect([nombre, bloque]).not.toEqual([nombre, expect.stringMatching(/#[0-9a-fA-F]{3,8}\b/)]);
      expect([nombre, bloque]).not.toEqual([nombre, expect.stringMatching(/:\s*-?\d+(\.\d+)?\s*(,|$)/m)]);
    }
  });
  test('TarjetaPlanActivo no tiene estilo de caja', () => {
    const codigo = leer('src/components/entrenamientos/TarjetaPlanActivo.jsx');
    expect(codigo).not.toMatch(/backgroundColor|borderRadius|borderColor|borderWidth/);
  });
});
