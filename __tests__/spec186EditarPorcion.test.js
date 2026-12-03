/**
 * Spec 186: editar una comida por porción y macros que cuadran con las kcal (CA-1 a CA-5).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import ModalComidaManual from '../src/components/ModalComidaManual';

const QUESADILLAS = { id: 'c1', nombre: 'Quesadilla de queso', tipo: 'Comida', calorias: 640, proteinas: 30, carbohidratos: 60, grasas: 32 };

const montar = (props = {}) =>
  render(<ModalComidaManual visible tipoInicial="Comida" onCerrar={jest.fn()} onGuardar={jest.fn()} {...props} />);

const valor = (etiqueta) => screen.getByLabelText(etiqueta).props.value;
const macros = () => [valor('Proteínas en gramos'), valor('Carbohidratos en gramos'), valor('Grasas en gramos')];

describe('Spec 186', () => {
  it('CA-1: la porción ½ deja kcal y macros a la mitad; la 1 empieza elegida', async () => {
    await montar({ comidaInicial: QUESADILLAS });
    expect(screen.getByRole('radio', { name: '1 porción' })).toBeChecked();
    expect(screen.getByText('Al cambiar las calorías, los macros se ajustan en proporción hasta que edites uno.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: '½ porción' }));
    expect(screen.getByRole('radio', { name: '½ porción' })).toBeChecked();
    expect(valor('Calorías en kilocalorías')).toBe('320');
    expect(macros()).toEqual(['15', '30', '16']);
  });

  it('CA-2: cambiar las kcal escala los macros; kcal vacía no los toca; guarda lo escalado', async () => {
    const onGuardar = jest.fn();
    await montar({ comidaInicial: QUESADILLAS, onGuardar });
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), '960');
    expect(macros()).toEqual(['45', '90', '48']);
    expect(screen.getByRole('radio', { name: '1½ porciones' })).toBeChecked();
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), '400');
    expect(screen.getByRole('radio', { name: '1 porción' })).not.toBeChecked();
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), '');
    expect(macros()).toEqual(['18,8', '37,5', '20']);
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), '320');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(onGuardar).toHaveBeenCalledWith(
      expect.objectContaining({ calorias: 320, proteinas: 15, carbohidratos: 30, grasas: 16 }),
      'Comida'
    );
  });

  it('CA-3: tras editar un macro, las kcal ya no lo mueven; elegir porción sí', async () => {
    await montar({ comidaInicial: QUESADILLAS });
    await fireEvent.changeText(screen.getByLabelText('Proteínas en gramos'), '20');
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), '320');
    expect(macros()).toEqual(['20', '60', '32']);
    // Spec 276 (CA-1): con macros a mano, la porción escala desde lo que hay en pantalla.
    await fireEvent.press(screen.getByRole('radio', { name: '2 porciones' }));
    expect(valor('Calorías en kilocalorías')).toBe('640');
    expect(macros()).toEqual(['40', '120', '64']);
  });

  it('elegir ½ y volver a 1 deja lo anotado y cancelar no pide descartar', async () => {
    const onCerrar = jest.fn();
    await montar({ comidaInicial: QUESADILLAS, onCerrar });
    await fireEvent.press(screen.getByRole('radio', { name: '½ porción' }));
    await fireEvent.press(screen.getByRole('radio', { name: '1 porción' }));
    expect(valor('Calorías en kilocalorías')).toBe('640');
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCerrar).toHaveBeenCalledTimes(1);
  });

  it('CA-5: al crear no hay porción ni ajuste', async () => {
    await montar();
    expect(screen.queryByRole('radiogroup', { name: 'Porción' })).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), '300');
    expect(macros()).toEqual(['', '', '']);
  });
});
