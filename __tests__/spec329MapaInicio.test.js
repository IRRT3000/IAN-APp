import '../test-utils/setupComponentes';
import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import CalendarioInicio from '../src/components/inicio/CalendarioInicio';
import { aplicarTema, TOKENS } from '../src/theme/tokens';
import { contraste } from '../src/utils/contraste';

const HOY = '2026-12-15';
const DIAS = [10, 11, 12, 13, 14];
const resumenAnual = Object.fromEntries(DIAS.map((dia, nivelColor) => [`2026-12-${dia}`, { nivelColor }]));
const estilo = (nodo) => StyleSheet.flatten(nodo.props.style);

afterEach(() => aplicarTema('oscuro'));

test.each([
  ['oscuro', ['#353735', '#565D56', '#7A897A', '#9EB5A1', '#CCE7D0']],
  ['claro', ['#EEEFEC', '#CDD7CD', '#9CAF9F', '#637C6B', '#375140']],
])('pinta los cinco fondoCelda desaturados en días y leyenda del tema %s', async (tema, fondos) => {
  aplicarTema(tema);
  await render(<CalendarioInicio anio={2026} mes={11} fechaHoy={HOY} resumenAnual={resumenAnual} />);

  for (const [nivel, fondo] of fondos.entries()) {
    const dia = DIAS[nivel];
    const estado = nivel === 0 ? 'sin actividad' : `actividad nivel ${nivel} de 4`;
    const celda = screen.getByRole('button', { name: new RegExp(`${dia} de diciembre, ${estado}$`) });
    const muestra = screen.getByTestId(`leyenda-cuadro-${nivel}`, { includeHiddenElements: true });
    const cifra = screen.getByText(String(dia));
    expect(estilo(celda).backgroundColor).toBe(fondo);
    expect(estilo(muestra).backgroundColor).toBe(fondo);
    expect(estilo(cifra).color).toBe(TOKENS.colors.maqueta.mapa.niveles[nivel].tintaCelda);
    expect(contraste(estilo(cifra).color, fondo)).toBeGreaterThanOrEqual(4.5);
  }
});

test('el mes mantiene el grupo de teclado, contorno de hoy y acceso a días que ya llegaron', async () => {
  const onSelectDay = jest.fn();
  const onVerAnio = jest.fn();
  await render(<CalendarioInicio anio={2026} mes={11} fechaHoy={HOY} onSelectDay={onSelectDay} onVerAnio={onVerAnio} />);
  const rejilla = screen.getByLabelText('Mapa de diciembre de 2026');
  const hoy = screen.getByRole('button', { name: /15 de diciembre, hoy/ });
  const futuro = screen.getByRole('button', { name: /16 de diciembre, día futuro/ });
  expect(rejilla.props.dataSet.rejillaFechas).toBe('mes');
  expect(estilo(screen.getByTestId('contorno-dia-hoy')).borderColor).toBe(TOKENS.colors.maqueta.mapa.contorno);
  expect(estilo(futuro).backgroundColor).toBe('transparent');
  expect(futuro).toBeDisabled();
  await fireEvent.press(hoy);
  await fireEvent.press(futuro);
  expect(onSelectDay.mock.calls).toEqual([[HOY]]);
  await fireEvent.press(screen.getByRole('button', { name: 'Ver año completo' }));
  expect(onVerAnio).toHaveBeenCalledTimes(1);
});
