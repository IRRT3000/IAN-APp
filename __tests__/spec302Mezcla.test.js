/**
 * Spec 302: la mezcla (lo que pidieron los testers). Parte A: que se vea qué se toca (CA-1 a CA-5).
 * Renders de `TarjetaSiguienteAccion`, `TarjetaCheckin` y `SelectorSemanal`; lectura estática de los estilos
 * y botones donde el render es caro (Entrenos, Inicio completo, «Nueva sesión» de Estudio).
 * Parte B: que no se vea vacía (CA-6 a CA-9). Renders de Nutrición y de `BotonIA`; estático en Entrenos.
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import TarjetaSiguienteAccion from '../src/components/inicio/TarjetaSiguienteAccion';
import TarjetaCheckin from '../src/components/inicio/TarjetaCheckin';
import SelectorSemanal from '../src/components/SelectorSemanal';
import NutricionView from '../src/components/NutricionView';
import BotonIA, { DETALLE_FILA_SIN_CLAVE } from '../src/components/base/BotonIA';
import * as alertas from '../src/utils/alertUtils';
import * as sonidos from '../src/services/sonidos';
import { STORAGE_KEY_COMIDAS, STORAGE_KEY_META_NUTRICION, obtenerFechaLocal } from '../src/services/storage';
import { TOKENS } from '../src/theme/tokens';

const C = TOKENS.colors;
const JUEVES = '2026-12-03';
const plano = (estilo) => StyleSheet.flatten(typeof estilo === 'function' ? estilo({ pressed: false }) : estilo) || {};
const leer = (relativo) => fs.readFileSync(path.resolve(relativo), 'utf8');
const bloqueEstilo = (codigo, nombre) => {
  const fuente = codigo.replace(/\r\n/g, '\n');
  const una = fuente.match(new RegExp(`\\n  ${nombre}: \\{([^\\n]*)\\},\\n`));
  if (una) return una[1];
  const m = fuente.match(new RegExp(`\\n  ${nombre}: \\{\\n([\\s\\S]*?)\\n  \\},\\n`));
  return m ? m[1] : null;
};
// Textos anfitriones dentro de un nodo (RNTL 14 no tiene `findAll` en los elementos anfitriones).
const textosDe = (nodo) =>
  (nodo.children || []).flatMap((h) => (typeof h === 'string' ? [] : h.type === 'Text' ? [h] : textosDe(h)));

beforeEach(() => AsyncStorage.clear());

describe('CA-1: atajos secundarios de Entrenos', () => {
  test('Rutinas, Cardio y Catálogo conservan sus textos, iconos y etiquetas', () => {
    const codigo = leer('src/components/EntrenamientosView.jsx');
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
    expect(bloqueEstilo(codigo.replace(/\r\n/g, '\n'), 'filaSecundarios')).toMatch(/flexDirection: 'row'.*flexWrap: 'wrap'.*gap: M\.botones\.separacionAcciones/);
  });
});

describe('CA-2: frase de Inicio destacada', () => {
  const sugerencia = { texto: 'Hoy toca entrenar', accion: { id: 'entreno', icono: 'activity', texto: 'Ir a Entrenos' } };

  test('raya izquierda salvia sin fondo ni radio y acción en chip tenue', async () => {
    await render(
      <TarjetaSiguienteAccion
        sugerencia={sugerencia}
        fechaHoy={JUEVES}
        manejadores={{ entreno: jest.fn() }}
      />
    );
    const raiz = screen.getByTestId('siguiente-accion').parent;
    const e = plano(raiz.props.style);
    expect(e.borderLeftWidth).toBe(TOKENS.borders.widthFocus);
    expect(e.borderLeftColor).toBe(C.accent);
    expect(e.paddingLeft).toBe(TOKENS.spacing.md);
    expect(e.backgroundColor).toBeUndefined();
    expect(e.borderRadius).toBeUndefined();
    const fuente = leer('src/components/inicio/TarjetaSiguienteAccion.jsx');
    const botones = [...fuente.matchAll(/<Boton\b([\s\S]*?)\/>/g)].map((m) => m[1]);
    expect(botones[0]).toMatch(/variante="secundario"/);
    expect(botones[0]).toMatch(/texto=\{accion\.texto\}/);
    expect(screen.getByRole('button', { name: 'Ir a Entrenos' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Resumen del día' })).toBeNull();
  });
});

describe('CA-3: «Hoy te falta» con iconos', () => {
  test('cada fila lleva el icono de su anillo y se pasa a FilaLista', () => {
    const codigo = leer('src/components/MenuBienvenida.jsx');
    const bloque = codigo.match(/const filasPendientes = \{([\s\S]*?)\n  \};/)[1];
    for (const [clave, titulo, icono, etiqueta] of [
      ['entreno', 'Entreno', "'activity'", 'Falta entreno: ir a Entrenos'],
      // Spec 309 (CA-4): la comida usa el mapa de iconos (`coffee`).
      ['comida', 'Comida', 'ICONOS.comida', 'Falta comida: ir a Nutrición'],
      ['animo', 'Ánimo', "'smile'", 'Falta ánimo: anotar ánimo y sueño'],
      ['sueno', 'Sueño', "'moon'", 'Falta sueño: anotar ánimo y sueño'],
    ]) {
      const fila = bloque.match(new RegExp(`\\n    ${clave}: \\{([^\\n]*)\\},`))[1];
      expect(fila).toContain(`titulo: '${titulo}'`);
      expect(fila).toContain(`icono: ${icono}`);
      expect(fila).toContain(`etiqueta: '${etiqueta}'`);
    }
    expect(codigo).toMatch(/<FilaLista[\s\S]*?icono=\{filasPendientes\[clave\]\.icono\}/);
  });
});

describe('CA-4: opciones como chips', () => {
  test('ánimo 1–5: chips tenues; el elegido en accentWhite con número y nombre en textInverse', async () => {
    await render(<TarjetaCheckin checkinHoy={{ animo: 4 }} fechaHoy={JUEVES} onGuardar={jest.fn()} />);
    const radios = within(screen.getByTestId('animos')).getAllByRole('radio');
    expect(radios).toHaveLength(5);
    radios.forEach((r) => {
      const e = plano(r.props.style);
      expect(e.borderRadius).toBe(TOKENS.radii.md);
      expect(e.borderBottomWidth).toBeUndefined();
      expect(e.borderWidth).toBeUndefined();
      expect(e.minHeight).toBeGreaterThanOrEqual(TOKENS.touchTarget.minSize);
    });
    const elegido = screen.getByRole('radio', { name: 'Ánimo: 4 de 5, Bien' });
    expect(elegido.props.accessibilityState?.checked ?? elegido.props['aria-checked']).toBe(true);
    expect(plano(elegido.props.style).backgroundColor).toBe(C.accentWhite);
    const textos = textosDe(elegido);
    expect(textos.length).toBeGreaterThanOrEqual(2);
    textos.forEach((t) => expect(plano(t.props.style).color).toBe(C.textInverse));
    const otro = screen.getByRole('radio', { name: /^Ánimo: 3 de 5/ });
    expect(plano(otro.props.style).backgroundColor).toBe(C.surfaceInteractive);
    textosDe(otro).forEach((t) => expect(plano(t.props.style).color).not.toBe(C.textInverse));
  });

  test('comprensión de «Nueva sesión»: chip tenue con radio md; la activa en accentWhite con texto textInverse', () => {
    const codigo = leer('src/components/SesionEstudioModal.jsx');
    const opcion = bloqueEstilo(codigo, 'opcionComprension');
    expect(opcion).toMatch(/backgroundColor: TOKENS\.colors\.surfaceInteractive/);
    expect(opcion).toMatch(/borderRadius: TOKENS\.radii\.md/);
    expect(opcion).toMatch(/minHeight: TOKENS\.touchTarget\.minSize/);
    expect(opcion).not.toMatch(/border(Width|Color)/);
    expect(bloqueEstilo(codigo, 'opcionComprensionActiva')).toMatch(/backgroundColor: TOKENS\.colors\.accentWhite/);
    expect(bloqueEstilo(codigo, 'textoOpcionComprensionActiva')).toMatch(/color: TOKENS\.colors\.textInverse/);
  });
});

describe('CA-5: día elegido en píldora', () => {
  test('elegido: píldora accentWhite radio md, textos y punto en textInverse, raya transparente', async () => {
    const hoy = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const HOY = `${hoy.getFullYear()}-${pad(hoy.getMonth() + 1)}-${pad(hoy.getDate())}`;
    await render(<SelectorSemanal fechaSeleccionada={HOY} onSeleccionarFecha={jest.fn()} diasConActividad={[HOY]} />);
    const elegido = screen.getByRole('radio', { checked: true });
    const e = plano(elegido.props.style);
    expect(e.backgroundColor).toBe(C.accentWhite);
    expect(e.borderRadius).toBe(TOKENS.radii.md);
    const textos = textosDe(elegido);
    expect(textos).toHaveLength(2);
    textos.forEach((t) => expect(plano(t.props.style).color).toBe(C.textInverse));
    const vistas = elegido.children.filter((h) => typeof h !== 'string' && h.type === 'View');
    const punto = plano(vistas[vistas.length - 2].props.style);
    expect(punto.backgroundColor).toBe(C.textInverse);
    const raya = plano(vistas[vistas.length - 1].props.style);
    expect(raya.height).toBe(TOKENS.borders.widthFocus);
    expect(raya.backgroundColor).toBe('transparent');
    // Los días sin elegir no cambian: sin fondo.
    screen.getAllByRole('radio', { checked: false }).forEach((r) => {
      expect(plano(r.props.style).backgroundColor).toBeUndefined();
    });
  });

  test('«Hoy» sin elegir conserva su raya borderStrong', () => {
    const codigo = leer('src/components/SelectorSemanal.jsx').replace(/\r\n/g, '\n');
    expect(bloqueEstilo(codigo, 'indicadorHoy')).toMatch(/backgroundColor: TOKENS\.colors\.borderStrong/);
    expect(codigo).toMatch(/item\.esHoy && !seleccionado && styles\.indicadorHoy/);
  });
});

// ---------- Parte B ----------
const PERFIL = {
  sexo: 'Hombre',
  pesoKgActual: 80,
  alturaCm: 180,
  fechaNacimiento: '1996-01-01',
  objetivo: 'Mantenimiento',
  onboardingCompletado: true,
};
const SIN_PERFIL = { sexo: 'Hombre', pesoKgActual: 80, alturaCm: 180, fechaNacimiento: '1996-01-01' };
const OCULTOS = { includeHiddenElements: true };
const sembrarNutricion = async ({ meta = { modo: 'manual', calorias: 2810, proteinas: 159, carbohidratos: 368, grasas: 78 } } = {}) => {
  if (meta) await AsyncStorage.setItem(STORAGE_KEY_META_NUTRICION, JSON.stringify(meta));
  await AsyncStorage.setItem(
    STORAGE_KEY_COMIDAS,
    JSON.stringify([
      { id: 'c1', fecha: obtenerFechaLocal(), tipo: 'Comida', nombre: 'Pollo', calorias: 1866, proteinas: 110, carbohidratos: 128, grasas: 95, uriFoto: '' },
    ])
  );
};

describe('CA-6: macros en tres columnas con barra', () => {
  beforeEach(() => jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {}));
  afterEach(() => jest.restoreAllMocks());

  test('con meta: nombre, cifra y barra por columna; exceso como texto; una sola lectura', async () => {
    await sembrarNutricion();
    await render(<NutricionView perfilUsuario={PERFIL} />);
    const linea = await screen.findByTestId('linea-macros');
    expect(linea.type).toBe('View');
    expect(linea.props.accessible).toBe(true);
    expect(linea.props.accessibilityRole).toBe('image');
    expect(linea.props.accessibilityLabel).toBe(
      'Proteína 110 de 159 g, Carbos 128 de 368 g, Grasa 95 de 78 g, 17 g por encima de la meta'
    );
    expect(plano(linea.props.style).flexDirection).toBe('row');
    const columnas = linea.children.filter((h) => typeof h !== 'string');
    expect(columnas).toHaveLength(3);
    const esperado = [
      ['Proteína', '110 / 159 g', 110, 159],
      ['Carbos', '128 / 368 g', 128, 368],
      ['Grasa', /^95 \/ 78 g/, 95, 78],
    ];
    columnas.forEach((col, i) => {
      const [nombre, cifra, valor, meta] = esperado[i];
      expect(plano(col.props.style).flex).toBe(1);
      expect(col.props.importantForAccessibility).toBe('no-hide-descendants');
      expect(col.props.accessibilityElementsHidden).toBe(true);
      expect(col.props['aria-hidden']).toBe(true);
      expect(within(col).getByText(nombre, OCULTOS)).toBeTruthy();
      expect(within(col).getByText(cifra, OCULTOS)).toBeTruthy();
      const barra = within(col).getByRole('progressbar', OCULTOS);
      expect(barra.props.accessibilityLabel).toBeUndefined();
      expect(barra.props['aria-valuenow']).toBe(Math.min(valor, meta));
      expect(barra.props['aria-valuemax']).toBe(meta);
      expect(plano(barra.props.style).height).toBe(TOKENS.maqueta.barras.altoMacro);
    });
    // Exceso como texto junto a la cifra, sin color de error.
    const exceso = within(columnas[2]).getByText('+17 g', OCULTOS);
    expect(plano(exceso.props.style).color).not.toBe(C.danger);
    expect(within(columnas[0]).queryByText(/^\+/, OCULTOS)).toBeNull();
    // Con la Spec 289: pasarse es neutro (grasa 95/78 sin salvia); solo el macro cumplido va en salvia.
    const fondos = (nodo) => {
      const propios = [plano(nodo.props?.style).backgroundColor];
      return [...propios, ...(nodo.children || []).filter((h) => typeof h !== 'string').flatMap(fondos)];
    };
    expect(fondos(columnas[2])).not.toContain(C.accent);
    expect(fondos(columnas[1])).not.toContain(C.accent);
  });

  test('sin meta: solo gramos y sin barra', async () => {
    await sembrarNutricion({ meta: null });
    await render(<NutricionView perfilUsuario={SIN_PERFIL} onCompletarPerfil={jest.fn()} />);
    const linea = await screen.findByTestId('linea-macros');
    expect(linea.props.accessibilityLabel).toBe('Proteína 110 g, Carbos 128 g, Grasa 95 g');
    expect(within(linea).getByText('110 g', OCULTOS)).toBeTruthy();
    expect(within(linea).queryAllByRole('progressbar', OCULTOS)).toHaveLength(0);
  });

  test('estático: estilos de las columnas con tokens', () => {
    const codigo = leer('src/components/NutricionView.jsx').replace(/\r\n/g, '\n');
    expect(bloqueEstilo(codigo, 'lineaMacros')).toMatch(/flexDirection: 'row', gap: barras\.separacionMacros/);
    expect(bloqueEstilo(codigo, 'columnaMacro')).toMatch(/flex: 1, minWidth: 0/);
    expect(bloqueEstilo(codigo, 'nombreMacro')).toMatch(/T\.callout.*fontWeight: '700'/);
    expect(codigo).toMatch(/styles\.nombreMacro, \{ color: paleta\.tinta \}/);
  });
});

describe('CA-7: momentos vacíos solo con su título', () => {
  test('sin «Sin comidas aún»; el título vacío en tinta secundaria y con su «+»', async () => {
    jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
    await AsyncStorage.setItem(
      STORAGE_KEY_COMIDAS,
      JSON.stringify([{ id: 'c1', fecha: obtenerFechaLocal(), tipo: 'Desayuno', nombre: 'Avena', calorias: 500, uriFoto: '' }])
    );
    await render(<NutricionView perfilUsuario={PERFIL} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Ver por momento' }));
    const encabezados = await screen.findAllByRole('header');
    const comida = encabezados.find((h) => h.props.children === 'Comida');
    const desayuno = encabezados.find((h) => h.props.children === 'Desayuno · 500 kcal');
    expect(plano(comida.props.style).color).toBe(C.maqueta.tintaSecundaria);
    expect(plano(desayuno.props.style).color).toBe(C.maqueta.tinta);
    expect(screen.queryByText('Sin comidas aún', OCULTOS)).toBeNull();
    expect(screen.getByRole('button', { name: 'Añadir a Comida' })).toBeTruthy();
    expect(leer('src/components/NutricionView.jsx')).not.toMatch(/momentoVacio/);
    jest.restoreAllMocks();
  });
});

describe('CA-8: Entrenos vacío', () => {
  test('sin vista previa; quien ya entrenaba ve «Elegir una rutina» (list) y quien empieza, los planes en casa', () => {
    const codigo = leer('src/components/EntrenamientosView.jsx');
    const vacio = codigo.match(/<GuiaEstadoVacio\s+area="entrenos"\s+icono="activity"\s+titulo="Aún no hay ejercicios hoy\."([\s\S]*?)\/>/);
    expect(vacio).not.toBeNull();
    expect(codigo).not.toMatch(/vistaPrevia/);
    expect(vacio[1]).toMatch(
      /\? \{ icono: 'home', texto: 'Ver planes en casa', onPress: abrirRutinas \}\s*: \{ icono: 'list', texto: 'Elegir una rutina', onPress: abrirRutinas \}/
    );
  });
});

describe('CA-9: un solo aviso de IA', () => {
  let espiaAlerta;
  beforeEach(() => {
    espiaAlerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  test('fila sin clave: por defecto «Conecta la IA en Configuración»', async () => {
    await render(<BotonIA forma="fila" disponible={false} texto="Resumen de hoy" detalle="Analiza tu día" onPress={jest.fn()} />);
    const boton = screen.getByRole('button', { name: /^Resumen de hoy\. No disponible/ });
    expect(within(boton).getByText(DETALLE_FILA_SIN_CLAVE)).toBeTruthy();
    expect(DETALLE_FILA_SIN_CLAVE).toBe('Conecta la IA en Configuración');
  });

  test('detalleSinClave sustituye la segunda línea; sigue apagada y su toque avisa (lleva a Configuración)', async () => {
    const onPress = jest.fn();
    await render(
      <BotonIA
        forma="fila"
        disponible={false}
        texto="Plan de repaso"
        detalle="Qué repasar según tus últimos 14 días"
        detalleSinClave="Qué repasar según tus últimos 14 días"
        onPress={onPress}
      />
    );
    const boton = screen.getByRole('button', { name: /^Plan de repaso\. No disponible/ });
    expect(boton.props.accessibilityState?.disabled).toBe(true);
    expect(within(boton).getByText('Qué repasar según tus últimos 14 días')).toBeTruthy();
    expect(within(boton).queryByText(DETALLE_FILA_SIN_CLAVE)).toBeNull();
    await fireEvent.press(boton);
    expect(espiaAlerta).toHaveBeenCalledTimes(1);
    expect(onPress).not.toHaveBeenCalled();
  });

  test('TarjetaPlanRepaso pasa su mismo detalle como detalleSinClave', () => {
    const codigo = leer('src/components/estudio/TarjetaPlanRepaso.jsx');
    expect(codigo).toMatch(
      /detalle="Qué repasar según tus últimos 14 días"[\s\S]*detalleSinClave="Qué repasar según tus últimos 14 días"/
    );
  });
});
