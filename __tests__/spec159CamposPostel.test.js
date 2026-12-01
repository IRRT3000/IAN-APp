/**
 * Spec 159: campos que entienden lo que se escribe (ley de Postel).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import {
  entradaConUnidad,
  interpretarPeso,
  interpretarReps,
  interpretarSegundos,
  traeUnidad,
} from '../src/utils/entradaNumerica';
import { factorParaPlato, gramosDePorcion, piezasDePorcion, separarCantidadYPlato } from '../src/utils/cantidadPlato';
import { PLATOS_COMUNES } from '../src/data/platosComunes';
import { escalarPlato } from '../src/utils/buscarPlatos';
import LiveModeModal from '../src/components/LiveModeModal';
import ModalAnotarPeso, { MENSAJE_PESO_FORMATO } from '../src/components/cambioFisico/ModalAnotarPeso';
import CampoNumeroAlta from '../src/components/onboarding/CampoNumeroAlta';
import HojaBuscarPlato from '../src/components/nutricion/HojaBuscarPlato';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarSesionActivaDraft: jest.fn(() => Promise.resolve(null)),
  cargarCatalogoPersonalizado: jest.fn(() => Promise.resolve([])),
  cargarNotasEjercicio: jest.fn(() => Promise.resolve({})),
}));

describe('CA-1: peso', () => {
  test.each(['72.5kg', '72,5 kg', '72.5 KG', '72,5 kilos', ' 72.5 '])('«%s» → 72,5', (t) => {
    expect(interpretarPeso(t)).toBe(72.5);
  });
  test('« 72 » → 72 y el texto del campo nunca es «725»', () => {
    expect(interpretarPeso(' 72 ')).toBe(72);
    expect(entradaConUnidad('72.5kg', 'peso')).toBe('72,5');
    expect(entradaConUnidad('72.55 kg', 'peso', { decimales: 2 })).toBe('72,55');
    expect(entradaConUnidad('−80 kg', 'peso')).toBe('-80');
  });
  test('se rechaza lo que no se entiende o sale de los topes de la Spec 092', () => {
    expect(interpretarPeso('kg')).toBeNull();
    expect(interpretarPeso('setenta kg')).toBeNull();
    expect(interpretarPeso('72 lb')).toBeNull();
    expect(interpretarPeso('1e3')).toBeNull();
    expect(interpretarPeso('-80kg')).toBeNull();
    expect(interpretarPeso('0 kg')).toBeNull();
    expect(interpretarPeso('1500 kg')).toBeNull();
    expect(interpretarPeso('350 kg', { min: 20, max: 300 })).toBeNull();
    expect(entradaConUnidad('abc', 'peso')).toBeNull();
  });
  test('solo cifras y separador no cuentan como unidad (sigue el filtro de la Spec 138)', () => {
    expect(traeUnidad('72.')).toBe(false);
    expect(traeUnidad('-80')).toBe(false);
    expect(traeUnidad('72kg')).toBe(true);
  });
});

describe('CA-2: reps y segundos', () => {
  test.each(['10 reps', '10 repeticiones', '10 repeticiónes', 'x10', '10x', '10 rep'])('«%s» → 10', (t) => {
    expect(interpretarReps(t)).toBe(10);
  });
  test.each(['40 s', '40seg', '40 segundos', '40"'])('«%s» → 40 segundos', (t) => {
    expect(interpretarSegundos(t)).toBe(40);
  });
  test('se rechazan decimales, texto sin número y fuera de tope', () => {
    expect(interpretarReps('12,5 reps')).toBeNull();
    expect(interpretarReps('reps')).toBeNull();
    expect(interpretarReps('500 reps')).toBeNull();
    expect(interpretarReps('0 reps')).toBeNull();
    expect(interpretarSegundos('seg')).toBeNull();
    // «12,5 reps» no se redondea: el campo muestra «12,5» y la Spec 105a avisa.
    expect(entradaConUnidad('12,5 reps', 'reps')).toBe('12,5');
  });
});

describe('CA-4: comida', () => {
  test('separa cantidad y nombre', () => {
    expect(separarCantidadYPlato('2 huevos')).toEqual({ nombre: 'huevos', cantidad: 2, gramos: null });
    expect(separarCantidadYPlato('huevos x2')).toEqual({ nombre: 'huevos', cantidad: 2, gramos: null });
    expect(separarCantidadYPlato('½ taza arroz')).toEqual({ nombre: 'arroz', cantidad: 0.5, gramos: null });
    expect(separarCantidadYPlato('1½ plato de arroz')).toEqual({ nombre: 'arroz', cantidad: 1.5, gramos: null });
    expect(separarCantidadYPlato('200 g pollo')).toEqual({ nombre: 'pollo', cantidad: null, gramos: 200 });
    expect(separarCantidadYPlato('300g de pollo')).toEqual({ nombre: 'pollo', cantidad: null, gramos: 300 });
    expect(separarCantidadYPlato('arroz con pollo')).toEqual({ nombre: 'arroz con pollo', cantidad: null, gramos: null });
    expect(separarCantidadYPlato('2')).toEqual({ nombre: '2', cantidad: null, gramos: null });
  });
  test('el factor se aplica con escalarPlato; sin cantidad o fuera de ½–2, como hoy', () => {
    const pechuga = { nombre: 'Pechuga', porcion: '1 pechuga, unos 150 g', kcal: 230, proteinas: 45, carbohidratos: 0, grasas: 5 };
    expect(gramosDePorcion(pechuga.porcion)).toBe(150);
    expect(factorParaPlato(separarCantidadYPlato('300 g pollo'), pechuga)).toBe(2);
    expect(factorParaPlato(separarCantidadYPlato('2 huevos'), pechuga)).toBe(2);
    expect(escalarPlato(pechuga, factorParaPlato(separarCantidadYPlato('300 g pollo'), pechuga)).calorias).toBe(460);
    expect(factorParaPlato(separarCantidadYPlato('5 huevos'), pechuga)).toBe(1);
    expect(factorParaPlato(separarCantidadYPlato('200 g pollo'), { porcion: '1 plato' })).toBe(1);
    expect(factorParaPlato(separarCantidadYPlato('pollo'), pechuga)).toBe(1);
  });
  test('la cantidad cuenta las piezas que ya trae la porción («2 huevos» de revueltos es 1 porción)', () => {
    const plato = (nombre) => PLATOS_COMUNES.find((p) => p.nombre === nombre);
    expect(piezasDePorcion('2 huevos', 'huevos')).toBe(2);
    expect(piezasDePorcion('1 pechuga, unos 150 g', 'huevos')).toBe(1);
    expect(factorParaPlato(separarCantidadYPlato('2 huevos'), plato('Huevos revueltos'))).toBe(1);
    expect(factorParaPlato(separarCantidadYPlato('4 huevos'), plato('Huevos revueltos'))).toBe(2);
    expect(factorParaPlato(separarCantidadYPlato('2 huevos'), plato('Huevos rancheros'))).toBe(1);
    expect(factorParaPlato(separarCantidadYPlato('2 huevos'), plato('Huevo frito'))).toBe(2);
    expect(factorParaPlato(separarCantidadYPlato('2 pizza'), plato('Pizza margarita'))).toBe(1);
  });
  test('«Buscar plato» busca por el nombre y entrega la porción', async () => {
    const onElegir = jest.fn();
    await render(<HojaBuscarPlato visible onCerrar={jest.fn()} onElegir={onElegir} onCalcularConIA={jest.fn()} />);
    await fireEvent.changeText(screen.getByLabelText('Buscar plato'), '300 g pechuga de pollo');
    await fireEvent.press(screen.getByLabelText(/^Pechuga de pollo a la plancha/));
    expect(onElegir).toHaveBeenCalledWith(expect.objectContaining({ nombre: 'Pechuga de pollo a la plancha', factorInicial: 2 }));
  });
});

describe('Campos', () => {
  test('Live Mode: «72.5kg» → «72,5»; «10 reps» → «10»; lo ilegible deja el campo', async () => {
    await render(
      <LiveModeModal
        visible
        ejercicioActivo={{ id: 'e1', nombre: 'Press banca', grupoMuscular: 'Pecho', implemento: 'Barra' }}
        onTerminarEjercicio={jest.fn(() => Promise.resolve(true))}
        onDescartarEjercicio={jest.fn()}
      />
    );
    const peso = await screen.findByLabelText('Peso en kilogramos, serie 1');
    const reps = () => screen.getByLabelText('Repeticiones, serie 1');
    expect(peso.props.maxLength).toBe(10);
    await fireEvent.changeText(peso, '72.5kg');
    expect(screen.getByLabelText('Peso en kilogramos, serie 1').props.value).toBe('72,5');
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), 'hola');
    expect(screen.getByLabelText('Peso en kilogramos, serie 1').props.value).toBe('72,5');
    await fireEvent.changeText(reps(), 'x10');
    expect(reps().props.value).toBe('10');
    await fireEvent.changeText(reps(), '12,5 reps');
    expect(reps().props.value).toBe('12,5');
    // Tecla a tecla, igual que la Spec 138.
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '72.');
    expect(screen.getByLabelText('Peso en kilogramos, serie 1').props.value).toBe('72,');
  });

  test('Anotar peso: «72.5 KG» → «72,5»; ilegible avisa con el error de formato', async () => {
    await render(
      <ModalAnotarPeso visible pesoInicial={70} onCerrar={jest.fn()} onGuardar={jest.fn()} fecha="2026-12-01" fechaHoy="2026-12-01" />
    );
    const campo = () => screen.getByLabelText('Peso en kilogramos');
    expect(campo().props.maxLength).toBe(10);
    await fireEvent.changeText(campo(), '72.5 KG');
    expect(campo().props.value).toBe('72,5');
    await fireEvent.changeText(campo(), 'mucho kg');
    expect(campo().props.value).toBe('72,5');
    expect(screen.getByText(MENSAJE_PESO_FORMATO)).toBeTruthy();
  });

  test('Alta: peso y estatura con unidad; las fechas siguen igual', async () => {
    const onPeso = jest.fn();
    const onEstatura = jest.fn();
    await render(
      <>
        <CampoNumeroAlta unidad decimales={1} maxLength={5} accessibilityLabel="Peso" valor={null} onCambiar={onPeso} />
        <CampoNumeroAlta unidad maxLength={3} accessibilityLabel="Estatura" valor={null} onCambiar={onEstatura} />
        <CampoNumeroAlta maxLength={2} accessibilityLabel="Día" valor={null} onCambiar={jest.fn()} />
      </>
    );
    await fireEvent.changeText(screen.getByLabelText('Peso'), '72.5kg');
    expect(screen.getByLabelText('Peso').props.value).toBe('72,5');
    expect(onPeso).toHaveBeenLastCalledWith(72.5);
    await fireEvent.changeText(screen.getByLabelText('Estatura'), '175.5 cm');
    expect(screen.getByLabelText('Estatura').props.value).toBe('175');
    expect(onEstatura).toHaveBeenLastCalledWith(175);
    expect(screen.getByLabelText('Peso').props.maxLength).toBe(10);
    expect(screen.getByLabelText('Día').props.maxLength).toBe(2);
  });
});
