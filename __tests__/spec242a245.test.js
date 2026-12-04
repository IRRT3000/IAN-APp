/** Specs 242 a 245: decisiones de Ian del 2026-12-02. */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { escalaEtiquetaPestanas, pestanasSoloIcono } from '../src/utils/barraPestanas';
import { esPantallaBaja } from '../src/utils/pantallaBaja';
import { ALTO_PANTALLA_BAJA, ESCALA_PIE_COMPACTO } from '../src/components/LiveModeModal';
import { STORAGE_KEY_PERFIL, marcarOnboardingSaltado } from '../src/services/storage';

const leer = (r) => fs.readFileSync(path.join(process.cwd(), r), 'utf8');
const ETIQUETAS = ['Inicio', 'Entrenos', 'Nutrición', 'Físico', 'Estudio'];

describe('Spec 242: aviso arriba', () => {
  test('CA-1 y CA-3: top bajo la cabecera, sin bottom; App pasa insetsTop', () => {
    const src = leer('src/components/base/AvisoDeshacer.jsx');
    expect(src).toMatch(/top: insetsTop \+ TOKENS\.spacing\.ms \+ TOKENS\.touchTarget\.iconButtonSize \+ TOKENS\.spacing\.md/);
    expect(src).not.toMatch(/bottom: altoBarraPestanas/);
    expect(leer('App.js')).toMatch(/<AvisoDeshacer insetsTop=\{insets\.top\} \/>/);
  });
});

describe('Spec 243: tope de las etiquetas', () => {
  test('CA-1: la mayor escala que cabe, entre 1 y 1,2', () => {
    expect(escalaEtiquetaPestanas({ anchoVentana: 540, escala: 2, etiquetas: ETIQUETAS })).toBe(1.2);
    const e320 = escalaEtiquetaPestanas({ anchoVentana: 320, escala: 2, etiquetas: ETIQUETAS });
    expect(e320).toBeGreaterThanOrEqual(1);
    expect(pestanasSoloIcono({ anchoVentana: 320, escala: e320, etiquetas: ETIQUETAS })).toBe(false);
    expect(escalaEtiquetaPestanas({ anchoVentana: 100, escala: 2, etiquetas: ETIQUETAS })).toBe(1);
  });
});

describe('Spec 244: salir del alta conserva el nombre', () => {
  beforeEach(() => AsyncStorage.clear());
  test('CA-3: el nombre se guarda si el perfil no tiene uno', async () => {
    await marcarOnboardingSaltado('  Gaby ');
    const p = JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_PERFIL));
    expect(p.nombre).toBe('Gaby');
    expect(p.onboardingSaltado).toBe(true);
  });
  test('sin nombre, o con uno ya guardado, no cambia', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify({ nombre: 'Ana' }));
    await marcarOnboardingSaltado('Otra');
    expect(JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_PERFIL)).nombre).toBe('Ana');
    await AsyncStorage.clear();
    await marcarOnboardingSaltado('   ');
    expect('nombre' in JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_PERFIL))).toBe(false);
  });
});

describe('Spec 245: pantalla baja', () => {
  test('CA-1: alto < 700 o escala ≥ 1,3; Live Mode reexporta las mismas constantes', () => {
    expect(esPantallaBaja(640, 1)).toBe(true);
    expect(esPantallaBaja(915, 1.3)).toBe(true);
    expect(esPantallaBaja(915, 1)).toBe(false);
    expect([ALTO_PANTALLA_BAJA, ESCALA_PIE_COMPACTO]).toEqual([700, 1.3]);
  });
  // Spec 287: la cabecera va siempre dentro de la lista, con cualquier alto de pantalla.
  test('CA-2: Nutrición y Entrenos ponen la cabecera dentro de la lista', () => {
    ['src/components/NutricionView.jsx', 'src/components/EntrenamientosView.jsx'].forEach((r) => {
      const src = leer(r);
      expect(src).not.toMatch(/pantallaBaja/);
      expect(src).toMatch(/<View>\s*\{cabeceraPantalla\}/);
    });
  });
});
