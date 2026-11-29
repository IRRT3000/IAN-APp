/** Spec 091, CA-3: escanear o escribir un código rellena «Registrar comida». */
import '../test-utils/setupComponentes';
import React from 'react';
import { Linking, Platform, StyleSheet } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useCameraPermissions } from 'expo-camera';
import ModalComidaManual from '../src/components/ModalComidaManual';
import * as off from '../src/services/openFoodFacts';
import * as gemini from '../src/services/gemini';
import { sanearIngredientes } from '../src/utils/ingredientes';

const PRODUCTO = {
  codigo: '3017624010701',
  nombre: 'Crema de cacao',
  marca: 'Marca',
  unidad: 'g',
  porcionG: 15,
  faltan: [],
  por100: { calorias: 539, proteinas: 6.3, carbohidratos: 57.5, grasas: 30.9 },
};

const montar = (props = {}) =>
  render(<ModalComidaManual visible tipoInicial="Comida" onCerrar={jest.fn()} onGuardar={jest.fn()} {...props} />);
const valor = (etiqueta) => screen.getByLabelText(etiqueta).props.value;
const abrirEscaner = () => fireEvent.press(screen.getByRole('button', { name: 'Escanear código de barras' }));
const buscarEscrito = async (codigo) => {
  await fireEvent.changeText(screen.getByLabelText('Código de barras'), codigo);
  await fireEvent.press(screen.getByRole('button', { name: 'Buscar el código' }));
};

afterEach(() => {
  jest.restoreAllMocks();
  useCameraPermissions.mockImplementation(() => [{ granted: true, canAskAgain: true }, jest.fn(), jest.fn()]);
});

it('escribir el código, ver el producto, cambiar gramos y «Usar» rellena el formulario', async () => {
  jest.spyOn(off, 'buscarProducto').mockResolvedValue(PRODUCTO);
  await montar();
  await abrirEscaner();
  expect(screen.getByTestId('camara')).toBeTruthy();
  await buscarEscrito('3017624010701');
  expect(await screen.findByText('Crema de cacao')).toBeTruthy();
  expect(screen.getByText('Por 100 g: 539 kcal · P 6,3 g · C 57,5 g · G 30,9 g')).toBeTruthy();
  expect(screen.getByText('Datos de Open Food Facts')).toBeTruthy();
  expect(valor('Cantidad en gramos')).toBe('15');
  await fireEvent.press(screen.getByRole('button', { name: 'Añadir 10 g' }));
  expect(valor('Cantidad en gramos')).toBe('25');
  expect(screen.getByText('135 kcal · P 1,6 g · C 14,4 g · G 7,7 g')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Usar estos datos' }));
  expect(valor('Nombre del plato, obligatorio')).toBe('Crema de cacao (25 g)');
  expect(valor('Calorías en kilocalorías')).toBe('135');
  expect(valor('Proteínas en gramos')).toBe('1.6');
  expect(valor('Grasas en gramos')).toBe('7.7');
});

it('la cámara procesa un solo código aunque lo lea varias veces', async () => {
  let resolver;
  jest.spyOn(off, 'buscarProducto').mockImplementation(() => new Promise((r) => (resolver = r)));
  await montar();
  await abrirEscaner();
  const camara = screen.getByTestId('camara');
  camara.props.onBarcodeScanned({ data: '3017624010701' });
  camara.props.onBarcodeScanned({ data: '3017624010701' });
  expect(off.buscarProducto).toHaveBeenCalledTimes(1);
  resolver(PRODUCTO);
  expect(await screen.findByText('Crema de cacao')).toBeTruthy();
});

it.each([
  ['no-encontrado', 'No encontramos ese producto. Puedes registrarlo a mano.'],
  ['sin-datos', 'Ese producto no tiene calorías en Open Food Facts.'],
  ['red', 'Sin conexión. Vuelve a intentarlo.'],
  ['invalido', 'Ese código no es válido.'],
])('error %s muestra su mensaje y deja escanear otro', async (tipo, texto) => {
  jest.spyOn(off, 'buscarProducto').mockRejectedValue(new off.ErrorProducto(tipo));
  await montar();
  await abrirEscaner();
  await buscarEscrito('123');
  expect(await screen.findByText(texto)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Escanear otro' }));
  expect(screen.getByLabelText('Código de barras')).toBeTruthy();
});

it('sin permiso: «Permitir» lo pide; si ya se negó, «Abrir ajustes»', async () => {
  const pedir = jest.fn();
  useCameraPermissions.mockImplementation(() => [{ granted: false, canAskAgain: true }, pedir, jest.fn()]);
  const { unmount } = await montar();
  await abrirEscaner();
  expect(screen.getByText('Para escanear, permite el uso de la cámara.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Permitir' }));
  expect(pedir).toHaveBeenCalled();
  await unmount();
  useCameraPermissions.mockImplementation(() => [{ granted: false, canAskAgain: false }, pedir, jest.fn()]);
  const ajustes = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  await montar();
  await abrirEscaner();
  await fireEvent.press(screen.getByRole('button', { name: 'Abrir ajustes' }));
  expect(ajustes).toHaveBeenCalled();
});

it('la X («Cerrar el escáner») y «Volver al formulario» vuelven sin cerrar el modal', async () => {
  const onCerrar = jest.fn();
  await montar({ onCerrar });
  // Spec 102: la X del modal ya no se llama igual que el enlace de abajo.
  for (const nombre of ['Cerrar el escáner', 'Volver al formulario']) {
    await abrirEscaner();
    expect(screen.getAllByRole('button', { name: 'Volver al formulario' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Cerrar el escáner' })).toHaveLength(1);
    await fireEvent.press(screen.getByRole('button', { name: nombre }));
    expect(screen.getByLabelText('Nombre del plato, obligatorio')).toBeTruthy();
  }
  expect(onCerrar).not.toHaveBeenCalled();
});

describe('Spec 102, CA-9: escáner en fila estrecha y en la web', () => {
  it('el campo se encoge y «Buscar» va en un contenedor que no se encoge', async () => {
    await montar();
    await abrirEscaner();
    const campo = StyleSheet.flatten(screen.getByLabelText('Código de barras').props.style);
    expect(campo).toMatchObject({ minWidth: 0, flexShrink: 1 });
    const contenedor = screen.getByRole('button', { name: 'Buscar el código' }).parent;
    let nodo = contenedor;
    let encontrado = null;
    while (nodo && !encontrado) {
      const estilo = StyleSheet.flatten(nodo.props?.style);
      if (estilo && estilo.flexShrink === 0) encontrado = estilo;
      nodo = nodo.parent;
    }
    expect(encontrado).toMatchObject({ flexShrink: 0 });
  });

  describe('en la web', () => {
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'web');
    });
    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('explica por qué no hay cámara y no monta CameraView', async () => {
      await montar();
      await abrirEscaner();
      expect(
        screen.getByText('En el navegador no se puede usar la cámara. Escribe los números que hay bajo las barras.')
      ).toBeTruthy();
      expect(screen.queryByTestId('camara')).toBeNull();
      expect(screen.getByLabelText('Código de barras')).toBeTruthy();
    });
  });

  it('fuera de la web vuelve a montar la cámara (Platform restaurado)', async () => {
    expect(Platform.OS).not.toBe('web');
    await montar();
    await abrirEscaner();
    expect(screen.getByTestId('camara')).toBeTruthy();
  });
});

it('tras calcular con IA, usar un producto quita la lista de ingredientes', async () => {
  jest.spyOn(gemini, 'analizarComidaPorTexto').mockResolvedValue({
    nombre: 'Pollo con arroz',
    calorias: 600,
    proteinas: 52,
    carbohidratos: 56,
    grasas: 16,
    ingredientes: sanearIngredientes([
      { nombre: 'Arroz', gramos: 200, calorias: 260, proteinas: 5.4, carbohidratos: 56, grasas: 0.6 },
    ]),
  });
  jest.spyOn(off, 'buscarProducto').mockResolvedValue(PRODUCTO);
  await montar({ conIA: true });
  await fireEvent.changeText(screen.getByLabelText('Qué comiste, para calcular con IA'), 'pollo con arroz');
  await fireEvent.press(screen.getByRole('button', { name: 'Calcular calorías y macros con IA' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Sumar 10 gramos de Arroz' })).toBeTruthy());
  await abrirEscaner();
  await buscarEscrito('3017624010701');
  await fireEvent.press(await screen.findByRole('button', { name: 'Usar estos datos' }));
  expect(screen.queryByRole('button', { name: 'Sumar 10 gramos de Arroz' })).toBeNull();
  expect(valor('Qué comiste, para calcular con IA')).toBe('');
});

it('al editar una comida no aparece el botón', async () => {
  await montar({ comidaInicial: { id: 'c1', nombre: 'Huevos', calorias: 200 } });
  expect(screen.queryByRole('button', { name: 'Escanear código de barras' })).toBeNull();
});
