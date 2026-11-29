/**
 * Spec 045, CA-1: EntradaSuave anima solo la primera vez que se monta cada clave en la sesión.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { EntradaSuave, Text } from '../src/components/base';
import { __reiniciarEntradasParaTests } from '../src/components/base/EntradaSuave';
import { fijarQuitarAnimaciones } from '../src/utils/estadoPantalla';

// Contenedor animado (en el mock de Reanimated, Animated.View es un View que conserva `entering`).
const contenedor = (testID) => screen.getByTestId(testID).parent;

const montar = (clave, testID) =>
  render(
    <EntradaSuave clave={clave} indice={1}>
      <Text testID={testID}>Contenido</Text>
    </EntradaSuave>
  );

describe('EntradaSuave', () => {
  beforeEach(() => __reiniciarEntradasParaTests());

  it('renderiza a sus hijos', async () => {
    await montar('a', 'hijo');
    expect(screen.getByText('Contenido')).toBeTruthy();
  });

  it('la primera vez anima y la segunda con la misma clave no', async () => {
    const primero = await montar('misma', 'hijo');
    expect(contenedor('hijo').props.entering).toBeDefined();
    await primero.unmount();
    await montar('misma', 'hijo');
    expect(contenedor('hijo').props.entering).toBeUndefined();
  });

  it('claves distintas animan cada una', async () => {
    await montar('una', 'hijo-1');
    expect(contenedor('hijo-1').props.entering).toBeDefined();
    await screen.unmount();
    await montar('otra', 'hijo-2');
    expect(contenedor('hijo-2').props.entering).toBeDefined();
  });

  it('un re-render no vuelve a decidir la entrada', async () => {
    const r = await montar('estable', 'hijo');
    const entrada = contenedor('hijo').props.entering;
    await r.rerender(
      <EntradaSuave clave="estable" indice={1}>
        <Text testID="hijo">Contenido</Text>
      </EntradaSuave>
    );
    expect(contenedor('hijo').props.entering).toBe(entrada);
  });

  it('__reiniciarEntradasParaTests vuelve a permitir la entrada', async () => {
    const r = await montar('reinicio', 'hijo');
    await r.unmount();
    __reiniciarEntradasParaTests();
    await montar('reinicio', 'hijo');
    expect(contenedor('hijo').props.entering).toBeDefined();
  });

  it('Spec 103: con «Quitar animaciones» no hay entrada', async () => {
    fijarQuitarAnimaciones(true);
    await montar('sin-animar', 'hijo');
    expect(contenedor('hijo').props.entering).toBeUndefined();
  });
});
