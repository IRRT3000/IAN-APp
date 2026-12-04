/**
 * Spec 286: piezas base sin caja (Seccion, FilaLista, Separador, CifraHeroe) y secundario/chip sin borde visible.
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import * as RN from 'react-native';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as base from '../src/components/base';
import Seccion from '../src/components/base/Seccion';
import FilaLista from '../src/components/base/FilaLista';
import Separador from '../src/components/base/Separador';
import CifraHeroe from '../src/components/base/CifraHeroe';
import Boton from '../src/components/base/Boton';
import Chip from '../src/components/base/Chip';
import BotonIA from '../src/components/base/BotonIA';
import { VARIANTES_DIALOGO } from '../src/components/base/DialogoApp';
import { TOKENS } from '../src/theme/tokens';

const C = TOKENS.colors;
const OCULTOS = { includeHiddenElements: true };
const ventana = (dim = {}) =>
  jest.spyOn(RN.Dimensions, 'get').mockReturnValue({ width: 390, height: 844, scale: 2, fontScale: 1, ...dim });

beforeEach(() => ventana());
afterEach(() => jest.restoreAllMocks());

const estiloDe = (nodo) => {
  const s = nodo.props.style;
  return StyleSheet.flatten(typeof s === 'function' ? s({ pressed: false }) : s);
};
// El host ya trae el estilo resuelto; el estado presionado se provoca con el `responderGrant` del Pressable.
const TOQUE = { nativeEvent: { timestamp: 0, touches: [], changedTouches: [], pageX: 0, pageY: 0, locationX: 0, locationY: 0 }, persist() {}, currentTarget: { measure() {} } };
const estiloPresionado = async (nodo) => {
  await fireEvent(nodo, 'responderGrant', TOQUE);
  return estiloDe(nodo);
};
// Los iconos Feather se pintan como glifos; aquí se sustituyen por un texto con su nombre para poder leerlo.
jest.mock('@expo/vector-icons', () => {
  const ReactMock = require('react');
  const { Text: TextoRN } = require('react-native');
  return { Feather: ({ name }) => ReactMock.createElement(TextoRN, { testID: 'icono-feather' }, name) };
});
const iconos = () => screen.queryAllByTestId('icono-feather', { includeHiddenElements: true }).map((i) => i.props.children);

describe('CA-1: Seccion', () => {
  test('con título pinta un header y sus hijos, sin fondo, borde ni radio; separa con sectionGap', async () => {
    await render(
      <Seccion titulo="Hoy" testID="sec">
        <RN.Text>hijo</RN.Text>
      </Seccion>
    );
    expect(screen.getByRole('header', { name: 'Hoy' })).toBeTruthy();
    expect(screen.getByText('hijo')).toBeTruthy();
    const e = estiloDe(screen.getByTestId('sec'));
    expect(e.marginTop).toBe(TOKENS.layout.sectionGap);
    expect(e.backgroundColor).toBeUndefined();
    expect(e.borderWidth).toBeUndefined();
    expect(e.borderRadius).toBeUndefined();
  });

  test('con `primera` no deja margen arriba', async () => {
    await render(<Seccion primera testID="sec" />);
    expect(estiloDe(screen.getByTestId('sec')).marginTop).toBe(0);
  });

  test('con `accion` muestra el enlace y llama a su onPress', async () => {
    const onPress = jest.fn();
    await render(<Seccion titulo="Comidas" accion={{ texto: 'Ver todo', onPress }} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Ver todo' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('CA-2: FilaLista', () => {
  test('con onPress es un único botón con nombre compuesto, flecha y una llamada', async () => {
    const onPress = jest.fn();
    await render(<FilaLista titulo="Desayuno" detalle="Avena" valor="420 kcal" onPress={onPress} />);
    const botones = screen.getAllByRole('button');
    expect(botones).toHaveLength(1);
    expect(botones[0].props.accessibilityLabel).toBe('Desayuno, Avena, 420 kcal');
    await fireEvent.press(botones[0]);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(iconos()).toContain('chevron-right');
  });

  test('`etiqueta` sustituye al nombre compuesto', async () => {
    await render(<FilaLista titulo="Desayuno" valor="420" etiqueta="Desayuno, 420 calorías" onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Desayuno, 420 calorías' })).toBeTruthy();
  });

  test('sin onPress no es botón ni muestra flecha', async () => {
    await render(<FilaLista titulo="Agua" valor="2 L" />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(iconos()).not.toContain('chevron-right');
  });

  test('alto mínimo, sin fondo en reposo ni radio, línea inferior salvo `ultima`', async () => {
    await render(<FilaLista titulo="Desayuno" onPress={jest.fn()} />);
    const e = estiloDe(screen.getByRole('button'));
    expect(e.minHeight).toBe(TOKENS.touchTarget.minHeight);
    expect(e.backgroundColor).toBeUndefined();
    expect(e.borderRadius).toBeUndefined();
    expect(e.borderBottomWidth).toBe(StyleSheet.hairlineWidth);
    expect(e.borderBottomColor).toBe(C.borderDefault);
    expect((await estiloPresionado(screen.getByRole('button'))).backgroundColor).toBe(C.surfaceInteractive);
    await render(<FilaLista titulo="Cena" onPress={jest.fn()} ultima />);
    expect(estiloDe(screen.getByRole('button')).borderBottomWidth).toBeUndefined();
  });
});

describe('CA-3: FilaLista con letra grande', () => {
  const padreDelValor = () => {
    const valor = screen.getByTestId('fila-lista-valor', OCULTOS);
    const titulo = screen.getByText('Desayuno', OCULTOS);
    return { valor, titulo };
  };

  test('con escala > 1,2 el valor va en la columna del título (debajo)', async () => {
    ventana({ fontScale: 1.3 });
    await render(<FilaLista titulo="Desayuno" detalle="Avena" valor="420 kcal" />);
    const { valor, titulo } = padreDelValor();
    expect(valor.parent.parent).toBe(titulo.parent.parent);
    expect(StyleSheet.flatten(valor.props.style).textAlign).toBeUndefined();
  });

  test('con letra normal el valor va a la derecha, fuera de la columna', async () => {
    await render(<FilaLista titulo="Desayuno" detalle="Avena" valor="420 kcal" />);
    const { valor, titulo } = padreDelValor();
    expect(valor.parent.parent).not.toBe(titulo.parent.parent);
    expect(StyleSheet.flatten(valor.props.style).textAlign).toBe('right');
  });
});

describe('CA-4: Separador', () => {
  test('alto hairline, color borderDefault y sangría', async () => {
    await render(<Separador sangria={TOKENS.spacing.md} />);
    const nodo = screen.toJSON();
    const e = StyleSheet.flatten(nodo.props.style);
    expect(e.height).toBe(StyleSheet.hairlineWidth);
    expect(e.backgroundColor).toBe(C.borderDefault);
    expect(e.marginLeft).toBe(TOKENS.spacing.md);
    expect(nodo.props.importantForAccessibility).toBe('no-hide-descendants');
  });
});

describe('CA-5: CifraHeroe', () => {
  test('un solo nodo accesible con nombre «valor unidad, contexto» y metricXL', async () => {
    await render(<CifraHeroe valor="1.250" unidad="kcal" contexto="quedan de 2.000" testID="cifra" />);
    const nodo = screen.getByTestId('cifra');
    expect(nodo.props.accessible).toBe(true);
    expect(nodo.props.accessibilityLabel).toBe('1.250 kcal, quedan de 2.000');
    const cifra = StyleSheet.flatten(screen.getByText('1.250').props.style);
    expect(cifra.fontSize).toBe(TOKENS.typography.metricXL.fontSize);
    expect(cifra.color).toBe(C.textPrimary);
    expect(iconos()).not.toContain('check');
  });

  test('`cumplida` pinta la cifra en accent, con check y «, meta cumplida»', async () => {
    await render(<CifraHeroe valor="8" unidad="vasos" contexto="de 8" cumplida testID="cifra" />);
    expect(screen.getByTestId('cifra').props.accessibilityLabel).toBe('8 vasos, de 8, meta cumplida');
    expect(StyleSheet.flatten(screen.getByText('8').props.style).color).toBe(C.accent);
    expect(iconos()).toContain('check');
  });

  test('`etiquetaAccesible` sustituye al nombre; con onPress es botón y lo llama', async () => {
    const onPress = jest.fn();
    await render(<CifraHeroe valor="3" unidad="comidas" etiquetaAccesible="3 comidas hoy" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: '3 comidas hoy' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('CA-6: secundario y chip sin borde visible', () => {
  test('Boton secundario: fondo y borde surfaceInteractive; al presionar, borderDefault', async () => {
    await render(<Boton variante="secundario" texto="Cancelar" />);
    const b = screen.getByRole('button');
    expect(estiloDe(b).backgroundColor).toBe(C.surfaceInteractive);
    expect(estiloDe(b).borderColor).toBe(C.surfaceInteractive);
    const presionado = await estiloPresionado(b);
    expect(presionado.backgroundColor).toBe(C.borderDefault);
    expect(presionado.borderColor).toBe(C.borderDefault);
  });

  test('el primario conserva sus colores', async () => {
    await render(<Boton texto="Guardar" />);
    const b = screen.getByRole('button');
    expect(estiloDe(b).backgroundColor).toBe(C.accent);
    expect(estiloDe(b).borderColor).toBe(C.accent);
    expect((await estiloPresionado(b)).borderColor).toBe(C.accent);
  });

  test('Chip sin seleccionar sin borde visible; seleccionado igual que antes', async () => {
    await render(<Chip etiqueta="Fuerza" onPress={jest.fn()} />);
    const chip = screen.getByRole('radio');
    expect(estiloDe(chip).backgroundColor).toBe(C.surfaceInteractive);
    expect(estiloDe(chip).borderColor).toBe(C.surfaceInteractive);
    const presionado = await estiloPresionado(chip);
    expect(presionado.backgroundColor).toBe(C.borderDefault);
    expect(presionado.borderColor).toBe(C.borderDefault);
    await render(<Chip etiqueta="Cardio" seleccionado onPress={jest.fn()} />);
    const activo = screen.getByRole('radio');
    expect(estiloDe(activo).backgroundColor).toBe(C.accentWhite);
    expect(estiloDe(activo).borderColor).toBe(C.accentWhite);
  });

  test('BotonIA sin IA y el secundario de DialogoApp igual que el secundario', async () => {
    await render(<BotonIA texto="Analizar" disponible={false} />);
    const b = screen.getByRole('button');
    expect(estiloDe(b).backgroundColor).toBe(C.surfaceInteractive);
    expect(estiloDe(b).borderColor).toBe(C.surfaceInteractive);
    const presionado = await estiloPresionado(b);
    expect(presionado.backgroundColor).toBe(C.borderDefault);
    expect(presionado.borderColor).toBe(C.borderDefault);
    expect(VARIANTES_DIALOGO.secundario).toEqual(
      expect.objectContaining({
        fondo: C.surfaceInteractive,
        fondoPulsado: C.borderDefault,
        borde: C.surfaceInteractive,
        bordePulsado: C.borderDefault,
      })
    );
  });
});

describe('CA-7: exportadas y solo tokens', () => {
  test('las cuatro piezas salen de base/index.js', () => {
    expect(base.Seccion).toBe(Seccion);
    expect(base.FilaLista).toBe(FilaLista);
    expect(base.Separador).toBe(Separador);
    expect(base.CifraHeroe).toBe(CifraHeroe);
  });

  test.each(['Seccion', 'FilaLista', 'Separador', 'CifraHeroe'])('%s no tiene hex ni fontSize sueltos', (nombre) => {
    const fuente = fs
      .readFileSync(path.join(process.cwd(), 'src', 'components', 'base', `${nombre}.jsx`), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    expect(fuente).not.toMatch(/#[0-9a-fA-F]{3,6}\b/);
    expect(fuente).not.toMatch(/fontSize:\s*\d/);
  });
});
