/**
 * Spec 188: la comida recuerda su porción y el editor usa coma decimal (CA-1 a CA-5).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import ModalComidaManual from '../src/components/ModalComidaManual';
import { actualizarComida, cargarComidas, guardarComida } from '../src/services/storage';

const ARROZ = { id: 'a1', fecha: '2026-12-02', nombre: 'Arroz con pollo', tipo: 'Comida', calorias: 1200, proteinas: 70, carbohidratos: 150, grasas: 33, porcion: 2 };

const montar = (props = {}) =>
  render(<ModalComidaManual visible tipoInicial="Comida" onCerrar={jest.fn()} onGuardar={jest.fn()} {...props} />);
const valor = (etiqueta) => screen.getByLabelText(etiqueta).props.value;

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('CA-1, CA-3 y CA-4: storage', () => {
  test('guarda ½/1½/2, no guarda 1 ni basura; actualizar cambia, quita o conserva', async () => {
    await guardarComida({ ...ARROZ });
    await guardarComida({ ...ARROZ, id: 'a2', porcion: 1 });
    await guardarComida({ ...ARROZ, id: 'a3', porcion: 7 });
    let lista = await cargarComidas();
    expect(lista.find((c) => c.id === 'a1').porcion).toBe(2);
    expect('porcion' in lista.find((c) => c.id === 'a2')).toBe(false);
    expect('porcion' in lista.find((c) => c.id === 'a3')).toBe(false);
    lista = await actualizarComida('a1', { nombre: 'Arroz' });
    expect(lista.find((c) => c.id === 'a1').porcion).toBe(2);
    lista = await actualizarComida('a1', { calorias: 900, porcion: 1.5 });
    expect(lista.find((c) => c.id === 'a1').porcion).toBe(1.5);
    lista = await actualizarComida('a1', { calorias: 700, porcion: 1 });
    expect('porcion' in lista.find((c) => c.id === 'a1')).toBe(false);
  });
});

describe('CA-2, CA-3 y CA-5: editor', () => {
  test('abre en la porción guardada; 1½ de un plato anotado ×2 son 900 kcal; guarda la porción', async () => {
    const onGuardar = jest.fn();
    await montar({ comidaInicial: ARROZ, onGuardar });
    expect(screen.getByRole('radio', { name: '2 porciones' })).toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: '1½ porciones' }));
    expect(valor('Calorías en kilocalorías')).toBe('900');
    expect(valor('Proteínas en gramos')).toBe('52,5');
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), '300');
    expect(screen.getByRole('radio', { name: '½ porción' })).toBeChecked();
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(onGuardar).toHaveBeenCalledWith(expect.objectContaining({ calorias: 300, proteinas: 17.5, porcion: 0.5 }), 'Comida');
  });

  test('comida vieja sin porción: 1 marcada; macros a mano dejan la porción en 1 al guardar', async () => {
    const onGuardar = jest.fn();
    const { porcion: _sin, ...vieja } = ARROZ;
    await montar({ comidaInicial: vieja, onGuardar });
    expect(screen.getByRole('radio', { name: '1 porción' })).toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: '2 porciones' }));
    await fireEvent.changeText(screen.getByLabelText('Grasas en gramos'), '40,5');
    expect(screen.getByRole('radio', { name: '2 porciones' })).not.toBeChecked();
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(onGuardar).toHaveBeenCalledWith(expect.objectContaining({ calorias: 2400, grasas: 40.5, porcion: 1 }), 'Comida');
  });

  test('al crear no se envía porción', async () => {
    const onGuardar = jest.fn();
    await montar({ onGuardar });
    await fireEvent.changeText(screen.getByLabelText('Nombre del plato, obligatorio'), 'Pan');
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), '200');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar en mi día' }));
    expect(onGuardar.mock.calls[0][0]).not.toHaveProperty('porcion');
  });
});
