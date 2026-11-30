/**
 * Spec 137: web, foco y pantallas apretadas (testers Carla y Ramón).
 * W1: sin anillo de foco en los títulos enfocados por programa. W2: el foco vuelve al control que abrió el modal.
 * W3: el cierre de Configuración dura 200 ms. W4: los 7 días caben a 320 px con «Más grande».
 * W5: chip del objetivo, «Escanear código de barras» y «Empiezas» con «Más grande».
 * Las mediciones en el navegador (Playwright) están en specs/137-arreglos-web-pantallas/spec.md.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import * as RN from 'react-native';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { crearGestorModales } from '../src/utils/gestorModales';
import { Boton, Chip, FilaMetricas } from '../src/components/base';
import { fijarTamanoTexto } from '../src/utils/estadoPantalla';
import { TOKENS } from '../src/theme/tokens';

const fs = require('fs');
const leer = (ruta) => fs.readFileSync(require('path').resolve(ruta), 'utf8');

const ventana = (dim = {}) =>
  jest.spyOn(RN.Dimensions, 'get').mockReturnValue({ width: 390, height: 844, scale: 2, fontScale: 1, ...dim });

afterEach(() => {
  fijarTamanoTexto('normal');
  jest.restoreAllMocks();
});

describe('W1 (CA-1): sin contorno en títulos enfocados por programa', () => {
  const html = leer('public/index.html');

  test('la plantilla web quita el contorno solo a los títulos', () => {
    // Spec 144: la regla lleva también :focus-visible y !important para ganar al anillo grueso.
    const regla = html.match(/([^{}]*)\{\s*outline:\s*none !important;\s*\}/);
    expect(regla).not.toBeNull();
    const selectores = regla[1].split(',').map((s) => s.replace(/\/\*[\s\S]*?\*\//g, '').trim());
    expect(selectores).toEqual([
      'h1:focus',
      'h1:focus-visible',
      'h2:focus',
      'h2:focus-visible',
      'h3:focus',
      'h3:focus-visible',
      '[role="heading"][tabindex="-1"]:focus',
      '[role="heading"][tabindex="-1"]:focus-visible',
    ]);
  });

  test('no se quita el contorno a todo tabindex=-1 ni a los controles', () => {
    expect(html).not.toMatch(/(^|[\s,}])\[tabindex="-1"\]:focus/);
    expect(html).not.toMatch(/(button|\[role="button"\]|\*)\s*:focus[^{]*\{\s*outline:\s*none/);
  });
});

describe('W2 (CA-2): el foco vuelve al control que abrió el modal', () => {
  const crearRaiz = () => ({ inert: false, setAttribute: () => {}, removeAttribute: () => {} });
  const crearNodo = (nombre, extra = {}) => ({ nombre, tagName: 'BUTTON', isConnected: true, focus: jest.fn(), ...extra });

  test('abrir(id, opener) usa el opener aunque el foco ya esté dentro del modal', () => {
    const opener = crearNodo('Registrar cardio');
    const tituloModal = crearNodo('título del modal', { tagName: 'H2' });
    const g = crearGestorModales({ obtenerRaiz: crearRaiz, obtenerActivo: () => tituloModal, programar: () => {} });
    g.abrir('cardio', opener);
    g.cerrar('cardio');
    expect(opener.focus).toHaveBeenCalledTimes(1);
    expect(tituloModal.focus).not.toHaveBeenCalled();
  });

  test.each([
    ['desconectado', { isConnected: false }],
    ['body', { tagName: 'BODY' }],
  ])('si el opener está %s, usa obtenerActivo()', (_, extra) => {
    const opener = crearNodo('opener', extra);
    const activo = crearNodo('activo');
    const g = crearGestorModales({ obtenerRaiz: crearRaiz, obtenerActivo: () => activo, programar: () => {} });
    g.abrir('a', opener);
    g.cerrar('a');
    expect(activo.focus).toHaveBeenCalledTimes(1);
    expect(opener.focus).not.toHaveBeenCalled();
  });

  test('sin opener, igual que antes (obtenerActivo)', () => {
    const activo = crearNodo('activo');
    const g = crearGestorModales({ obtenerRaiz: crearRaiz, obtenerActivo: () => activo, programar: () => {} });
    g.abrir('a');
    g.cerrar('a');
    expect(activo.focus).toHaveBeenCalledTimes(1);
  });

  test('ModalAccesible guarda el foco previo en un efecto de layout y lo pasa al gestor', () => {
    const fuente = leer('src/components/ModalAccesible.jsx');
    expect(fuente).toMatch(/useLayoutEffect\(\(\) => \{\s*if \(!visible[^}]*\) return;\s*openerRef\.current = document\.activeElement;/);
    expect(fuente).toMatch(/gestor\.abrir\(id, openerRef\.current\)/);
  });
});

describe('W3 (CA-3): el cierre de Configuración dura 200 ms', () => {
  const fuente = leer('src/components/PanelConfiguracionLateral.jsx');
  const cierre = fuente.slice(fuente.indexOf('const cerrarDrawer = useCallback'), fuente.indexOf('}, [ANCHO_DRAWER, translateX'));

  test('deslizamiento y fundido con withTiming de 200 ms; finalizarCierre en el callback del deslizamiento', () => {
    expect(fuente).toMatch(/const DURACION_CIERRE_MS = 200;/);
    expect(cierre).toMatch(/opacityBackdrop\.value = withTiming\(0, \{ duration: DURACION_CIERRE_MS \}\)/);
    expect(cierre).toMatch(/translateX\.value = withTiming\(\s*ANCHO_DRAWER,\s*\{ duration: DURACION_CIERRE_MS \},\s*\(finished\) => \{\s*if \(finished\) \{\s*runOnJS\(finalizarCierre\)\(\);/);
    expect(cierre).not.toMatch(/withSpring/);
    expect(cierre).toMatch(/if \(cerrandoRef\.current\) return;/);
  });

  test('la apertura sigue con su resorte (Spec 157: más ágil, ~260 ms)', () => {
    expect(fuente).toMatch(/translateX\.value = withSpring\(0, \{\s*damping: 25,\s*stiffness: 220,/);
  });

  test('el gesto de arrastre cierra por cerrarDrawer', () => {
    expect(fuente).toMatch(/\.onEnd\(\(event\) => \{\s*if \([^)]*\) \{\s*runOnJS\(cerrarDrawer\)\(\);/);
  });
});

describe('W4 (CA-4): los 7 días caben a 320 px', () => {
  test('ancho mínimo de 36 por día: 7 × 36 + 6 huecos ≤ 280 (320 menos los márgenes de 20)', () => {
    const fuente = leer('src/components/SelectorSemanal.jsx');
    const minimo = Number(fuente.match(/envoltorioCelda: \{\s*flex: 1,\s*minWidth: (\d+),/)[1]);
    expect(minimo).toBe(36);
    expect(7 * minimo + 6 * TOKENS.spacing.xs).toBeLessThanOrEqual(320 - 2 * 20);
  });
});

describe('W5 (CA-5): letra «Más grande»', () => {
  const textoDe = () => screen.getByText('Escanear código de barras');
  /** La fila del botón: el primer antecesor con `flexDirection: 'row'`. */
  const filaDe = (nodo) => {
    let actual = nodo.parent;
    while (actual && StyleSheet.flatten(actual.props.style)?.flexDirection !== 'row') actual = actual.parent;
    return actual;
  };

  test('Boton: con letra normal, una línea como siempre', async () => {
    ventana();
    await render(<Boton texto="Escanear código de barras" onPress={() => {}} />);
    const texto = textoDe();
    expect(texto.props.numberOfLines).toBe(1);
    expect(StyleSheet.flatten(texto.props.style).textAlign).toBeUndefined();
  });

  test('Boton: con «Más grande», hasta dos líneas centradas y la fila no pasa del ancho del botón', async () => {
    ventana();
    fijarTamanoTexto('muy_grande');
    await render(<Boton texto="Escanear código de barras" onPress={() => {}} />);
    const texto = textoDe();
    expect(texto.props.numberOfLines).toBe(2);
    expect(StyleSheet.flatten(texto.props.style).textAlign).toBe('center');
    expect(StyleSheet.flatten(filaDe(texto).props.style).maxWidth).toBe('100%');
  });

  const rellenoChip = () => {
    const nodo = screen.getByRole('radio', { name: 'Objetivo Perder grasa y ganar músculo' });
    return StyleSheet.flatten(nodo.props.style).paddingVertical;
  };

  test('Chip: con letra normal, sin relleno vertical (igual que antes)', async () => {
    ventana();
    await render(<Chip etiqueta="Perder grasa y ganar músculo" etiquetaAccesible="Objetivo Perder grasa y ganar músculo" />);
    expect(rellenoChip()).toBeUndefined();
  });

  test('Chip: con «Más grande», relleno vertical de 4', async () => {
    ventana();
    fijarTamanoTexto('muy_grande');
    await render(<Chip etiqueta="Perder grasa y ganar músculo" etiquetaAccesible="Objetivo Perder grasa y ganar músculo" />);
    expect(rellenoChip()).toBe(TOKENS.spacing.xs);
  });

  const ITEMS = [
    { clave: 'a', etiqueta: 'Edad', valor: '16' },
    { clave: 'b', etiqueta: 'Experiencia', valor: 'Empiezas' },
  ];
  const bases = () => screen.toJSON().children.map((c) => StyleSheet.flatten(c.props.style).flexBasis);

  test.each([
    ['muy_grande', 320, '100%'],
    ['muy_grande', 360, '47%'],
    ['grande', 320, '47%'],
    ['normal', 320, '47%'],
  ])('rejilla de «Tu perfil» con %s a %s px → celdas al %s', async (tamano, width, esperado) => {
    ventana({ width });
    fijarTamanoTexto(tamano);
    await render(<FilaMetricas columnas={2} items={ITEMS} />);
    expect(bases()).toEqual([esperado, esperado]);
  });
});
