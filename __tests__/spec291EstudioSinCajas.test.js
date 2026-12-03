/**
 * Spec 291: Estudio sin cajas. Parte A: cifra del día (CA-1), pestañas de texto (CA-2),
 * sesiones en filas (CA-3) y CA-7 en lo que toca la Parte A.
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
