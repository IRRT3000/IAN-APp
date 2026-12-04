/**
 * Spec 291: Estudio sin cajas. Parte A: cifra del día (CA-1), pestañas de texto (CA-2),
 * sesiones en filas (CA-3) y CA-7 en lo que toca la Parte A.
 * Parte B: `BotonIA forma="fila"` (CA-4), «Con IA» (CA-5), estadísticas sin cajas (CA-6) y CA-7 en lo suyo.
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import EstudioConCrono from '../test-utils/EstudioConCrono';
import TarjetaSesionEstudio from '../src/components/TarjetaSesionEstudio';
import { minutosDelDia } from '../src/utils/metaEstudio';
import { fechaCortaDiaMes } from '../src/utils/etiquetasFecha';
import { usarMiercoles } from '../test-utils/relojFijo';
import { pulsarDiaEnTira } from '../test-utils/tiraSemana';
import { TOKENS } from '../src/theme/tokens';
import BotonIA, { DETALLE_FILA_SIN_CLAVE } from '../src/components/base/BotonIA';
import ResumenEstudioCard from '../src/components/ResumenEstudioCard';
import TarjetaPlanRepaso from '../src/components/estudio/TarjetaPlanRepaso';
import EstadisticasEstudioCard from '../src/components/EstadisticasEstudioCard';
import * as alertas from '../src/utils/alertUtils';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const HOY = '2026-12-02';
const AYER = '2026-12-01';
const MATERIAS = [
  { id: 'm1', nombre: 'Inglés', categoria: 'Personal', creadaEn: 1 },
  { id: 'm2', nombre: 'Física', categoria: 'Escuela', creadaEn: 2 },
];
const SESIONES = [
  { id: 's1', materiaId: 'm1', fecha: HOY, minutos: 40, tema: 'Tema 1', comprension: 'No tanto', apuntes: '', creadaEn: 2 },
  { id: 's2', materiaId: 'm2', fecha: HOY, minutos: 25, tema: 'Ondas', comprension: null, apuntes: '', creadaEn: 1 },
  { id: 's3', materiaId: 'm2', fecha: AYER, minutos: 20, tema: 'Fuerzas', comprension: 'Bien', apuntes: '', creadaEn: 0 },
];

const plano = (estilo) => StyleSheet.flatten(typeof estilo === 'function' ? estilo({ pressed: false }) : estilo) || {};

async function montar(props = {}) {
  await render(
    <EstudioConCrono
      sesionesExternas={SESIONES}
      materiasExternas={MATERIAS}
      datosCargados
      metaEstudioMin={60}
      onCambiarMetaEstudio={jest.fn(() => Promise.resolve())}
      {...props}
    />
  );
  await act(async () => {});
}

describe('minutosDelDia y fecha corta', () => {
  test('suma solo las sesiones del día, sin Date', () => {
    expect(minutosDelDia(SESIONES, HOY)).toBe(65);
    expect(minutosDelDia(SESIONES, AYER)).toBe(20);
    expect(minutosDelDia(SESIONES, '2026-11-01')).toBe(0);
    expect(minutosDelDia([{ fecha: HOY, minutos: '15' }, { fecha: HOY, minutos: 'x' }, null], HOY)).toBe(15);
    expect(minutosDelDia(undefined, HOY)).toBe(0);
  });

  test('fechaCortaDiaMes da «26 nov» y nada con una fecha inválida', () => {
    expect(fechaCortaDiaMes('2026-11-26')).toBe('26 nov');
    expect(fechaCortaDiaMes('2026-01-05')).toBe('5 ene');
    expect(fechaCortaDiaMes('2026-02-31')).toBe('');
    expect(fechaCortaDiaMes(null)).toBe('');
  });
});

describe('CA-1: cifra del día con su meta', () => {
  usarMiercoles();

  test('hoy: 65 de 60 min cumplida, «de 60 min», barra y «Cambiar» abre la hoja', async () => {
    await montar();
    const lista = screen.getByTestId('lista-estudio');
    const bloque = within(lista).getByTestId('fila-meta-estudio');
    const hero = within(bloque).getByTestId('hero-estudio');
    expect(hero.props.accessibilityLabel).toBe('65 min hoy, meta cumplida');
    expect(within(bloque).getByText('de 60 min')).toBeTruthy();
    const barra = within(bloque).getByRole('progressbar', { name: 'Meta diaria de estudio' });
    expect(barra.props['aria-valuenow']).toBe(60);
    expect(barra.props['aria-valuemax']).toBe(60);
    expect(screen.queryByText(/Meta diaria:/)).toBeNull();
    expect(screen.getByRole('header', { name: 'Sesiones de hoy' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Cambiar meta diaria de estudio' }));
    expect(screen.getByLabelText('Meta diaria de estudio en minutos, de 5 a 720')).toBeTruthy();
  });

  test('otro día: «min el 1 dic», sin cumplir, y «Sesiones del 1 dic»', async () => {
    await montar();
    await pulsarDiaEnTira(AYER);
    const hero = screen.getByTestId('hero-estudio');
    expect(hero.props.accessibilityLabel).toBe('20 min el 1 dic');
    expect(screen.getByRole('header', { name: 'Sesiones del 1 dic' })).toBeTruthy();
  });

  test('sin sesiones: 0 min hoy, sin cumplir', async () => {
    await montar({ sesionesExternas: [] });
    expect(screen.getByTestId('hero-estudio').props.accessibilityLabel).toBe('0 min hoy');
    expect(screen.getByRole('progressbar', { name: 'Meta diaria de estudio' }).props['aria-valuenow']).toBe(0);
  });

  test('con materia filtrada no hay cifra y la sección se llama «Sesiones»', async () => {
    await montar();
    await fireEvent.press(screen.getByRole('tab', { name: 'Filtrar por Física' }));
    expect(screen.queryByTestId('hero-estudio')).toBeNull();
    expect(screen.queryByTestId('fila-meta-estudio')).toBeNull();
    expect(screen.getByRole('header', { name: 'Sesiones' })).toBeTruthy();
  });
});

describe('CA-2: materias como pestañas de texto', () => {
  usarMiercoles();

  test('sin fondo ni borde; la elegida con raya salvia de 2 px y texto principal', async () => {
    await montar();
    const elegida = screen.getByRole('tab', { name: 'Filtrar por Todas', selected: true });
    const otra = screen.getByRole('tab', { name: 'Filtrar por Inglés', selected: false });
    for (const tab of [elegida, otra]) {
      const estilo = plano(tab.props.style);
      expect(estilo.backgroundColor).toBeUndefined();
      expect(estilo.borderWidth).toBeUndefined();
      expect(estilo.minHeight).toBeGreaterThanOrEqual(44);
    }
    const textoElegida = within(elegida).getByText('Todas');
    expect(plano(textoElegida.props.style).color).toBe(TOKENS.colors.textPrimary);
    expect(plano(within(otra).getByText('Inglés').props.style).color).toBe(TOKENS.colors.textSecondary);
    const descendientes = (nodo) =>
      (nodo.children || []).flatMap((h) => (typeof h === 'object' && h ? [h, ...descendientes(h)] : []));
    const rayas = (tab) => descendientes(tab).filter((v) => plano(v.props?.style).height === TOKENS.borders.widthFocus);
    expect(rayas(elegida)).toHaveLength(1);
    expect(plano(rayas(elegida)[0].props.style).backgroundColor).toBe(TOKENS.colors.accent);
    expect(rayas(otra)).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Abrir gestión de materias' })).toBeTruthy();
    expect(screen.getByText('Materias')).toBeTruthy();
  });
});

describe('CA-3: sesiones en filas', () => {
  const sesion = SESIONES[0];

  test('fila sin fondo ni borde salvo la línea inferior, con textos y etiqueta de siempre', async () => {
    const onPress = jest.fn();
    await render(<TarjetaSesionEstudio sesion={sesion} nombreMateria="Inglés" categoriaMateria="Personal" onPress={onPress} />);
    const fila = screen.getByRole('button', { name: 'Sesión de Inglés, tema: Tema 1, duración: 40 minutos' });
    const estilo = plano(fila.props.style);
    expect(estilo.backgroundColor).toBeUndefined();
    expect(estilo.borderWidth).toBeUndefined();
    expect(estilo.borderRadius).toBeUndefined();
    expect(estilo.borderBottomWidth).toBe(StyleSheet.hairlineWidth);
    expect(screen.getByText('Inglés · Tema 1')).toBeTruthy();
    expect(screen.getByText('Personal · No tanto')).toBeTruthy();
    expect(screen.getByText('40 min')).toBeTruthy();
    await fireEvent.press(fila);
    expect(onPress).toHaveBeenCalledWith(sesion);
  });

  test('con mostrarFecha la fecha va delante; sin comprensión no se inventa', async () => {
    await render(
      <TarjetaSesionEstudio
        sesion={{ ...sesion, comprension: null }}
        nombreMateria="Inglés"
        categoriaMateria="Personal"
        mostrarFecha
        fechaFormateada="Miércoles, 2 de diciembre"
      />
    );
    expect(screen.getByText('Miércoles, 2 de diciembre · Personal')).toBeTruthy();
  });

  test('sin colores de escalaComprension', () => {
    const codigo = fs.readFileSync(path.join(process.cwd(), 'src/components/TarjetaSesionEstudio.jsx'), 'utf8');
    expect(codigo).not.toMatch(/escalaComprension/);
  });
});

describe('CA-7 (Parte A): sin cajas ni números sueltos en lo tocado', () => {
  const leer = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
  const bloqueEstilos = (codigo) => codigo.slice(codigo.indexOf('StyleSheet.create('));
  const estilo = (codigo, nombre) => {
    const m = bloqueEstilos(codigo).match(new RegExp(`\\n  ${nombre}: \\{([\\s\\S]*?)\\n?  \\},`));
    return m ? m[1] : null;
  };
  // Medidas de maquetación (flex, posición a 0) no son tamaños: no cuentan como números sueltos.
  const sinNumerosSueltos = (texto) =>
    texto
      .replace(/fontWeight: '\d+'/g, '')
      .replace(/\b(flex|flexShrink|flexGrow|minWidth|left|right|top|bottom): [01],/g, '')
      .match(/:\s*-?\d+(\.\d+)?\b/g);

  test('TarjetaSesionEstudio: sin Tarjeta, sin fondos de caja, sin hex ni números sueltos', () => {
    const codigo = leer('src/components/TarjetaSesionEstudio.jsx');
    expect(codigo).not.toMatch(/Tarjeta[^S]/);
    expect(codigo).not.toMatch(/backgroundColor: TOKENS\.colors\.(surface|surfaceElevated)\b/);
    expect(codigo.match(/#[0-9a-fA-F]{3,8}\b/g)).toBeNull();
    expect(sinNumerosSueltos(bloqueEstilos(codigo))).toBeNull();
  });

  test('EstudioView: pestañas, cifra y filtros sin cajas ni números sueltos', () => {
    const codigo = leer('src/components/EstudioView.jsx');
    expect(codigo).not.toMatch(/<Tarjeta\b/);
    expect(codigo).not.toMatch(/backgroundColor: TOKENS\.colors\.(surface|surfaceElevated)\b/);
    for (const nombre of ['contenedorFiltros', 'scrollFiltrosContent', 'pastillaFiltro', 'indicadorPestana', 'textoPastillaFiltro', 'textoPastillaFiltroActiva']) {
      const cuerpo = estilo(codigo, nombre);
      expect([nombre, cuerpo && sinNumerosSueltos(cuerpo)]).toEqual([nombre, null]);
    }
    expect(codigo).not.toMatch(/pastillaFiltroActiva|puntoCategoriaPastilla|name="grid"/);
  });
});

describe('CA-4: BotonIA forma="fila"', () => {
  let espiaAlerta;
  beforeEach(() => {
    espiaAlerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
  });
  afterEach(() => espiaAlerta.mockRestore());

  const fila = (props) => (
    <BotonIA forma="fila" texto="Resumen de hoy" detalle="Analiza tu día de estudio" testID="fila" {...props} />
  );
  const comunes = (boton) => {
    expect(plano(boton.props.style).minHeight).toBeGreaterThanOrEqual(48);
    expect(plano(boton.props.style).backgroundColor).toBeUndefined();
    expect(within(boton).getAllByTestId('destello-ia', { includeHiddenElements: true })).toHaveLength(1);
    expect(within(boton).getByText('Resumen de hoy')).toBeTruthy();
  };

  test('sin clave: detalle «Conecta la IA en Configuración», avisa y nunca llama', async () => {
    const onPress = jest.fn();
    await render(fila({ disponible: false, onPress }));
    const boton = screen.getByRole('button', { name: /^Resumen de hoy\. No disponible/ });
    comunes(boton);
    expect(boton.props.accessibilityState?.disabled).toBe(true);
    expect(within(boton).getByText(DETALLE_FILA_SIN_CLAVE)).toBeTruthy();
    await fireEvent.press(boton);
    expect(espiaAlerta).toHaveBeenCalledTimes(1);
    expect(onPress).not.toHaveBeenCalled();
  });

  test('motivoNoDisponible: el motivo como detalle y en el nombre; avisa y nunca llama', async () => {
    const onPress = jest.fn();
    await render(fila({ disponible: true, motivoNoDisponible: 'Registra una sesión.', onPress }));
    const boton = screen.getByRole('button', { name: 'Resumen de hoy. No disponible: Registra una sesión.' });
    comunes(boton);
    expect(within(boton).getByText('Registra una sesión')).toBeTruthy();
    await fireEvent.press(boton);
    expect(espiaAlerta).toHaveBeenCalledWith('Resumen de hoy', 'Registra una sesión.', expect.any(Array));
    expect(onPress).not.toHaveBeenCalled();
  });

  test('ocupado: dice textoOcupado, anuncia aria-busy y no llama', async () => {
    const onPress = jest.fn();
    await render(fila({ disponible: true, ocupado: true, textoOcupado: 'Analizando…', onPress }));
    const boton = screen.getByRole('button', { name: 'Analizando…' });
    // El Pressable pasa `aria-busy` a su estado accesible.
    expect(boton.props.accessibilityState?.busy).toBe(true);
    expect(within(boton).getByText('Analizando…')).toBeTruthy();
    await fireEvent.press(boton);
    expect(onPress).not.toHaveBeenCalled();
  });

  test('lista: detalle y chevron; doble toque, una sola llamada', async () => {
    let resolver;
    const onPress = jest.fn(() => new Promise((r) => (resolver = r)));
    await render(fila({ disponible: true, onPress }));
    const boton = screen.getByRole('button', { name: 'Resumen de hoy' });
    comunes(boton);
    expect(within(boton).getByText('Analiza tu día de estudio')).toBeTruthy();
    await fireEvent.press(boton);
    await fireEvent.press(boton);
    expect(onPress).toHaveBeenCalledTimes(1);
    await act(async () => resolver());
  });

  test('esperando la clave: reserva de 48 sin salto de altura', async () => {
    await render(fila({ cargando: true }));
    expect(plano(screen.getByTestId('fila-reserva', { includeHiddenElements: true }).props.style).minHeight).toBe(
      TOKENS.touchTarget.minHeight
    );
  });

  test('web: al pasar de motivoNoDisponible a lista, quita el aria-disabled puesto a mano', async () => {
    const RN = require('react-native');
    const atributos = {};
    const nodo = {
      setAttribute: (k, v) => (atributos[k] = v),
      removeAttribute: (k) => delete atributos[k],
      hasAttribute: (k) => k in atributos,
    };
    let BotonIAWeb;
    jest.isolateModules(() => {
      jest.doMock('react', () => React);
      jest.doMock('react-native', () => RN);
      // El nodo DOM falso: el árbol de pruebas no tiene `setAttribute`.
      jest.doMock('../src/components/base/Pulsable', () => {
        const { Pressable } = RN;
        return function PulsableFalso({ ref, ...resto }) {
          React.useImperativeHandle(ref, () => nodo);
          return <Pressable {...resto} />;
        };
      });
      // `ES_WEB` se lee al cargar el módulo; aquí `Platform` es la copia aislada.
      const { Platform } = require('react-native');
      const original = Platform.OS;
      Platform.OS = 'web';
      try {
        BotonIAWeb = require('../src/components/base/BotonIA').default;
      } finally {
        Platform.OS = original;
      }
    });
    const props = { forma: 'fila', texto: 'Resumen de hoy', detalle: 'Analiza', disponible: true, onPress: jest.fn() };
    await render(<BotonIAWeb {...props} motivoNoDisponible="Añade apuntes." />);
    expect(atributos['aria-disabled']).toBe('true');
    await screen.rerender(<BotonIAWeb {...props} />);
    expect(screen.getByRole('button', { name: 'Resumen de hoy' })).toBeTruthy();
    expect('aria-disabled' in atributos).toBe(false);
  });

  test('sin forma, el árbol es el de siempre (botón, sin detalle)', async () => {
    const props = { texto: 'Analizar', detalle: 'Analiza tu día', disponible: true, onPress: jest.fn() };
    const { toJSON } = await render(<BotonIA {...props} />);
    const sinForma = JSON.stringify(toJSON());
    await screen.unmount();
    const r = await render(<BotonIA {...props} forma="boton" />);
    expect(JSON.stringify(r.toJSON())).toBe(sinForma);
    expect(screen.queryByText('Analiza tu día')).toBeNull();
  });
});

describe('CA-5: «Con IA» en filas', () => {
  usarMiercoles();

  test('Estudio: sección «Con IA» con «Resumen de hoy» y «Plan de repaso» como filas', async () => {
    // Spec 317 (CA-2): «Resumen de hoy» solo sale con apuntes de hoy.
    await montar({ sesionesExternas: [{ ...SESIONES[0], apuntes: 'Present perfect' }, ...SESIONES.slice(1)] });
    expect(screen.getByRole('header', { name: 'Con IA' })).toBeTruthy();
    expect(screen.getByTestId('boton-analizar-estudio')).toBeTruthy();
    expect(screen.getByText('Resumen de hoy')).toBeTruthy();
    expect(screen.getByTestId('boton-plan-repaso')).toBeTruthy();
    expect(screen.getByText('Plan de repaso')).toBeTruthy();
    expect(screen.queryByText('Resumen de estudio de hoy')).toBeNull();
    expect(screen.queryByText(/Tienes 1 análisis al día/)).toBeNull();
  });

  test('ResumenEstudioCard sin sesiones: la fila dice el motivo, sin caja de aviso', async () => {
    await render(<ResumenEstudioCard esHoy hayDatos sesionesHoy={[]} onAnalizar={jest.fn()} />);
    await act(async () => {});
    expect(screen.queryByRole('text', { name: 'Registra al menos una sesión hoy para analizar tu día' })).toBeNull();
    expect(screen.getByRole('button', { name: /^Resumen de hoy/ })).toBeTruthy();
  });

  test('ResumenEstudioCard con resultado: sin caja exterior y bloques con raya izquierda', async () => {
    const entrada = {
      hora12h: '21:05',
      resultado: {
        veredicto: 7,
        resumenSimple: 'Bien.',
        temasPorRepasar: [{ materia: 'Cálculo', tema: 'Integrales', comprension: 'No tanto', sugerencia: 'Repasa.' }],
      },
    };
    await render(<ResumenEstudioCard esHoy={false} hayDatos entradaResumen={entrada} />);
    const raiz = screen.toJSON();
    expect(plano(raiz.props.style).backgroundColor).toBeUndefined();
    expect(plano(raiz.props.style).borderWidth).toBeUndefined();
    const tema = screen.getByText('Integrales');
    let item = tema.parent;
    while (item && plano(item.props?.style).borderLeftWidth === undefined) item = item.parent;
    const estiloItem = plano(item.props.style);
    expect(estiloItem.backgroundColor).toBeUndefined();
    expect(estiloItem.borderLeftWidth).toBe(TOKENS.borders.widthFocus);
  });

  test('TarjetaPlanRepaso: sin Tarjeta, fila con su detalle', async () => {
    await render(<TarjetaPlanRepaso fechaHoy={HOY} sesiones={[]} materias={MATERIAS} />);
    await act(async () => {});
    const contenedor = screen.getByTestId('tarjeta-plan-repaso');
    expect(plano(contenedor.props.style).backgroundColor).toBeUndefined();
    expect(screen.getByRole('button', { name: /^Plan de repaso con IA/ })).toBeTruthy();
  });
});

describe('CA-6: estadísticas sin cajas', () => {
  const nombres = { m1: 'Inglés', m2: 'Física' };
  const obtener = (id) => ({ id, nombre: nombres[id] });

  test('sin caja exterior ni en cifras; materias en filas sin barras y etiquetas iguales', async () => {
    await render(<EstadisticasEstudioCard sesiones={SESIONES} obtenerMateriaPorId={obtener} fechaHoy={HOY} />);
    const raiz = screen.toJSON();
    expect(plano(raiz.props.style).backgroundColor).toBeUndefined();
    expect(plano(raiz.props.style).borderWidth).toBeUndefined();
    expect(screen.getByRole('header', { name: 'Estadísticas' })).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Últimos 30 días' })).toBeTruthy();
    const cifra = screen.getByLabelText(/^Esta semana: /);
    expect(plano(cifra.props.style).backgroundColor).toBeUndefined();
    const filaIngles = screen.getByLabelText('Inglés: 40 minutos, 1 sesión');
    expect(plano(filaIngles.props.style).backgroundColor).toBeUndefined();
    expect(plano(filaIngles.props.style).borderBottomWidth).toBe(StyleSheet.hairlineWidth);
    expect(filaIngles.children.filter((h) => typeof h === 'object' && h.type === 'View')).toHaveLength(0);
  });
});

describe('CA-7 (Parte B): sin cajas ni números sueltos', () => {
  const leer = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
  const bloqueEstilos = (codigo) => codigo.slice(codigo.indexOf('StyleSheet.create('));
  const sinNumerosSueltos = (texto) =>
    texto
      .replace(/fontWeight: '\d+'/g, '')
      .replace(/\b(flex|flexShrink|flexGrow|minWidth|left|right|top|bottom): [01],?/g, '')
      .match(/:\s*-?\d+(\.\d+)?\b/g);
  const fondosCaja = /backgroundColor: (TOKENS\.colors|C)\.(surface|surfaceElevated)\b/;

  test.each(['src/components/EstadisticasEstudioCard.jsx', 'src/components/estudio/TarjetaPlanRepaso.jsx'])(
    '%s: sin Tarjeta, sin fondos de caja, sin hex ni números sueltos en estilos',
    (rel) => {
      const codigo = leer(rel);
      expect(codigo).not.toMatch(/\bTarjeta\b(?!PlanRepaso)/);
      expect(codigo).not.toMatch(fondosCaja);
      expect(codigo.match(/#[0-9a-fA-F]{3,8}\b/g)).toBeNull();
      expect(sinNumerosSueltos(bloqueEstilos(codigo))).toBeNull();
    }
  );

  test('ResumenEstudioCard: la parte «sin resultado» no tiene caja ni números sueltos', () => {
    const codigo = leer('src/components/ResumenEstudioCard.jsx');
    const sinResultado = codigo.slice(codigo.indexOf('if (esHoy && !entradaResumen)'), codigo.indexOf('const resultado ='));
    expect(sinResultado).toMatch(/forma="fila"/);
    expect(sinResultado).not.toMatch(/style=/);
    expect(codigo).not.toMatch(/tarjetaContenedor|iconoBadgeContenedor|botonCta/);
  });

  test('BotonIA: los estilos de la fila sin fondos de caja ni números sueltos', () => {
    const codigo = bloqueEstilos(leer('src/components/base/BotonIA.jsx'));
    const fila = codigo.slice(codigo.indexOf('filaIA:'));
    expect(fila).not.toMatch(fondosCaja);
    expect(sinNumerosSueltos(fila)).toBeNull();
  });
});
