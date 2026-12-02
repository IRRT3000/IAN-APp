/**
 * Spec 157 (CA-2, CA-4): guarda de áreas de toque con lista explícita (ver specs/157-ritmo-y-toques/auditoria.md).
 * Monta cada control de la lista y comprueba, en el estilo aplanado (`StyleSheet.flatten`), que el tamaño más el
 * `hitSlop` alcanza 44 × 44. El alto se mide siempre; el ancho, con `width`/`minWidth` (los botones con texto, como
 * «− 250 ml», son más anchos que 44 por su texto y su relleno: basta un relleno lateral de 12 o más).
 * También verifica que conservan su rol y su nombre accesible (Spec 023): el `hitSlop` no los sustituye.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import BotonInfo from '../src/components/base/BotonInfo';
import MenuOpcionesRegistro from '../src/components/entrenamientos/MenuOpcionesRegistro';
import SelectorSemanal from '../src/components/SelectorSemanal';
import TarjetaAgua from '../src/components/nutricion/TarjetaAgua';
import CatalogoEjerciciosModal from '../src/components/CatalogoEjerciciosModal';
import { obtenerFechaLocal } from '../src/utils/dateUtilsLocal';

jest.mock('../src/components/MiniaturaEjercicio', () => () => null);

const MINIMO = 44;

const slop = (h) => {
  if (typeof h === 'number') return { top: h, bottom: h, left: h, right: h };
  return { top: h?.top ?? 0, bottom: h?.bottom ?? 0, left: h?.left ?? 0, right: h?.right ?? 0 };
};

const resolverEstilo = (style) => StyleSheet.flatten(typeof style === 'function' ? style({ pressed: false }) : style) ?? {};

/** Alto y ancho efectivos del área de toque de un elemento host (tamaño declarado + hitSlop). */
function areaToque(elemento) {
  const e = resolverEstilo(elemento.props.style);
  const s = slop(elemento.props.hitSlop);
  const alto = Math.max(e.height ?? 0, e.minHeight ?? 0) + s.top + s.bottom;
  const anchoDeclarado = Math.max(e.width ?? 0, e.minWidth ?? 0);
  const ancho = anchoDeclarado + s.left + s.right;
  const relleno = e.paddingHorizontal ?? e.padding ?? 0;
  return { alto, ancho, relleno, anchoDeclarado };
}

function comprobar(elemento, { conTexto = false } = {}) {
  const { alto, ancho, relleno } = areaToque(elemento);
  expect(alto).toBeGreaterThanOrEqual(MINIMO);
  if (conTexto && ancho < MINIMO) expect(relleno).toBeGreaterThanOrEqual(12);
  else expect(ancho).toBeGreaterThanOrEqual(MINIMO);
  expect(elemento.props.accessibilityRole).toBeTruthy();
  expect(elemento.props.accessibilityLabel).toBeTruthy();
}

describe('Spec 157 (CA-2/CA-4): controles de la lista llegan a 44 × 44', () => {
  test('BotonInfo (i)', async () => {
    await render(<BotonInfo texto="Nota" />);
    comprobar(screen.getByLabelText('Más información'));
  });

  test('MenuOpcionesRegistro «…» y su «Editar»', async () => {
    await render(<MenuOpcionesRegistro nombre="Remo" item={{ id: 'e1' }} onEditar={jest.fn()} onBorrar={jest.fn()} />);
    const mas = screen.getByLabelText('Más opciones de Remo');
    comprobar(mas);
    await fireEvent.press(mas);
    comprobar(screen.getByLabelText('Editar Remo'), { conTexto: true });
  });

  test('SelectorSemanal: flechas de semana', async () => {
    await render(<SelectorSemanal navegable fechaSeleccionada={obtenerFechaLocal()} onSeleccionarFecha={jest.fn()} />);
    comprobar(screen.getByLabelText('Semana anterior'));
    comprobar(screen.getByLabelText('Semana siguiente'));
  });

  test('TarjetaAgua: − y + de agua', async () => {
    await render(<TarjetaAgua fecha={obtenerFechaLocal()} metaGuardada={2000} />);
    comprobar(await screen.findByLabelText('− 250 ml: quitar un vaso de agua'), { conTexto: true });
    comprobar(screen.getByLabelText('+ 250 ml: añadir un vaso de agua'), { conTexto: true });
    comprobar(screen.getByLabelText('+ 500 ml: añadir medio litro de agua'), { conTexto: true });
  });

  test('Catálogo: chips de filtro por grupo y chips de grupo/implemento al crear (36 + hitSlop 4/4)', async () => {
    await render(<CatalogoEjerciciosModal visible onCerrar={jest.fn()} onSeleccionarEjercicio={jest.fn()} />);
    const filtro = screen.getByLabelText('Filtrar por Pecho');
    comprobar(filtro);
    expect(slop(filtro.props.hitSlop)).toEqual({ top: 4, bottom: 4, left: 0, right: 0 });
    await fireEvent.press(screen.getByLabelText('Crear ejercicio personalizado'));
    comprobar(await screen.findByLabelText('Grupo muscular Pecho'));
    comprobar(screen.getByLabelText('Implemento Barra'));
  });
});
