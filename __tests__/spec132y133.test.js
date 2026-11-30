/**
 * Spec 132: entrada «de fondo» de la trampa del historial (Atrás en la web vuelve a Inicio).
 * Spec 133: franja de descanso compacta para ventanas bajas.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { RETARDO_RECONCILIAR_MS, crearTrampaHistorial } from '../src/utils/trampaHistorial';
import FranjaDescanso from '../src/components/entrenamientos/FranjaDescanso';

describe('Spec 132: pantalla de fondo en la trampa', () => {
  let history;
  let oyente;
  let pila;
  let trampa;
  const reconciliar = () => jest.advanceTimersByTime(RETARDO_RECONCILIAR_MS + 1);

  beforeEach(() => {
    jest.useFakeTimers({ now: 1000 });
    pila = [];
    history = { pushState: jest.fn(), back: jest.fn(() => setTimeout(() => oyente && oyente(), 5)) };
    trampa = crearTrampaHistorial({
      obtenerHistory: () => history,
      escucharPopstate: (fn) => {
        oyente = fn;
      },
      esSuperior: (id) => pila[pila.length - 1] === id,
    });
  });
  afterEach(() => jest.useRealTimers());

  test('solo la pantalla: Atrás llama a su alVolver y no repone la entrada al quitarla', () => {
    const aInicio = jest.fn();
    const quitar = trampa.registrar('pantalla', () => aInicio, { fondo: true });
    reconciliar();
    expect(history.pushState).toHaveBeenCalledTimes(1);
    oyente();
    expect(aInicio).toHaveBeenCalledTimes(1);
    quitar();
    reconciliar();
    expect(history.pushState).toHaveBeenCalledTimes(1);
    expect(history.back).not.toHaveBeenCalled();
  });

  test('con un modal encima, Atrás cierra el modal aunque la pantalla se registrara después', () => {
    const cerrarModal = jest.fn();
    const aInicio = jest.fn();
    // Un modal que no está en la pila del gestor (esSuperior falso para todos) y la pantalla registrada después.
    const quitarModal = trampa.registrar('modal', () => cerrarModal);
    const quitarPantalla = trampa.registrar('pantalla', () => aInicio, { fondo: true });
    reconciliar();
    expect(history.pushState).toHaveBeenCalledTimes(1);
    oyente();
    expect(cerrarModal).toHaveBeenCalledTimes(1);
    expect(aInicio).not.toHaveBeenCalled();
    quitarModal();
    reconciliar();
    // Sigue la pantalla: se repone la única entrada.
    expect(history.pushState).toHaveBeenCalledTimes(2);
    oyente();
    expect(aInicio).toHaveBeenCalledTimes(1);
    quitarPantalla();
  });

  test('cambiar de pestaña (baja y alta en el mismo instante) no toca el historial', () => {
    const quitar1 = trampa.registrar('pantalla', () => jest.fn(), { fondo: true });
    reconciliar();
    quitar1();
    const quitar2 = trampa.registrar('pantalla', () => jest.fn(), { fondo: true });
    reconciliar();
    expect(history.pushState).toHaveBeenCalledTimes(1);
    expect(history.back).not.toHaveBeenCalled();
    quitar2();
    reconciliar();
    expect(history.back).toHaveBeenCalledTimes(1);
  });
});

describe('Spec 133: FranjaDescanso compacta', () => {
  const estilo = (el) => StyleSheet.flatten(el.props.style);

  test('sin la prop, igual que antes; con ella, menos relleno y botones de 44 px', async () => {
    const { rerender } = await render(<FranjaDescanso restante={90} terminado={false} incrustada />);
    const sumar = () => screen.getByRole('button', { name: 'Sumar 15 segundos' });
    expect(estilo(sumar()).paddingHorizontal).toBe(16);
    await rerender(<FranjaDescanso restante={90} terminado={false} incrustada compacta />);
    expect(estilo(sumar()).paddingHorizontal).toBe(8);
    expect(estilo(sumar()).minHeight).toBe(44);
  });
});
