/**
 * Spec 295: Ajustes y piezas comunes sin cajas. Parte A (CA-3 a CA-9): piezas comunes.
 * Parte B (CA-1, CA-2, CA-10): grupos de Ajustes en filas y campo de la clave con raya.
 * Lectura estática de los bloques de `StyleSheet` (extractor de spec297EnVivoSinCajas) y renders de cada pieza.
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import EstadoVacio from '../src/components/base/EstadoVacio';
import BannerHistorial from '../src/components/base/BannerHistorial';
import BotonBorrar from '../src/components/base/BotonBorrar';
import CifraHeroe from '../src/components/base/CifraHeroe';
import FranjaDescanso from '../src/components/entrenamientos/FranjaDescanso';
import TarjetaResumenRutina from '../src/components/entrenamientos/TarjetaResumenRutina';
import { PALETA_CLARA, TOKENS } from '../src/theme/tokens';
import createDOMProps from 'react-native-web/dist/cjs/modules/createDOMProps';

jest.mock('../src/components/entrenamientos/TarjetaAnalisisSesion', () => () => null);

const C = TOKENS.colors;
const plano = (estilo) => StyleSheet.flatten(typeof estilo === 'function' ? estilo({ pressed: false }) : estilo) || {};
const leer = (relativo) => fs.readFileSync(path.resolve(relativo), 'utf8').replace(/\r\n/g, '\n');
const bloqueEstilo = (codigo, nombre) => {
  const una = codigo.match(new RegExp(`\\n  ${nombre}: \\{([^\\n]*)\\},\\n`));
  if (una) return una[1];
  const m = codigo.match(new RegExp(`\\n  ${nombre}: \\{\\n([\\s\\S]*?)\\n  \\},\\n`));
  return m ? m[1] : null;
};
// Color de la papelera: el icono de Feather se pinta como un `Text` con `fontFamily: 'feather'`.
const colorIcono = () => {
  const buscar = (nodo) => {
    if (!nodo || typeof nodo !== 'object') return null;
    if (Array.isArray(nodo)) return nodo.map(buscar).find(Boolean) ?? null;
    const estilo = plano(nodo.props?.style);
    if (estilo.fontFamily === 'feather') return estilo.color;
    return buscar(nodo.children);
  };
  return buscar(screen.toJSON());
};
const SIN_CAJA = /backgroundColor|borderRadius|\bborderWidth|\bborderColor|borderStyle/;

// Fórmula de luminancia relativa de WCAG (la de contrasteTokens).
const luminancia = (hex) => {
  const canales = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lineal = canales.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lineal[0] + 0.7152 * lineal[1] + 0.0722 * lineal[2];
};
const contraste = (a, b) => {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

describe('CA-3: EstadoVacio sin borde punteado', () => {
  test('contenedor sin borde, estilo ni radio; frase y botón igual', async () => {
    expect(bloqueEstilo(leer('src/components/base/EstadoVacio.jsx'), 'contenedor')).not.toMatch(SIN_CAJA);
    await render(<EstadoVacio icono="activity" frase="Aún no hay ejercicios hoy." boton={{ texto: 'Añadir', onPress: jest.fn() }} />);
    expect(screen.getByText('Aún no hay ejercicios hoy.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Añadir' })).toBeTruthy();
    const estilo = plano(screen.toJSON().props.style);
    expect(estilo.borderWidth).toBeUndefined();
    expect(estilo.borderRadius).toBeUndefined();
  });
});

describe('CA-4: BannerHistorial con raya izquierda', () => {
  test('sin fondo, borde completo ni radio; raya de borders.widthFocus en borderStrong', async () => {
    const banner = bloqueEstilo(leer('src/components/base/BannerHistorial.jsx'), 'banner');
    expect(banner).not.toMatch(SIN_CAJA);
    expect(banner).toMatch(/borderLeftWidth: TOKENS\.borders\.widthFocus/);
    expect(banner).toMatch(/borderLeftColor: TOKENS\.colors\.borderStrong/);
    const volver = jest.fn();
    await render(<BannerHistorial fecha="2026-11-30" onVolverHoy={volver} />);
    expect(screen.getByText(/^Viendo el /)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Volver a hoy' })).toBeTruthy();
  });
});

describe('CA-5: FranjaDescanso incrustada sin caja', () => {
  const FRANJA = leer('src/components/entrenamientos/FranjaDescanso.jsx');

  test('franjaIncrustada y botones sin borde ni radio', () => {
    expect(bloqueEstilo(FRANJA, 'franjaIncrustada')).not.toMatch(SIN_CAJA);
    expect(bloqueEstilo(FRANJA, 'franjaIncrustada')).not.toMatch(/borderTopWidth/);
    expect(bloqueEstilo(FRANJA, 'boton')).not.toMatch(SIN_CAJA);
  });

  test('botones de 44 sin fondo y con los mismos nombres', async () => {
    await render(<FranjaDescanso restante={75} incrustada onSumar={jest.fn()} onSaltar={jest.fn()} />);
    for (const nombre of ['Sumar 15 segundos', 'Saltar descanso']) {
      const estilo = plano(screen.getByRole('button', { name: nombre }).props.style);
      expect(estilo.minHeight).toBe(TOKENS.touchTarget.minSize);
      expect(estilo.backgroundColor).toBeUndefined();
      expect(estilo.borderWidth).toBeUndefined();
    }
  });
});

describe('CA-6: TarjetaResumenRutina sin Tarjeta', () => {
  test('no usa Tarjeta; testID y textos igual, raya izquierda', async () => {
    const codigo = leer('src/components/entrenamientos/TarjetaResumenRutina.jsx');
    expect(codigo).not.toMatch(/<Tarjeta\b/);
    expect(bloqueEstilo(codigo, 'contenedor')).toMatch(/borderLeftWidth: TOKENS\.borders\.widthFocus/);
    const resumen = { fecha: '2026-12-03', nombre: 'Empuje', minutos: 30, ejercicios: 2, series: 3, volumen: 0, records: [] };
    await render(<TarjetaResumenRutina resumen={resumen} entrenamientos={[]} onCerrar={jest.fn()} />);
    expect(screen.getByTestId('resumen-rutina')).toBeTruthy();
    expect(screen.getByText('Empuje')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cerrar el resumen de la rutina' })).toBeTruthy();
  });
});

describe('CA-7: BotonBorrar de texto rojo', () => {
  test('variante normal sin fondo ni borde, texto e icono en danger, 44 de alto', async () => {
    await render(<BotonBorrar que="Pollo" onBorrar={jest.fn()} />);
    const estilo = plano(screen.getByRole('button', { name: 'Borrar Pollo' }).props.style);
    expect(estilo.backgroundColor).toBeUndefined();
    expect(estilo.borderWidth).toBeUndefined();
    expect(estilo.borderRadius).toBeUndefined();
    expect(estilo.minHeight).toBe(TOKENS.touchTarget.minSize);
    expect(plano(screen.getByText('Borrar').props.style).color).toBe(C.danger);
    expect(colorIcono()).toBe(C.danger);
  });

  test('variante ancha sin borde ni fondo', async () => {
    await render(<BotonBorrar ancho que="sesión" onBorrar={jest.fn()} />);
    const estilo = plano(screen.getByRole('button', { name: 'Borrar sesión' }).props.style);
    expect(estilo.backgroundColor).toBeUndefined();
    expect(estilo.borderWidth).toBeUndefined();
    expect(estilo.height).toBe(TOKENS.touchTarget.ctaHeight);
  });

  test('desactivado, texto e icono en textMuted', async () => {
    await render(<BotonBorrar disabled que="Pollo" onBorrar={jest.fn()} />);
    expect(plano(screen.getByText('Borrar').props.style).color).toBe(C.textMuted);
    expect(colorIcono()).toBe(C.textMuted);
  });

  test('soloIcono igual: papelera en textSecondary y sin texto', async () => {
    await render(<BotonBorrar soloIcono que="Pollo" onBorrar={jest.fn()} />);
    expect(screen.queryByText('Borrar')).toBeNull();
    expect(colorIcono()).toBe(C.textSecondary);
  });

  test.each(['canvas', 'surface', 'surfaceElevated', 'surfaceInteractive'])('danger sobre %s ≥ 4.5 en oscuro y claro', (superficie) => {
    expect(contraste(C.danger, C[superficie])).toBeGreaterThanOrEqual(4.5);
    expect(contraste(PALETA_CLARA.danger, PALETA_CLARA[superficie])).toBeGreaterThanOrEqual(4.5);
  });
});

describe('CA-8: CifraHeroe con rol de texto en web', () => {
  const original = Platform.OS;
  afterEach(() => {
    Platform.OS = original;
  });

  test('en web, la rama no pulsable sale en el DOM con role «img» y su etiqueta', async () => {
    Platform.OS = 'web';
    await render(<CifraHeroe valor="2,1" unidad="L" contexto="de 2,5 L" cumplida testID="cifra" />);
    const cifra = screen.getByTestId('cifra');
    // Lo que react-native-web escribe en el DOM a partir de las props del View.
    const dom = createDOMProps('div', cifra.props);
    expect(dom.role).toBe('img');
    expect(dom['aria-label']).toBe('2,1 L, de 2,5 L, meta cumplida');
  });

  test('en nativo, la rama no pulsable conserva accessibilityRole «text»', async () => {
    await render(<CifraHeroe valor="2,1" unidad="L" testID="cifra" />);
    expect(screen.getByTestId('cifra').props.accessibilityRole).toBe('text');
  });

  test('la rama pulsable sigue siendo botón', async () => {
    await render(<CifraHeroe valor="2,1" unidad="L" onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: '2,1 L' })).toBeTruthy();
  });
});

describe('CA-9: FranjaMetaCumplida sin píldora', () => {
  test('franja sin fondo ni radio; la chispa de la animación igual', () => {
    const codigo = leer('src/components/entrenamientos/FranjaMetaCumplida.jsx');
    expect(bloqueEstilo(codigo, 'franja')).not.toMatch(SIN_CAJA);
    expect(bloqueEstilo(codigo, 'chispa')).toMatch(/backgroundColor: TOKENS\.colors\.accent/);
    expect(bloqueEstilo(codigo, 'texto')).toMatch(/color: TOKENS\.colors\.accent/);
  });
});

describe('CA-1: Ajustes en filas, sin cajas', () => {
  const PANEL = leer('src/components/PanelConfiguracionLateral.jsx');
  const SECCIONES = [
    'src/components/configuracion/SeccionAreasDia.jsx',
    'src/components/configuracion/SeccionBorrarDatos.jsx',
    'src/components/configuracion/SeccionInforme.jsx',
    'src/components/configuracion/SeccionPantalla.jsx',
    'src/components/configuracion/SeccionRecordatorios.jsx',
    'src/components/configuracion/SeccionRecordatoriosHabito.jsx',
    'src/components/SeccionRespaldo.jsx',
  ];
  const HAIRLINE = /borderBottomWidth: StyleSheet\.hairlineWidth/;

  test.each(SECCIONES)('%s: tarjeta sin caja, separada con línea fina', (archivo) => {
    const tarjeta = bloqueEstilo(leer(archivo), 'tarjeta');
    expect(tarjeta).not.toMatch(SIN_CAJA);
    expect(tarjeta).not.toMatch(/\bpadding:/);
    expect(tarjeta).toMatch(HAIRLINE);
    expect(tarjeta).toMatch(/marginBottom/);
  });

  test.each(['tarjetaSonidos', 'tarjetaPasaporte', 'tarjetaEstado', 'tarjetaAiStudio', 'cabeceraGemini'])(
    'panel: %s sin caja, separado con línea fina',
    (nombre) => {
      const bloque = bloqueEstilo(PANEL, nombre);
      expect(bloque).not.toMatch(SIN_CAJA);
      expect(bloque).toMatch(HAIRLINE);
    },
  );

  test.each(['gridMetricasPasaporte', 'capsulaMascaraClave', 'microBadgeKeystore', 'capsulaSeguridad', 'cajaMensaje', 'haloLed', 'iconoMensajeCirculo'])(
    'panel: %s sin fondo, borde completo ni radio',
    (nombre) => {
      expect(bloqueEstilo(PANEL, nombre)).not.toMatch(SIN_CAJA);
    },
  );

  test('cabecera plegable con alto táctil; sin paneles de mensaje ni divisores verticales', () => {
    expect(bloqueEstilo(PANEL, 'cabeceraGemini')).toMatch(/minHeight: TOKENS\.touchTarget\.minHeight/);
    for (const nombre of ['mensajeExito', 'mensajeError', 'mensajeInfo', 'haloLedConectado', 'haloLedDesconectado', 'divisorVerticalPasaporte']) {
      expect(bloqueEstilo(PANEL, nombre)).toBeNull();
    }
    expect(bloqueEstilo(PANEL, 'textoMicroBadgeKeystore')).toMatch(/TOKENS\.typography\.caption, color: TOKENS\.colors\.textSecondary/);
    // El icono y el color del texto de cada mensaje siguen.
    expect(bloqueEstilo(PANEL, 'textoMensajeExito')).toMatch(/TOKENS\.colors\.accent/);
    expect(bloqueEstilo(PANEL, 'textoMensajeError')).toMatch(/TOKENS\.colors\.danger/);
  });
});

describe('CA-2: campo de la clave con raya y aviso de seguridad con raya izquierda', () => {
  const PANEL = leer('src/components/PanelConfiguracionLateral.jsx');

  test('cajaInputClave: raya inferior de 2 px borderControl, sin fondo ni radio', () => {
    const caja = bloqueEstilo(PANEL, 'cajaInputClave');
    expect(caja).not.toMatch(SIN_CAJA);
    expect(caja).toMatch(/borderBottomWidth: TOKENS\.borders\.widthFocus/);
    expect(caja).toMatch(/borderBottomColor: TOKENS\.colors\.borderControl/);
    expect(TOKENS.borders.widthFocus).toBe(2);
    const enfocada = bloqueEstilo(PANEL, 'cajaInputClaveEnfocada');
    expect(enfocada).not.toMatch(SIN_CAJA);
    expect(enfocada).toMatch(/borderBottomColor: TOKENS\.colors\.borderFocus/);
  });

  test('capsulaSeguridad con borderLeftWidth: borders.widthFocus', () => {
    expect(bloqueEstilo(PANEL, 'capsulaSeguridad')).toMatch(/borderLeftWidth: TOKENS\.borders\.widthFocus/);
  });
});

describe('CA-10: sin hex nuevos en la Parte B', () => {
  test('los estilos tocados no llevan colores hex', () => {
    const PANEL = leer('src/components/PanelConfiguracionLateral.jsx');
    for (const nombre of ['cabeceraGemini', 'tarjetaSonidos', 'tarjetaPasaporte', 'gridMetricasPasaporte', 'tarjetaEstado', 'capsulaMascaraClave', 'microBadgeKeystore', 'cajaInputClave', 'cajaInputClaveEnfocada', 'cajaMensaje', 'tarjetaAiStudio', 'capsulaSeguridad']) {
      expect(bloqueEstilo(PANEL, nombre)).not.toMatch(/#[0-9a-fA-F]{3,8}/);
    }
  });
});
