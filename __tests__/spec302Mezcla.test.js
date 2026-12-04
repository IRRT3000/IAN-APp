/**
 * Spec 302: la mezcla (lo que pidieron los testers). Parte A: que se vea qué se toca (CA-1 a CA-5).
 * Renders de `TarjetaSiguienteAccion`, `TarjetaCheckin` y `SelectorSemanal`; lectura estática de los estilos
 * y botones donde el render es caro (Entrenos, Inicio completo, «Nueva sesión» de Estudio).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { render, screen, within } from '@testing-library/react-native';
import TarjetaSiguienteAccion from '../src/components/inicio/TarjetaSiguienteAccion';
import TarjetaCheckin from '../src/components/inicio/TarjetaCheckin';
import SelectorSemanal from '../src/components/SelectorSemanal';
import { TOKENS } from '../src/theme/tokens';

const C = TOKENS.colors;
const JUEVES = '2026-12-03';
const plano = (estilo) => StyleSheet.flatten(typeof estilo === 'function' ? estilo({ pressed: false }) : estilo) || {};
const leer = (relativo) => fs.readFileSync(path.resolve(relativo), 'utf8');
const bloqueEstilo = (codigo, nombre) => {
  const una = codigo.match(new RegExp(`\\n  ${nombre}: \\{([^\\n]*)\\},\\n`));
  if (una) return una[1];
  const m = codigo.match(new RegExp(`\\n  ${nombre}: \\{\\n([\\s\\S]*?)\\n  \\},\\n`));
  return m ? m[1] : null;
};
// Textos anfitriones dentro de un nodo (RNTL 14 no tiene `findAll` en los elementos anfitriones).
const textosDe = (nodo) =>
  (nodo.children || []).flatMap((h) => (typeof h === 'string' ? [] : h.type === 'Text' ? [h] : textosDe(h)));

beforeEach(() => AsyncStorage.clear());

describe('CA-1: atajos de Entrenos como chips', () => {
  test('Rutinas, Cardio y Catálogo son Boton secundario mediano con sus textos, iconos y etiquetas', () => {
    const codigo = leer('src/components/EntrenamientosView.jsx');
    const botones = [...codigo.matchAll(/<Boton\b([\s\S]*?)\/>/g)].map((m) => m[1]);
    const por = (texto) => botones.find((b) => b.includes(`texto="${texto}"`));
    for (const [texto, icono, etiqueta] of [
      ['Rutinas', 'list', 'etiqueta="Rutinas: abrir la lista"'],
      ['Cardio', 'clock', "'Cardio: registrar'"],
      ['Catálogo', 'search', 'etiqueta="Buscar en catálogo de ejercicios"'],
    ]) {
      const b = por(texto);
      expect(b).toMatch(/variante="secundario"/);
      expect(b).toMatch(/tamano="mediano"/);
      expect(b).toContain(`icono="${icono}"`);
      expect(b).toContain(etiqueta);
    }
    expect(bloqueEstilo(codigo, 'filaSecundarios')).toMatch(/flexDirection: 'row'.*flexWrap: 'wrap'.*gap: TOKENS\.spacing\.sm/);
  });
});

describe('CA-2: frase de Inicio destacada', () => {
  const sugerencia = { texto: 'Hoy toca entrenar', accion: { id: 'entreno', icono: 'activity', texto: 'Ir a Entrenos' } };

  test('raya izquierda salvia sin fondo ni radio; acción en chip tenue y «Resumen del día» como enlace', async () => {
    await render(
      <TarjetaSiguienteAccion
        sugerencia={sugerencia}
        fechaHoy={JUEVES}
        manejadores={{ entreno: jest.fn() }}
        onResumenDia={jest.fn()}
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
    expect(botones.find((b) => b.includes('texto="Resumen del día"'))).toMatch(/variante="fantasma"/);
    expect(screen.getByRole('button', { name: 'Ir a Entrenos' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Resumen del día' })).toBeTruthy();
  });
});

describe('CA-3: «Hoy te falta» con iconos', () => {
  test('cada fila lleva el icono de su anillo y se pasa a FilaLista', () => {
    const codigo = leer('src/components/MenuBienvenida.jsx');
    const bloque = codigo.match(/const filasPendientes = \{([\s\S]*?)\n  \};/)[1];
    for (const [clave, titulo, icono, etiqueta] of [
      ['entreno', 'Entreno', 'activity', 'Falta entreno: ir a Entrenos'],
      ['comida', 'Comida', 'zap', 'Falta comida: ir a Nutrición'],
      ['animo', 'Ánimo', 'smile', 'Falta ánimo: anotar ánimo y sueño'],
      ['sueno', 'Sueño', 'moon', 'Falta sueño: anotar ánimo y sueño'],
    ]) {
      const fila = bloque.match(new RegExp(`\\n    ${clave}: \\{([^\\n]*)\\},`))[1];
      expect(fila).toContain(`titulo: '${titulo}'`);
      expect(fila).toContain(`icono: '${icono}'`);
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
    expect(opcion).toMatch(/minHeight: 44/);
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
    const codigo = leer('src/components/SelectorSemanal.jsx');
    expect(bloqueEstilo(codigo, 'indicadorHoy')).toMatch(/backgroundColor: TOKENS\.colors\.borderStrong/);
    expect(codigo).toMatch(/item\.esHoy && !seleccionado && styles\.indicadorHoy/);
  });
});
