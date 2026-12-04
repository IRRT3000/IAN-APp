/**
 * Spec 303: botones que parecen botones y estados claros (CA-1 a CA-7).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet } from 'react-native';
import { act, render, renderHook, screen } from '@testing-library/react-native';
import Boton from '../src/components/base/Boton';
import InterruptorFila from '../src/components/base/InterruptorFila';
import TarjetaAgua from '../src/components/nutricion/TarjetaAgua';
import SeccionPantalla from '../src/components/configuracion/SeccionPantalla';
import { styles as estilosAlta } from '../src/components/onboarding/estilos';
import { useAccionesOnboarding } from '../src/components/onboarding/useAccionesOnboarding';
import { STORAGE_KEY_AGUA, obtenerFechaLocal } from '../src/services/storage';
import { PALETA_CLARA, TOKENS } from '../src/theme/tokens';

const C = TOKENS.colors;
const leer = (relativo) => fs.readFileSync(path.resolve(relativo), 'utf8');
const estiloDe = (nodo, pressed = false) =>
  StyleSheet.flatten(typeof nodo.props.style === 'function' ? nodo.props.style({ pressed }) : nodo.props.style) || {};
const textoDe = (nombre) => StyleSheet.flatten(screen.getByText(nombre).props.style);

// Fórmula de luminancia relativa de WCAG (la de contrasteTokens y la Spec 295).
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

describe('CA-1: desactivado no parece activo', () => {
  test.each([
    ['primario', C.accentDisabled],
    ['secundario', C.surfaceInteractive],
    ['fantasma', 'transparent'],
    ['peligro', 'transparent'],
  ])('%s deshabilitado: fondo y borde %s, texto textMuted, rol y disabled iguales', async (variante, fondo) => {
    await render(<Boton variante={variante} texto="Guardar" deshabilitado onPress={jest.fn()} />);
    const boton = screen.getByRole('button', { name: 'Guardar', disabled: true });
    expect(estiloDe(boton).backgroundColor).toBe(fondo);
    expect(estiloDe(boton).borderColor).toBe(fondo);
    expect(textoDe('Guardar').color).toBe(C.textMuted);
  });

  test('habilitado: cada variante conserva su fondo', async () => {
    await render(<Boton variante="secundario" texto="Hola" onPress={jest.fn()} />);
    expect(estiloDe(screen.getByRole('button', { name: 'Hola' })).backgroundColor).toBe(C.surfaceInteractive);
  });
});

describe('CA-2: agua en una fila de chips', () => {
  test('incrustada: cabecera solo «Agua» y una fila de cuatro chips en orden, a la izquierda', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_AGUA, JSON.stringify({ [obtenerFechaLocal()]: 500 }));
    await render(<TarjetaAgua incrustada fecha={obtenerFechaLocal()} metaGuardada={2000} />);
    expect(await screen.findByText('500 ml de 2 L')).toBeTruthy();
    const botones = screen.getAllByRole('button');
    expect(botones.map((b) => b.props.accessibilityLabel)).toEqual([
      '+ 250 ml: añadir un vaso de agua',
      '+ 500 ml: añadir medio litro de agua',
      '− 250 ml: quitar un vaso de agua',
      'Otra cantidad de agua',
    ]);
    botones.forEach((b) => {
      expect(estiloDe(b).backgroundColor).toBe(C.surfaceInteractive);
      expect(estiloDe(b).borderRadius).toBe(TOKENS.radii.md);
    });
    expect(screen.getAllByText('+ 250 ml')).toHaveLength(1);
    const fuente = leer('src/components/nutricion/TarjetaAgua.jsx');
    expect(fuente).toMatch(/filaBotonesIncrustada: \{ justifyContent: 'flex-start' \}/);
  });

  test('con Tarjeta: orden y variantes de siempre (− 250 fantasma primero)', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_AGUA, JSON.stringify({ [obtenerFechaLocal()]: 500 }));
    await render(<TarjetaAgua fecha={obtenerFechaLocal()} metaGuardada={2000} />);
    expect(await screen.findByText('500 ml de 2 L')).toBeTruthy();
    const botones = screen.getAllByRole('button');
    expect(botones.map((b) => b.props.accessibilityLabel)).toEqual([
      '− 250 ml: quitar un vaso de agua',
      '+ 250 ml: añadir un vaso de agua',
      '+ 500 ml: añadir medio litro de agua',
      'Otra cantidad de agua',
    ]);
    expect(estiloDe(botones[0]).backgroundColor).toBe('transparent');
    expect(estiloDe(botones[3]).backgroundColor).toBeUndefined();
  });
});

describe('CA-3: opciones del alta como chips', () => {
  const plano = (n) => StyleSheet.flatten(estilosAlta[n]) || {};
  test('sin elegir tenue, elegida blanca con textos e iconos textInverse, sin raya izquierda', () => {
    ['sexCard', 'objectiveCard'].forEach((n) => {
      expect(plano(n).backgroundColor).toBe(C.surfaceInteractive);
      expect(plano(n).borderRadius).toBe(TOKENS.radii.md);
      expect(plano(n).borderLeftWidth).toBeUndefined();
    });
    expect(plano('sexCard').minHeight).toBe(108);
    ['sexCardActive', 'objectiveCardActive'].forEach((n) => expect(plano(n).backgroundColor).toBe(C.accentWhite));
    ['sexCardTitleActive', 'sexCardMetaActive', 'objectiveTitleTextActive', 'objectiveSubTextActive'].forEach((n) =>
      expect(plano(n).color).toBe(C.textInverse),
    );
    ['renderPasoSexo.js', 'renderPaso4Objetivo.js'].forEach((archivo) => {
      const fuente = leer(`src/components/onboarding/${archivo}`);
      // Spec 309 (CA-4): el sexo va sin icono; solo el objetivo conserva el icono con este color.
      if (archivo === 'renderPaso4Objetivo.js') {
        expect(fuente).toMatch(/activo\s+\?\s+TOKENS\.colors\.textInverse\s+:\s+TOKENS\.colors\.textSecondary/);
      }
      expect(fuente).not.toMatch(/TOKENS\.colors\.accent\b/);
    });
    expect(leer('src/components/onboarding/renderPasosMeta.js')).not.toMatch(/TOKENS\.colors\.accent\b/);
    const permitidas = JSON.parse(leer('__tests__/fixtures/cajasPermitidas.json')).cajas;
    expect(permitidas['src/components/onboarding/estilosParte1.js:sexCard']).toBeTruthy();
    expect(permitidas['src/components/onboarding/estilosParte2.js:objectiveCard']).toBeTruthy();
  });
});

describe('CA-4: el error del sexo se va al elegir', () => {
  test('seleccionarSexo limpia el aviso del paso', async () => {
    const setErrorValidacion = jest.fn();
    const setSexo = jest.fn();
    const deps = new Proxy(
      { flujo: [1, 2, 3, 4, 5, 6], escena: 2, sexo: null, setErrorValidacion, setSexo, bioBannerSV: { value: 1 } },
      {
        get: (obj, clave) => {
          if (!(clave in obj)) obj[clave] = jest.fn();
          return obj[clave];
        },
        has: () => true,
      },
    );
    const { result } = await renderHook(() => useAccionesOnboarding(deps));
    await act(async () => {
      result.current.seleccionarSexo('Mujer');
    });
    expect(setSexo).toHaveBeenCalledWith('Mujer');
    expect(setErrorValidacion).toHaveBeenLastCalledWith('');
  });
});

describe('CA-5: elegido y acción, distintos', () => {
  test('«Añadir» de nueva materia en salvia con texto e icono onAccent, nunca blanco', () => {
    const fuente = leer('src/components/SesionEstudioModal.jsx');
    const bloque = fuente.match(/botonConfirmarNuevaMateria: \{[^}]*\}/)[0];
    expect(bloque).toMatch(/backgroundColor: TOKENS\.colors\.accent,/);
    expect(bloque).not.toMatch(/accentWhite/);
    expect(fuente).toMatch(/textoConfirmarNuevaMateria: \{[^}]*color: TOKENS\.colors\.onAccent/);
    // Spec 308 (CA-7a): con el nombre vacío el icono pasa a textMuted (botón desactivado).
    expect(fuente).toMatch(/name="check"\s+size=\{16\}\s+color=\{nombreNuevaMateria\.trim\(\) \? TOKENS\.colors\.onAccent : TOKENS\.colors\.textMuted\}/);
  });
});

describe('CA-6: interruptores apagados visibles', () => {
  test('apagado: pista borderControl y pulgar textPrimary; encendido igual que antes', async () => {
    await render(<InterruptorFila titulo="Sonidos" valor={false} onCambiar={jest.fn()} />);
    const buscar = (n) => (n?.type === 'RCTSwitch' ? n : [].concat(n?.children ?? []).map(buscar).find(Boolean));
    const sw = buscar(screen.toJSON());
    expect(sw.props.tintColor).toBe(C.borderControl);
    expect(StyleSheet.flatten(sw.props.style).backgroundColor).toBe(C.borderControl);
    expect(sw.props.thumbTintColor).toBe(C.textPrimary);
    expect(sw.props.onTintColor).toBe(C.accent);
    expect(sw.props.activeThumbColor).toBe(C.textPrimary);
    const fuente = leer('src/components/base/InterruptorFila.jsx');
    expect(fuente).toMatch(/trackColor=\{\{ false: C\.borderControl, true: C\.accent \}\}/);
    expect(fuente).toMatch(/ios_backgroundColor=\{C\.borderControl\}/);
  });

  test.each([
    ['oscuro', C],
    ['claro', PALETA_CLARA],
  ])('contrastes ≥ 3:1 en tema %s', (_tema, P) => {
    ['canvas', 'surface'].forEach((fondo) => expect(contraste(P.borderControl, P[fondo])).toBeGreaterThanOrEqual(3));
    expect(contraste(P.textPrimary, P.borderControl)).toBeGreaterThanOrEqual(3);
  });
});

describe('CA-7: tema marcado', () => {
  const marcada = (nombre) => screen.queryByRole('radio', { name: nombre, checked: true }) !== null;

  test('sin preferencia guardada, «Como el sistema» se ve marcada', async () => {
    await render(<SeccionPantalla />);
    expect(marcada('Como el sistema')).toBe(true);
    await act(async () => {});
    expect(marcada('Como el sistema')).toBe(true);
    expect(marcada('Oscuro')).toBe(false);
    expect(marcada('Claro')).toBe(false);
  });

  test('estático: estado inicial «sistema» y guarda solo tras cargar', () => {
    const fuente = leer('src/components/configuracion/SeccionPantalla.jsx');
    expect(fuente).toMatch(/useState\('sistema'\)/);
    expect(fuente).toMatch(/\(cargado\.current && valor === tema\) \|\| cambiando\.current/);
  });
});
