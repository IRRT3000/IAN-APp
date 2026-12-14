/**
 * Spec 308: que nada tape ni se corte (CA-1 a CA-7).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import ConfirmacionGuardado from '../src/components/base/ConfirmacionGuardado';
import HojaRegistro from '../src/components/inicio/HojaRegistro';
import HeatmapDayCell from '../src/components/heatmap/HeatmapDayCell';
import EstadisticasEstudioCard from '../src/components/EstadisticasEstudioCard';
import EstudioView from '../src/components/EstudioView';
import { mostrarConfirmacion } from '../src/utils/confirmacionGuardado';
import { textoCifraAnillo } from '../src/utils/anillosInicio';
import { obtenerFechaLocal } from '../src/utils/dateUtilsLocal';
import { fijarTamanoTexto } from '../src/utils/estadoPantalla';
import { __reiniciarCandadoAguaParaTests } from '../src/utils/useSumarVaso';
import { PALETA_CLARA, TOKENS } from '../src/theme/tokens';
import { ALTO_BARRA_ACCION_FIJA, altoBarraPestanas } from '../src/utils/barraPestanas';

jest.mock('../src/utils/alertUtils', () => ({ mostrarAlerta: jest.fn() }));

const C = TOKENS.colors;
const OSCURO = { ...TOKENS.colors };
const NBSP = ' ';
const leer = (relativo) => fs.readFileSync(path.resolve(relativo), 'utf8');
const plano = (estilo) => StyleSheet.flatten(typeof estilo === 'function' ? estilo({ pressed: false }) : estilo) || {};
const luminancia = (hex) => {
  const canales = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lineal = canales.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lineal[0] + 0.7152 * lineal[1] + 0.0722 * lineal[2];
};
const contraste = (a, b) => {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

beforeEach(async () => {
  await AsyncStorage.clear();
});

// Spec 312 (CA-2): el aviso pasó de arriba (tapaba título y fecha) a abajo, sobre la barra de acción fija.
describe('CA-1: el aviso de guardado no tapa (Spec 312: abajo, sobre la barra fija)', () => {
  test('Spec 314: la cápsula se pinta sobre la barra de pestañas', async () => {
    const vista = await render(<ConfirmacionGuardado insetsBottom={24} />);
    await act(async () => {
      mostrarConfirmacion('Comida guardada');
    });
    const estilo = plano(vista.toJSON().props.style);
    // Spec 314 (CA-1): ahora se pinta sobre la barra de pestañas, en su alto visible.
    expect(estilo.bottom).toBe(24);
    expect(estilo.height).toBe(altoBarraPestanas(24) - 24);
    expect(estilo.top).toBeUndefined();
  });

  test('App le pasa el inset inferior', () => {
    expect(leer('App.js')).toMatch(/<ConfirmacionGuardado insetsBottom=\{insets\.bottom\} \/>/);
  });
});

describe('CA-2: las barras fijas no tapan', () => {
  const montarEstudio = () => render(
    <EstudioView
      datosCargados
      crono={{ cargado: true, estado: null }}
      materiasExternas={[{ id: 'm1', nombre: 'Historia', categoria: 'Escuela' }]}
      sesionesExternas={[{ id: 'e1', fecha: obtenerFechaLocal(), materiaId: 'm1', minutos: 25, tema: 'Independencia' }]}
    />
  );
  const medirBarra = (width, height) => fireEvent(screen.getByTestId('barra-nueva-sesion'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width, height } },
  });

  test('Estudio: las acciones se apilan con poco ancho y letra grande, y el cronómetro se abrevia si sigue en fila', async () => {
    const ventana = jest.spyOn(Dimensions, 'get').mockReturnValue({ width: 390, height: 844, scale: 2, fontScale: 1 });
    const direccion = () => plano(screen.getByTestId('fila-barra-estudio').props.style).flexDirection;
    try {
      await montarEstudio();
      await medirBarra(390, 84);
      expect(direccion()).toBe('row');
      expect(screen.getByText('Cronómetro')).toBeTruthy();

      await medirBarra(320, 84);
      expect(direccion()).toBe('row');
      expect(screen.getByText('Crono')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Cronómetro de estudio: iniciar' })).toBeTruthy();

      await act(async () => fijarTamanoTexto('muy_grande'));
      expect(direccion()).toBe('column');
      expect(screen.getByText('Cronómetro')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Cronómetro de estudio: iniciar' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Nueva sesión de estudio' })).toBeTruthy();

      await medirBarra(390, 84);
      expect(direccion()).toBe('row');
      expect(screen.getByText('Crono')).toBeTruthy();
    } finally {
      ventana.mockRestore();
    }
  });

  test('Estudio: el hueco de la lista usa el alto medido de la barra fija', async () => {
    await montarEstudio();
    const relleno = () => plano(screen.getByTestId('lista-estudio').props.contentContainerStyle).paddingBottom;
    const base = altoBarraPestanas(34) + TOKENS.spacing.xl;
    expect(relleno()).toBe(base + ALTO_BARRA_ACCION_FIJA);
    await medirBarra(320, 136);
    expect(relleno()).toBe(base + 136);
  });

  test('Inicio y Nutrición usan el alto medido de su barra fija', () => {
    const inicio = leer('src/components/MenuBienvenida.jsx');
    expect(inicio).toMatch(/onLayout=\{medirBarraRegistrar\}/);
    expect(inicio).toMatch(/altoBarraPestanas\(insets\.bottom, baja\) \+ \(puedeRegistrar \? altoBarraRegistrar : 0\)/);
    expect(inicio).toMatch(/paddingBottom: altoFijoAbajo \+ TOKENS\.spacing\.xl/);
    expect(leer('src/components/inicio/BotonRegistrar.jsx')).toMatch(/onLayout=\{onLayout\}/);
    const nutricion = leer('src/components/NutricionView.jsx');
    expect(nutricion).toMatch(/onLayout=\{medirBarraAnotar\}/);
    expect(nutricion).toMatch(/const altoFijoAbajo = altoBarraPestanas\(insets\.bottom, baja\) \+ altoBarraAnotar;/);
  });

  test('Estudio: al llegar el resultado de IA la lista se desplaza hasta él si queda bajo la barra', () => {
    const codigo = leer('src/components/EstudioView.jsx');
    expect(codigo).toMatch(/<View ref=\{resumenRef\} collapsable=\{false\}>/);
    expect(codigo).toMatch(/scrollToOffset\(\{ offset: offsetListaRef\.current \+ desplazar, animated: true \}\)/);
  });
});

describe('CA-3: hoja «Registrar» sin huecos', () => {
  const HOY = '2026-12-04';
  beforeEach(() => __reiniciarCandadoAguaParaTests());
  const montar = () =>
    render(<HojaRegistro visible fechaHoy={HOY} aguaMl={0} mostrarCaminar onCaminata={async () => ({ entrenoMarcado: false })} />);

  test('sin sumar no hay franja; al sumar aparece superpuesta y el final se alcanza desplazando', async () => {
    await montar();
    expect(screen.queryByTestId('franja-sumado')).toBeNull();
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: '250 ml: sumar un vaso de agua' }));
    });
    expect(plano(screen.getByTestId('franja-sumado').props.style)).toMatchObject({ position: 'absolute', backgroundColor: C.surface });
    // Revisión: el hueco final está siempre (alto medido), así la hoja no crece al aparecer la franja.
    expect(leer('src/components/inicio/HojaRegistro.jsx')).toMatch(/contentContainerStyle=\{\{ paddingBottom: altoFranja \}\}/);
    expect(leer('src/components/inicio/HojaRegistro.jsx')).toMatch(/onLayout=\{\(e\) => setAltoFranja\(/);
  });

  test('«Otra cantidad» de Caminé y de Agua son chips en la fila de sus botones', async () => {
    await montar();
    for (const nombre of ['Otra cantidad de minutos caminados', 'Otra cantidad de agua']) {
      const boton = screen.getByRole('button', { name: nombre });
      expect(plano(boton.props.style).backgroundColor).toBe(C.surfaceInteractive);
    }
  });
});

describe('CA-4: botones del entreno sin cortes', () => {
  test('modo en vivo (web): ± en dos filas y sin ± de peso en corporal sin peso', () => {
    const codigo = leer('src/components/LiveModeModal.jsx');
    expect(codigo).toMatch(/ajusteWebFila: \{ flexDirection: 'column'/);
    // Spec 315 (CA-1): el bloque sale del map y usa idxAjuste en lugar de idx.
    expect(codigo).toMatch(/!sinColumnaPeso && !\(corporal && !String\(series\[idxAjuste\]\?\.peso \?\? ''\)\.trim\(\)\)/);
    expect(codigo).not.toMatch(/ajusteWebGrupo/);
  });

  test('análisis de la sesión: acciones apiladas a menos de 400 px o con letra grande', () => {
    const codigo = leer('src/components/entrenamientos/TarjetaAnalisisSesion.jsx');
    expect(codigo).toMatch(/const apilarAcciones = width < 400 \|\| escala > 1;/);
    expect(codigo).toMatch(/accionesApiladas: \{ flexDirection: 'column' \}/);
  });

  test('báscula: a menos de 400 px los botones van en columna', () => {
    const codigo = leer('src/components/cambioFisico/renderModalBascula.js');
    expect(codigo).toMatch(/anchoVentana < 400 && styles\.filaBotonesModalApilada/);
    expect(leer('src/components/CambioFisicoView.jsx')).toMatch(/Object\.assign\(ctxRender, \{ anchoVentana,/);
  });
});

describe('CA-5: textos completos en Android', () => {
  test('las metas de los anillos no se parten', () => {
    expect(textoCifraAnillo('agua', { valor: 750, meta: 2000 }).meta).toBe(`/${NBSP}2${NBSP}L`);
    expect(textoCifraAnillo('estudio', { valor: 20, meta: 60 }).meta).toBe(`/${NBSP}60${NBSP}min`);
    expect(textoCifraAnillo('calorias', { valor: 1, meta: 1690 }).meta).not.toMatch(/ /);
  });

  test('«Kilos movidos» hasta 2 líneas con la fila alineada arriba; nombre del plato sin maxWidth', () => {
    const entrenos = leer('src/components/EntrenamientosView.jsx');
    expect(entrenos).toMatch(/etiqueta: 'Kilos movidos', .*lineasEtiqueta: 2/);
    expect(entrenos).toMatch(/filaMetricasArriba: \{ alignItems: 'flex-start' \}/);
    expect(leer('src/components/ModalComidaManual.jsx')).toMatch(/campoNombre: \{ alignSelf: 'stretch' \}/);
  });
});

describe('CA-6: agua «Otra cantidad» con teclado (Android)', () => {
  test('el campo avisa al enfocarse y Nutrición oculta la barra con el teclado abierto', () => {
    expect(leer('src/components/nutricion/CampoOtraCantidadAgua.jsx')).toMatch(/onFocus=\{onFocus \? \(\) => onFocus\(contenedorRef\.current\) : undefined\}/);
    expect(leer('src/components/nutricion/TarjetaAgua.jsx')).toMatch(/onFocus=\{onEnfocarOtraCantidad\}/);
    const nutricion = leer('src/components/NutricionView.jsx');
    expect(nutricion).toMatch(/Keyboard\.addListener\('keyboardDidShow'/);
    expect(nutricion).toMatch(/\{!tecladoAbierto \? \(\s*<BarraAnotarComida/);
    expect(nutricion).toMatch(/alMostrar\.remove\(\);/);
  });
});

describe('CA-7: detalles', () => {
  test('(a) «Añadir» de nueva materia desactivado con el nombre vacío', () => {
    const codigo = leer('src/components/SesionEstudioModal.jsx');
    expect(codigo).toMatch(/disabled=\{!nombreNuevaMateria\.trim\(\)\}/);
    expect(codigo).toMatch(/botonNuevaMateriaDesactivado: \{ backgroundColor: TOKENS\.colors\.accentDisabled \}/);
  });

  test('(b) «Otro día» con fecha corta visible y la larga como nombre', () => {
    const codigo = leer('src/components/cambioFisico/ModalAnotarPeso.jsx');
    expect(codigo).toMatch(/etiqueta=\{diaCorto\(dia\)\}/);
    expect(codigo).toMatch(/etiquetaAccesible=\{fechaEncabezado\(dia, hoy\)\}/);
  });

  test('(c) valor de la semana fuera de la columna y barras con ≥ 3:1 en ambos temas', async () => {
    await render(
      <EstadisticasEstudioCard
        sesiones={[{ id: 'a', fecha: '2026-11-28', minutos: 61, materiaId: 'm1' }]}
        obtenerMateriaPorId={(id) => ({ id, nombre: 'Matemáticas' })}
        fechaHoy="2026-11-28"
      />
    );
    const valor = screen.getByTestId('valor-semana-elegida', { includeHiddenElements: true });
    expect(valor.props.numberOfLines).toBeUndefined();
    const barra = plano(screen.getByTestId('barra-semana-0', { includeHiddenElements: true }).props.style);
    expect(barra.backgroundColor).toBe(C.borderControl);
    expect(contraste(OSCURO.borderControl, OSCURO.canvas)).toBeGreaterThanOrEqual(3);
    expect(contraste(PALETA_CLARA.borderControl, PALETA_CLARA.canvas)).toBeGreaterThanOrEqual(3);
  });

  test('(d) día futuro compacto con borde sólido visible y sin opacidad', async () => {
    await render(<HeatmapDayCell fechaStr="2026-12-20" dia={20} isFuture />);
    const celda = screen.getByRole('button', { name: /día futuro/ });
    const estilo = plano(celda.props.style);
    expect(estilo.borderColor).toBe(C.borderStrong);
    expect(estilo.backgroundColor).toBe(C.surface);
    expect(estilo.opacity === undefined || estilo.opacity === 1).toBe(true);
  });
});
