/**
 * Spec 287: cabecera que se encoge al bajar (título dentro de la lista y barra compacta fija),
 * engranaje sin caja y día elegido con raya en la tira de semana.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import fs from 'fs';
import path from 'path';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MenuBienvenida from '../src/components/MenuBienvenida';
import EntrenamientosView from '../src/components/EntrenamientosView';
import NutricionView from '../src/components/NutricionView';
import CambioFisicoView from '../src/components/CambioFisicoView';
import EstudioConCrono from '../test-utils/EstudioConCrono';
import SelectorSemanal from '../src/components/SelectorSemanal';
import { BarraCompacta, EncabezadoPantalla } from '../src/components/base';
import { UMBRAL_CABECERA, debeCompactar, useCabeceraEncogible } from '../src/utils/cabeceraEncogible';
import { obtenerFechaLocal } from '../src/services/storage';
import { TOKENS } from '../src/theme/tokens';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);
jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/components/SesionEstudioModal', () => () => null);
jest.mock('../src/components/GestionMateriasModal', () => () => null);
jest.mock('../src/components/DetalleSesionEstudioModal', () => () => null);

const C = TOKENS.colors;
const HOY = obtenerFechaLocal();
const PERFIL = {
  nombre: 'Ian',
  sexo: 'Hombre',
  fechaNacimiento: '1996-05-10',
  alturaCm: 178,
  pesoKgBase: 80,
  fechaInicioEntreno: '2024-02-01',
  objetivo: 'Recomposición',
  onboardingCompletado: true,
};
const leer = (r) => fs.readFileSync(path.join(process.cwd(), r), 'utf8');
const evento = (y) => ({
  nativeEvent: {
    contentOffset: { x: 0, y },
    contentSize: { width: 400, height: 3000 },
    layoutMeasurement: { width: 400, height: 800 },
  },
});
const ajustes = () => screen.queryAllByRole('button', { name: 'Abrir configuración' });

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('CA-1: useCabeceraEncogible', () => {
  test('debeCompactar solo por encima del umbral', () => {
    expect(debeCompactar(0, 64)).toBe(false);
    expect(debeCompactar(64, 64)).toBe(false);
    expect(debeCompactar(65, 64)).toBe(true);
    expect(debeCompactar(200)).toBe(UMBRAL_CABECERA < 200);
  });

  test('el hook cambia al cruzar el umbral y reiniciar lo devuelve a falso', async () => {
    const { result } = await renderHook(() => useCabeceraEncogible());
    expect(result.current.compacta).toBe(false);
    await act(async () => result.current.onScroll(evento(10)));
    expect(result.current.compacta).toBe(false);
    await act(async () => result.current.onScroll(evento(200)));
    expect(result.current.compacta).toBe(true);
    await act(async () => result.current.reiniciar());
    expect(result.current.compacta).toBe(false);
  });
});

describe('CA-2: BarraCompacta', () => {
  test('visible: título como header y botón de la acción', async () => {
    const onPress = jest.fn();
    await render(<BarraCompacta titulo="Entrenos" visible accion={{ icono: 'settings', etiqueta: 'Abrir configuración', onPress }} />);
    expect(screen.getByRole('header', { name: 'Entrenos' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir configuración' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('oculta: sin toques y fuera del lector de pantalla', async () => {
    await render(<BarraCompacta titulo="Entrenos" visible={false} accion={{ icono: 'settings', etiqueta: 'Abrir configuración', onPress: jest.fn() }} />);
    expect(screen.queryByRole('header')).toBeNull();
    expect(ajustes()).toHaveLength(0);
    const cabecera = screen.getByRole('header', { name: 'Entrenos', includeHiddenElements: true });
    let nodo = cabecera;
    while (nodo && nodo.props.pointerEvents === undefined) nodo = nodo.parent;
    expect(nodo.props.pointerEvents).toBe('none');
    expect(nodo.props.accessibilityElementsHidden).toBe(true);
    expect(nodo.props.importantForAccessibility).toBe('no-hide-descendants');
    expect(nodo.props['aria-hidden']).toBe(true);
  });
});

const VISTAS = [
  ['Inicio', 'scroll-inicio', (f) => <MenuBienvenida fechaHoy={HOY} entrenamientos={[]} resumenAnual={{}} perfilUsuario={PERFIL} onAbrirConfiguracion={f} />],
  ['Entrenos', 'lista-entrenos', (f) => <EntrenamientosView entrenamientos={[]} onAbrirAjustes={f} />],
  ['Nutrición', 'lista-nutricion', (f) => <NutricionView comidasExternas={[]} perfilUsuario={PERFIL} onAbrirAjustes={f} />],
  ['Físico', 'lista-fisico', (f) => <CambioFisicoView cambiosExternos={[]} perfilExterno={PERFIL} perfilUsuario={PERFIL} onAbrirAjustes={f} />],
  ['Estudio', 'lista-estudio', (f) => <EstudioConCrono sesionesExternas={[]} materiasExternas={[]} datosCargados onAbrirAjustes={f} />],
];

describe('CA-3 y CA-4: el título va dentro de la lista y la barra compacta aparece al bajar', () => {
  it.each(VISTAS)('%s', async (_nombre, testID, crear) => {
    const abrir = jest.fn();
    await render(crear(abrir));
    await act(async () => {});
    const lista = screen.getByTestId(testID);
    expect(lista.props.scrollEventThrottle).toBe(16);
    // El título grande se pinta dentro del contenedor desplazable.
    const titulo = screen.getAllByRole('header').find((h) => h.props['aria-level'] === 1);
    let nodo = titulo;
    while (nodo && nodo !== lista) nodo = nodo.parent;
    expect(nodo).toBe(lista);
    expect(ajustes()).toHaveLength(1);

    await fireEvent.scroll(lista, evento(200));
    expect(ajustes()).toHaveLength(2);
    await fireEvent.press(ajustes()[1]);
    expect(abrir).toHaveBeenCalledTimes(1);

    await fireEvent.scroll(lista, evento(0));
    expect(ajustes()).toHaveLength(1);
    await screen.unmount();
  });

  it('Estudio: al cambiar de día la barra compacta se oculta', async () => {
    await render(<EstudioConCrono sesionesExternas={[]} materiasExternas={[]} datosCargados onAbrirAjustes={jest.fn()} />);
    await act(async () => {});
    await fireEvent.scroll(screen.getByTestId('lista-estudio'), evento(200));
    expect(ajustes()).toHaveLength(2);
    await fireEvent.press(screen.getByRole('button', { name: 'Semana anterior' }));
    await act(async () => {});
    expect(ajustes()).toHaveLength(1);
  });
});

describe('CA-5: la regla de pantalla baja deja de usarse en las pestañas', () => {
  test('Nutrición, Entrenos y Estudio no importan usePantallaBaja; Live Mode sigue con sus constantes', () => {
    ['NutricionView', 'EntrenamientosView', 'EstudioView'].forEach((v) => {
      expect(leer(`src/components/${v}.jsx`)).not.toMatch(/usePantallaBaja/);
    });
    expect(leer('src/components/LiveModeModal.jsx')).toMatch(/from '\.\.\/utils\/pantallaBaja'/);
  });
});

describe('CA-6: engranaje y volver sin caja', () => {
  test('sin fondo ni borde en reposo, 44 × 44', async () => {
    await render(
      <EncabezadoPantalla
        titulo="Entrenos"
        accion={{ icono: 'settings', etiqueta: 'Abrir configuración', onPress: jest.fn() }}
        volver={{ etiqueta: 'Volver', onPress: jest.fn() }}
      />
    );
    ['Abrir configuración', 'Volver'].forEach((name) => {
      const estilo = StyleSheet.flatten(screen.getByRole('button', { name }).props.style);
      expect(estilo.backgroundColor).toBeUndefined();
      expect(estilo.borderWidth).toBeUndefined();
      expect(estilo.width).toBe(TOKENS.touchTarget.iconButtonSize);
      expect(estilo.height).toBe(TOKENS.touchTarget.iconButtonSize);
    });
    expect(leer('src/components/base/EncabezadoPantalla.jsx')).toMatch(/accionPulsada: \{ backgroundColor: C\.surfaceInteractive \}/);
  });
});

describe('CA-7: día elegido con raya, sin bloque blanco', () => {
  test('elegido: sin fondo, número en textPrimary y raya salvia de 2 px', async () => {
    await render(<SelectorSemanal fechaSeleccionada={HOY} onSeleccionarFecha={jest.fn()} />);
    const elegido = screen.getByRole('radio', { checked: true });
    expect(StyleSheet.flatten(elegido.props.style).backgroundColor).toBeUndefined();
    const hijos = elegido.children.filter((h) => typeof h !== 'string');
    const numero = hijos.find((h) => h.props.children === new Date().getDate());
    expect(StyleSheet.flatten(numero.props.style).color).toBe(C.textPrimary);
    const raya = StyleSheet.flatten(hijos[hijos.length - 1].props.style);
    expect(raya.height).toBe(2);
    expect(raya.backgroundColor).toBe(C.accent);
  });

  test('hoy sin elegir: raya borderStrong y sin borde de celda', () => {
    const src = leer('src/components/SelectorSemanal.jsx');
    expect(src).toMatch(/indicadorHoy: \{\s*backgroundColor: TOKENS\.colors\.borderStrong/);
    expect(src).not.toMatch(/celdaHoy|celdaSeleccionada/);
  });
});
