/** Specs 208 (macros que no cuadran), 209 (puntos de Entrenos), 210 (tendencia explicada) y 211 (orden del día). */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import ModalComidaManual from '../src/components/ModalComidaManual';
import EntrenamientosView from '../src/components/EntrenamientosView';
import GraficaPeso from '../src/components/cambioFisico/GraficaPeso';
import { kcalNoCuadran } from '../src/utils/validacionComida';
import { ordenarComidasDelDia } from '../src/utils/momentoComida';
import { obtenerFechaLocal } from '../src/services/storage';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);

beforeEach(() => AsyncStorage.clear());

describe('Spec 208', () => {
  test('umbral: más del 25 % y más de 100 kcal; sin macros o sin kcal, nada', () => {
    expect(kcalNoCuadran({ calorias: '100', proteinas: '50', carbohidratos: '50', grasas: '50' })).toBe(850);
    // 400 frente a 500: 100 exactas (25 % exacto) no avisa.
    expect(kcalNoCuadran({ calorias: '400', proteinas: '62.5', carbohidratos: '62.5', grasas: '0' })).toBeNull();
    // 400 frente a 504: sí.
    expect(kcalNoCuadran({ calorias: '400', proteinas: '63.5', carbohidratos: '62.5', grasas: '0' })).toBe(504);
    expect(kcalNoCuadran({ calorias: '1000', proteinas: '50', carbohidratos: '50', grasas: '' })).toBe(400);
    // 60 % pero solo 60 kcal.
    expect(kcalNoCuadran({ calorias: '100', proteinas: '40', carbohidratos: '', grasas: '' })).toBeNull();
    expect(kcalNoCuadran({ calorias: '500', proteinas: '', carbohidratos: '', grasas: '' })).toBeNull();
    expect(kcalNoCuadran({ calorias: '', proteinas: '50', carbohidratos: '50', grasas: '50' })).toBeNull();
  });

  test('el modal lo dice sin bloquear el guardado', async () => {
    await render(<ModalComidaManual visible tipoInicial="Comida" onCerrar={jest.fn()} onGuardar={jest.fn()} />);
    await fireEvent.changeText(screen.getByLabelText('Nombre del plato, obligatorio'), 'Prueba');
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), '100');
    expect(screen.queryByText(/^Tus macros suman/)).toBeNull();
    for (const campo of ['Proteínas en gramos', 'Carbohidratos en gramos', 'Grasas en gramos']) {
      await fireEvent.changeText(screen.getByLabelText(campo), '50');
    }
    expect(screen.getByText('Tus macros suman unas 850 kcal.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Guardar/ })).not.toBeDisabled();
  });
});

describe('Spec 209', () => {
  test('la tira de Entrenos marca solo días con entreno', async () => {
    const hoy = obtenerFechaLocal();
    await render(
      <EntrenamientosView
        entrenamientos={[{ id: 'e1', fecha: hoy, ejercicio: 'Remo', grupoMuscular: 'Espalda', implemento: 'Barra', series: 1, repeticiones: 8, peso: 50, seriesDetalle: [{ serie: 1, peso: 50, repeticiones: 8 }], creadoEn: 1 }]}
        onEntrenamientosActualizados={jest.fn()}
      />
    );
    const conActividad = await screen.findAllByLabelText(/con actividad/);
    expect(conActividad).toHaveLength(1);
    expect(conActividad[0].props.accessibilityLabel).toMatch(/hoy/);
  });
});

describe('Spec 210', () => {
  const r = (fecha, pesoKg) => ({ id: fecha, fecha, pesoKg, creadoEn: 1 });
  const AYUDA = 'Tu peso sin los altibajos de cada día: cambia poco a poco.';
  test('la ayuda sale con la tendencia y no con un solo peso', async () => {
    await render(<GraficaPeso registros={[r('2026-09-15', 80.1), r('2026-11-10', 79), r('2026-11-27', 78.4)]} hoy="2026-11-28" />);
    expect(screen.getByText(AYUDA)).toBeTruthy();
    await screen.rerender(<GraficaPeso registros={[r('2026-11-27', 78.4)]} hoy="2026-11-28" />);
    expect(screen.queryByText(AYUDA)).toBeNull();
  });
});

describe('Spec 211', () => {
  test('por momento del día y, dentro, de la más antigua a la más nueva; sin momento al final', () => {
    // La lista guardada va de la más nueva a la más antigua.
    const lista = [
      { id: 's2', tipo: 'Snack' },
      { id: 'x', tipo: 'Merienda' },
      { id: 'c', tipo: 'Cena' },
      { id: 's1', tipo: 'Snack' },
      { id: 'co', tipo: 'Comida' },
      { id: 'd', tipo: 'Desayuno' },
    ];
    const copia = [...lista];
    expect(ordenarComidasDelDia(lista).map((c) => c.id)).toEqual(['d', 'co', 's1', 's2', 'c', 'x']);
    expect(lista).toEqual(copia);
    expect(ordenarComidasDelDia(null)).toEqual([]);
  });
});
