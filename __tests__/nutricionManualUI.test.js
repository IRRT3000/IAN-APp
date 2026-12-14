/**
 * Nutrición sin IA en la vista (Spec 028, CA-1, CA-4 y CA-7).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import * as gemini from '../src/services/gemini';
import * as sonidos from '../src/services/sonidos';
import * as confirmacion from '../src/utils/confirmacionGuardado';
import NutricionView from '../src/components/NutricionView';
import { elegirEnHojaAnotar } from '../test-utils/anotarComida';
import ModalComidaManual from '../src/components/ModalComidaManual';
import {
  STORAGE_KEY_COMIDAS,
  STORAGE_KEY_META_NUTRICION,
  cargarComidas,
  obtenerFechaLocal,
} from '../src/services/storage';

const PERFIL = {
  sexo: 'Hombre',
  pesoKgActual: 80,
  alturaCm: 180,
  fechaNacimiento: '1996-01-01',
  objetivo: 'Mantenimiento',
  // Spec 093: la meta automática solo se muestra con el alta completa.
  onboardingCompletado: true,
};

let espiaGemini;
beforeEach(async () => {
  await AsyncStorage.clear();
  espiaGemini = jest.spyOn(gemini, 'analizarComidaConGemini');
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  await AsyncStorage.setItem(
    STORAGE_KEY_META_NUTRICION,
    JSON.stringify({ modo: 'manual', calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 })
  );
});
afterEach(() => {
  jest.restoreAllMocks();
});

const sembrarComidaDeHoy = () =>
  AsyncStorage.setItem(
    STORAGE_KEY_COMIDAS,
    JSON.stringify([
      {
        id: 'c1',
        fecha: obtenerFechaLocal(),
        tipo: 'Comida',
        nombre: 'Pollo',
        calorias: 500,
        proteinas: 40,
        carbohidratos: 30,
        grasas: 10,
        uriFoto: '',
      },
    ])
  );

describe('NutricionView sin IA', () => {
  test('registro manual sin foto ni API key (CA-1)', async () => {
    await render(<NutricionView perfilUsuario={PERFIL} />);
    // Spec 293 (CA-7): «Manual» vive en la hoja «Anotar comida».
    await elegirEnHojaAnotar('Manual: registrar comida a mano, sin foto');

    const guardar = await screen.findByRole('button', { name: 'Guardar en mi día' });
    expect(guardar).toBeDisabled();

    await fireEvent.changeText(screen.getByLabelText('Nombre del plato, obligatorio'), 'Avena');
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), '350');
    await fireEvent.changeText(screen.getByLabelText('Proteínas en gramos'), '12,5');
    const chipsSnack = screen.getAllByRole('radio', { name: 'Momento del día: Snack' });
    await fireEvent.press(chipsSnack[chipsSnack.length - 1]);
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar en mi día' }));

    await waitFor(async () => expect((await cargarComidas()).length).toBe(1));
    const [comida] = await cargarComidas();
    expect(comida).toMatchObject({ nombre: 'Avena', calorias: 350, proteinas: 12.5, tipo: 'Snack', uriFoto: '' });
    expect(await screen.findByText('Avena')).toBeTruthy();
    expect(espiaGemini).not.toHaveBeenCalled();
  });

  test('tocar una comida de hoy abre la edición prellenada y guarda sin Gemini (CA-4)', async () => {
    await sembrarComidaDeHoy();
    await render(<NutricionView perfilUsuario={PERFIL} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Editar Pollo' }));

    const nombre = await screen.findByLabelText('Nombre del plato, obligatorio');
    expect(nombre.props.value).toBe('Pollo');
    expect(screen.getByLabelText('Calorías en kilocalorías').props.value).toBe('500');
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), '620');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(async () => expect((await cargarComidas())[0].calorias).toBe(620));
    expect((await cargarComidas())[0].id).toBe('c1');
    expect(espiaGemini).not.toHaveBeenCalled();
  });

  test('el borrado no queda dentro del botón de edición', async () => {
    await sembrarComidaDeHoy();
    await render(<NutricionView perfilUsuario={PERFIL} />);
    const editar = await screen.findByRole('button', { name: 'Editar Pollo' });
    expect(() =>
      // within del botón de edición no debe encontrar el botón «Borrar» (Spec 094)
      require('@testing-library/react-native').within(editar).getByLabelText('Borrar Pollo')
    ).toThrow();
    expect(screen.getByLabelText('Borrar Pollo')).toBeTruthy();
  });

  test('barra de progreso y textos de meta (CA-7)', async () => {
    await sembrarComidaDeHoy();
    await render(<NutricionView perfilUsuario={PERFIL} />);
    const barra = await screen.findByRole('progressbar', {
      name: 'Calorías: 500 de 2000 kilocalorías',
    });
    expect(barra.props['aria-valuemax']).toBe(2000);
    expect(barra.props['aria-valuenow']).toBe(500);
    const heroe = await screen.findByRole('button', { name: /^Comiste 500 de 2000 kcal/ });
    expect(within(heroe).getByText('500')).toBeTruthy();
    expect(within(heroe).getByText('/ 2 000 kcal')).toBeTruthy();
    // Spec 302 (CA-6): las columnas se leen con la etiqueta del contenedor, así que su texto va oculto.
    expect(screen.getByText('40 / 150 g', { includeHiddenElements: true })).toBeTruthy();
  });

  test('pasarse de la meta muestra el exceso', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_META_NUTRICION,
      JSON.stringify({ modo: 'manual', calorias: 800, proteinas: 10, carbohidratos: 10, grasas: 10 })
    );
    await AsyncStorage.setItem(
      STORAGE_KEY_COMIDAS,
      JSON.stringify([{ id: 'c1', fecha: obtenerFechaLocal(), tipo: 'Cena', nombre: 'Pizza', calorias: 1000, uriFoto: '' }])
    );
    await render(<NutricionView perfilUsuario={PERFIL} />);
    expect(await screen.findByText('+200 kcal sobre la meta')).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Calorías: 1000 de 800 kilocalorías, +200 kcal sobre la meta' })).toBeTruthy();
    expect(screen.queryByText(/Meta cumplida/)).toBeNull();
  });

  test('Spec 111, CA-1: dentro del margen dice «En tu rango (+124 kcal)» y nunca «sobre la meta»', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_META_NUTRICION,
      JSON.stringify({ modo: 'manual', calorias: 2000, proteinas: 10, carbohidratos: 10, grasas: 10 })
    );
    await AsyncStorage.setItem(
      STORAGE_KEY_COMIDAS,
      JSON.stringify([{ id: 'c1', fecha: obtenerFechaLocal(), tipo: 'Cena', nombre: 'Pasta', calorias: 2124, uriFoto: '' }])
    );
    await render(<NutricionView perfilUsuario={PERFIL} />);
    expect(await screen.findByText('En tu rango (+124 kcal)')).toBeTruthy();
    expect(screen.queryByText(/sobre la meta/)).toBeNull();
    expect(
      screen.getByRole('progressbar', { name: 'Calorías: 2124 de 2000 kilocalorías, En tu rango (+124 kcal)' })
    ).toBeTruthy();
  });

  test('editar meta fuera de rango muestra error y no guarda', async () => {
    await render(<NutricionView perfilUsuario={PERFIL} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Editar meta diaria' }));
    await fireEvent.changeText(await screen.findByLabelText('Meta de calorías en kilocalorías'), '100');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar meta' }));
    expect(await screen.findByText('Las calorías deben estar entre 800 y 8000.')).toBeTruthy();
    expect(JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_META_NUTRICION)).calorias).toBe(2000);
  });

  test('volver a la meta automática', async () => {
    await render(<NutricionView perfilUsuario={PERFIL} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Editar meta diaria' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Usar meta automática' }));
    await waitFor(async () =>
      expect(JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_META_NUTRICION))).toEqual({ modo: 'auto' })
    );
    // Spec 152 (CA-4): la nota de la meta se lee en el ícono de información.
    await fireEvent.press(await screen.findByRole('button', { name: 'Más información sobre tu meta' }));
    expect(await screen.findByText(/Meta automática según tu perfil/)).toBeTruthy();
  });
});

/** Spec 102, CA-11 y CA-12: una comida sin calorías se puede guardar, pero se avisa y se marca. */
describe('Spec 102: comida sin calorías', () => {
  const AVISO = 'Sin calorías, esta comida no sumará a tu meta. Puedes añadirlas después tocando la comida.';
  const AVISO_IA =
    'Sin calorías, esta comida no sumará a tu meta. Puedes añadirlas después tocando la comida o usar «Calcular con IA».';

  test('CA-11: el formulario avisa con kcal vacías o en 0, no con 350, y guarda calorias 0', async () => {
    const onGuardar = jest.fn();
    await render(<ModalComidaManual visible tipoInicial="Comida" onCerrar={jest.fn()} onGuardar={onGuardar} />);
    // Sin nombre válido no hay aviso de calorías.
    expect(screen.queryByText(AVISO)).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Nombre del plato, obligatorio'), 'Arroz con pollo');
    expect(screen.getByText(AVISO)).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), '0');
    expect(screen.getByText(AVISO)).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), '350');
    expect(screen.queryByText(AVISO)).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), '');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar en mi día' }));
    await waitFor(() => expect(onGuardar).toHaveBeenCalled());
    expect(onGuardar.mock.calls[0][0]).toMatchObject({ nombre: 'Arroz con pollo', calorias: 0 });
  });

  test('CA-11: con IA, la frase ofrece «Calcular con IA»', async () => {
    await render(<ModalComidaManual visible conIA tipoInicial="Comida" onCerrar={jest.fn()} onGuardar={jest.fn()} />);
    await fireEvent.changeText(screen.getByLabelText('Nombre del plato, obligatorio'), 'Arroz con pollo');
    expect(screen.getByText(AVISO_IA)).toBeTruthy();
  });

  test('CA-11: guardar sin calorías confirma «Comida guardada, sin calorías»', async () => {
    const espia = jest.spyOn(confirmacion, 'mostrarConfirmacion');
    await render(<NutricionView perfilUsuario={PERFIL} />);
    // Spec 293 (CA-7): «Manual» vive en la hoja «Anotar comida».
    await elegirEnHojaAnotar('Manual: registrar comida a mano, sin foto');
    await fireEvent.changeText(await screen.findByLabelText('Nombre del plato, obligatorio'), 'Arroz con pollo');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar en mi día' }));
    await waitFor(async () => expect((await cargarComidas()).length).toBe(1));
    expect((await cargarComidas())[0].calorias).toBe(0);
    expect(espia).toHaveBeenCalledWith('Comida guardada, sin calorías');
  });

  test('Spec 171 (CA-4): sin kcal pero con proteína, guarda las kcal de los macros y lo avisa', async () => {
    const espia = jest.spyOn(confirmacion, 'mostrarConfirmacion');
    await render(<NutricionView perfilUsuario={PERFIL} />);
    // Spec 293 (CA-7): «Manual» vive en la hoja «Anotar comida».
    await elegirEnHojaAnotar('Manual: registrar comida a mano, sin foto');
    await fireEvent.changeText(await screen.findByLabelText('Nombre del plato, obligatorio'), 'Claras');
    await fireEvent.changeText(screen.getByLabelText('Proteínas en gramos'), '5');
    expect(screen.getByText('Se guardará con 20 kcal, calculadas con los macros.')).toBeTruthy();
    expect(screen.queryByText(AVISO)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar en mi día' }));
    await waitFor(async () => expect((await cargarComidas()).length).toBe(1));
    expect((await cargarComidas())[0].calorias).toBe(20);
    expect(espia).toHaveBeenCalledWith('Comida guardada');
    expect(await screen.findByRole('button', { name: 'Editar Claras' })).toBeTruthy();
  });

  test('CA-12: en la lista, 0 kcal sin macros dice «Sin calorías»; con proteína muestra macros', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_COMIDAS,
      JSON.stringify([
        {
          id: 'c1',
          fecha: obtenerFechaLocal(),
          tipo: 'Comida',
          nombre: 'Arroz con pollo',
          calorias: 0,
          proteinas: 0,
          carbohidratos: 0,
          grasas: 0,
          uriFoto: '',
        },
        {
          id: 'c2',
          fecha: obtenerFechaLocal(),
          tipo: 'Cena',
          nombre: 'Claras',
          calorias: 0,
          proteinas: 5,
          carbohidratos: 0,
          grasas: 0,
          uriFoto: '',
        },
      ])
    );
    await render(<NutricionView perfilUsuario={PERFIL} />);
    const editar = await screen.findByRole('button', { name: 'Editar Arroz con pollo, sin calorías' });
    expect(within(editar).getByText('Sin calorías')).toBeTruthy();
    expect(within(editar).queryByText(/P 0 g/)).toBeNull();
    expect(within(editar).queryByText('kcal')).toBeNull();
    const claras = screen.getByRole('button', { name: 'Editar Claras' });
    // Spec 293 (CA-6): macros de la fila sin «g».
    expect(within(claras).getByText('P 5 · C 0 · G 0')).toBeTruthy();
    expect(within(claras).getByText('kcal')).toBeTruthy();
  });
});
