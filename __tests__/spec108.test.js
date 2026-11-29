/**
 * Spec 108: errores que se oyen (RF-1), catálogo vacío (RF-2), diálogos con nombre (RF-4) y foco de
 * respaldo (RF-5). Las funciones de foco se prueban con nodos simulados.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { Platform } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import AvisoError from '../src/components/base/AvisoError';
import TextoErrorCampo from '../src/components/base/TextoErrorCampo';
import { crearGestorModales } from '../src/utils/gestorModales';
import {
  buscarTituloPantalla,
  enfocarNodo,
  enlazarTitulo,
  esVisible,
  focoPerdido,
  obtenerRespaldoFoco,
} from '../src/utils/focoRespaldo';
import { primerCampoConError } from '../src/components/entrenamientos/ModalCardio';

afterEach(() => jest.restoreAllMocks());

describe('CA-1: AvisoError y TextoErrorCampo', () => {
  test('en la web, AvisoError tiene el rol alert y el texto completo dentro', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    await render(<AvisoError mensaje="Serie 1: faltan las repeticiones." />);
    const alerta = screen.getByRole('alert');
    expect(alerta).toHaveTextContent(/Serie 1: faltan las repeticiones\.$/);
    expect(alerta.props['aria-live']).toBe('assertive');
  });

  test('en nativo no lleva el rol (lo anuncia anunciarError, B3) pero se ve el texto', async () => {
    await render(<AvisoError mensaje="No se pudo guardar." />);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('No se pudo guardar.')).toBeTruthy();
  });

  test('sin mensaje no pinta nada', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    await render(<AvisoError mensaje="" />);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('TextoErrorCampo: rol alert solo en la web y nada si no hay texto', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const vista = await render(<TextoErrorCampo>Escribe los minutos.</TextoErrorCampo>);
    expect(screen.getByRole('alert')).toHaveTextContent('Escribe los minutos.');
    await vista.rerender(<TextoErrorCampo>{null}</TextoErrorCampo>);
    expect(screen.queryByRole('alert')).toBeNull();
    jest.replaceProperty(Platform, 'OS', 'android');
    await vista.rerender(<TextoErrorCampo>Escribe los minutos.</TextoErrorCampo>);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('CA-3: cardio enfoca el primer campo con error, en el orden de la pantalla', () => {
  test('primerCampoConError sigue actividad → nombre → minutos → distancia', () => {
    expect(primerCampoConError({ distancia: 'x', minutos: 'y' })).toBe('minutos');
    expect(primerCampoConError({ distancia: 'x', nombre: 'n' })).toBe('nombre');
    expect(primerCampoConError({ actividad: 'a', minutos: 'm' })).toBe('actividad');
    expect(primerCampoConError({ minutos: null })).toBeNull();
    expect(primerCampoConError(undefined)).toBeNull();
  });
});

/** Nodo del DOM simulado con lo justo para las funciones de foco. */
const nodo = ({ tag = 'DIV', atributos = {}, texto = '', padre = null, hijos = [], visible = true, inert = false } = {}) => {
  const n = {
    tagName: tag,
    id: atributos.id || '',
    inert,
    isConnected: true,
    textContent: texto,
    parentElement: padre,
    offsetParent: visible ? {} : null,
    atributos: { ...atributos },
    hijos,
    focus: jest.fn(),
    getAttribute(k) {
      return k in this.atributos ? this.atributos[k] : null;
    },
    setAttribute(k, v) {
      this.atributos = { ...this.atributos, [k]: v };
      if (k === 'id') this.id = v;
    },
    removeAttribute(k) {
      const { [k]: _quitado, ...resto } = this.atributos;
      this.atributos = resto;
    },
    hasAttribute(k) {
      return k in this.atributos;
    },
    querySelectorAll(sel) {
      const todos = [];
      const recorrer = (h) => h.forEach((x) => { todos.push(x); recorrer(x.hijos); });
      recorrer(this.hijos);
      if (sel === '[role="heading"]') return todos.filter((x) => x.getAttribute('role') === 'heading');
      if (sel === '[aria-modal="true"]') return todos.filter((x) => x.getAttribute('aria-modal') === 'true');
      return [];
    },
    querySelector(sel) {
      return this.querySelectorAll(sel)[0] || null;
    },
  };
  hijos.forEach((h) => { h.parentElement = n; });
  return n;
};

describe('CA-4: enlazarTitulo', () => {
  test('pone aria-labelledby con el id del primer encabezado con texto (y le crea uno)', () => {
    const vacio = nodo({ atributos: { role: 'heading' }, texto: '' });
    const titulo = nodo({ atributos: { role: 'heading' }, texto: 'Catálogo de Ejercicios' });
    const dialogo = nodo({ atributos: { 'aria-modal': 'true' }, hijos: [vacio, titulo] });
    expect(enlazarTitulo(dialogo, { crearId: () => 'titulo-1' })).toBe(titulo);
    expect(titulo.id).toBe('titulo-1');
    expect(dialogo.getAttribute('aria-labelledby')).toBe('titulo-1');
  });

  test('respeta el id que ya tiene el encabezado (DialogoApp)', () => {
    const titulo = nodo({ atributos: { role: 'heading', id: 'propio' }, texto: '¿Borrar?' });
    const dialogo = nodo({ hijos: [titulo] });
    enlazarTitulo(dialogo, { crearId: () => 'otro' });
    expect(dialogo.getAttribute('aria-labelledby')).toBe('propio');
  });

  test('sin encabezado usa la etiqueta como aria-label; sin etiqueta no toca nada', () => {
    const dialogo = nodo({ hijos: [nodo({ texto: 'Hola' })] });
    expect(enlazarTitulo(dialogo, { etiqueta: 'Resumen del día' })).toBeNull();
    expect(dialogo.getAttribute('aria-label')).toBe('Resumen del día');
    const otro = nodo();
    enlazarTitulo(otro);
    expect(otro.hasAttribute('aria-label')).toBe(false);
    expect(otro.hasAttribute('aria-labelledby')).toBe(false);
    expect(enlazarTitulo(null)).toBeNull();
  });
});

describe('CA-5: foco de respaldo', () => {
  const crearRaiz = () => ({ inert: false, setAttribute: jest.fn(), removeAttribute: jest.fn() });

  test('sin candidatos y con la pila vacía, se pide el respaldo diferido (y se reintenta a 100 ms)', () => {
    const programados = [];
    const programar = (fn, ms) => programados.push({ fn, ms });
    const titulo = { focus: jest.fn() };
    const respaldos = [null, titulo];
    const obtenerRespaldo = jest.fn(() => respaldos.shift());
    const enfocarRespaldo = jest.fn((n) => {
      if (!n) return false;
      n.focus();
      return true;
    });
    const g = crearGestorModales({ obtenerRaiz: crearRaiz, obtenerActivo: () => null, obtenerRespaldo, enfocarRespaldo, programar });
    g.abrir('a');
    g.cerrar('a');
    expect(obtenerRespaldo).not.toHaveBeenCalled();
    expect(programados.map((p) => p.ms)).toEqual([0]);
    programados.shift().fn();
    expect(programados.map((p) => p.ms)).toEqual([100]);
    programados.shift().fn();
    expect(obtenerRespaldo).toHaveBeenCalledTimes(2);
    // Sin modales en la pila se pide el título de la pantalla (no se mira el modal que aún se funde).
    expect(obtenerRespaldo).toHaveBeenCalledWith(false);
    expect(titulo.focus).toHaveBeenCalledTimes(1);
  });

  test('body no cuenta como foco previo: al cerrar va al respaldo', () => {
    const body = { tagName: 'BODY', isConnected: true, focus: jest.fn() };
    const titulo = { focus: jest.fn() };
    const programar = (fn) => fn();
    const g = crearGestorModales({
      obtenerRaiz: crearRaiz,
      obtenerActivo: () => body,
      obtenerRespaldo: () => titulo,
      enfocarRespaldo: (n) => (n.focus(), true),
      programar,
    });
    g.abrir('alta');
    g.cerrar('alta');
    expect(body.focus).not.toHaveBeenCalled();
    expect(titulo.focus).toHaveBeenCalledTimes(1);
  });

  test('con otro modal abierto y sin candidatos, el respaldo va enseguida (título del de arriba)', () => {
    const programar = jest.fn();
    const tituloModal = { focus: jest.fn() };
    const g = crearGestorModales({
      obtenerRaiz: crearRaiz,
      obtenerActivo: () => null,
      obtenerRespaldo: (hayModales) => (hayModales ? tituloModal : null),
      enfocarRespaldo: (n) => (n.focus(), true),
      programar,
    });
    g.abrir('a');
    g.abrir('b');
    g.cerrar('b');
    expect(tituloModal.focus).toHaveBeenCalledTimes(1);
    expect(programar).not.toHaveBeenCalled();
  });

  test('cerrar un modal que no es el de arriba devuelve el foco al título del de arriba, no a su opener', () => {
    const empezar = { tagName: 'BUTTON', isConnected: true, focus: jest.fn() };
    const elegir = { tagName: 'BUTTON', isConnected: true, focus: jest.fn() };
    let activo = empezar;
    const tituloLive = { focus: jest.fn() };
    const g = crearGestorModales({
      obtenerRaiz: crearRaiz,
      obtenerActivo: () => activo,
      obtenerRespaldo: () => tituloLive,
      enfocarRespaldo: (n) => (n.focus(), true),
      programar: jest.fn(),
    });
    g.abrir('catalogo');
    activo = elegir;
    g.abrir('live');
    g.cerrar('catalogo');
    expect(empezar.focus).not.toHaveBeenCalled();
    expect(tituloLive.focus).toHaveBeenCalledTimes(1);
    expect(g.esSuperior('live')).toBe(true);
  });

  test('si hay un control al que volver, el respaldo no se usa', () => {
    const boton = { tagName: 'BUTTON', isConnected: true, focus: jest.fn() };
    const obtenerRespaldo = jest.fn();
    const g = crearGestorModales({ obtenerRaiz: crearRaiz, obtenerActivo: () => boton, obtenerRespaldo, programar: jest.fn() });
    g.abrir('a');
    g.cerrar('a');
    expect(boton.focus).toHaveBeenCalledTimes(1);
    expect(obtenerRespaldo).not.toHaveBeenCalled();
  });

  test('título de la pantalla: el primer encabezado visible (sin aria-hidden, inert ni display none)', () => {
    const oculto = nodo({ atributos: { role: 'heading' }, texto: 'Oculto', visible: false });
    const dentroDeOculto = nodo({ atributos: { role: 'heading' }, texto: 'Tras aria-hidden' });
    const capaOculta = nodo({ atributos: { 'aria-hidden': 'true' }, hijos: [dentroDeOculto] });
    const bueno = nodo({ atributos: { role: 'heading' }, texto: 'Inicio' });
    const raiz = nodo({ atributos: { id: 'root' }, hijos: [oculto, capaOculta, bueno] });
    expect(esVisible(dentroDeOculto)).toBe(false);
    expect(buscarTituloPantalla(raiz)).toBe(bueno);
    raiz.inert = true;
    expect(buscarTituloPantalla(raiz)).toBeNull();
  });

  test('obtenerRespaldoFoco: con un modal, su título; sin modales, el de la pantalla', () => {
    const tituloPantalla = nodo({ atributos: { role: 'heading' }, texto: 'Entrenos' });
    const raiz = nodo({ hijos: [tituloPantalla] });
    const tituloModal = nodo({ atributos: { role: 'heading' }, texto: 'Catálogo' });
    const modal = nodo({ atributos: { 'aria-modal': 'true' }, hijos: [tituloModal] });
    const documento = (conModal) => {
      const cuerpo = nodo({ tag: 'BODY', hijos: conModal ? [raiz, modal] : [raiz] });
      return {
        querySelector: (s) => cuerpo.querySelector(s),
        querySelectorAll: (s) => cuerpo.querySelectorAll(s),
        getElementById: (id) => (id === 'root' ? raiz : null),
      };
    };
    expect(obtenerRespaldoFoco(documento(true))).toBe(tituloModal);
    expect(obtenerRespaldoFoco(documento(false))).toBe(tituloPantalla);
  });

  test('enfocarNodo pone tabindex="-1" si falta y focusPerdido reconoce body y nodos sueltos', () => {
    const titulo = nodo({ atributos: { role: 'heading' } });
    expect(enfocarNodo(titulo)).toBe(true);
    expect(titulo.getAttribute('tabindex')).toBe('-1');
    expect(titulo.focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(enfocarNodo(null)).toBe(false);
    expect(focoPerdido(null)).toBe(true);
    expect(focoPerdido({ tagName: 'BODY' })).toBe(true);
    expect(focoPerdido({ tagName: 'BUTTON', isConnected: false })).toBe(true);
    expect(focoPerdido({ tagName: 'BUTTON', isConnected: true })).toBe(false);
  });
});
