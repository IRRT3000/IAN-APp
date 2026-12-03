/**
 * Spec 070: la foto y la descripción van juntas a Gemini (CA-2), «Cambiar foto» conserva lo escrito (CA-3),
 * textos sin jerga y foto sin comida (CA-4).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import * as gemini from '../src/services/gemini';
import NutricionView from '../src/components/NutricionView';
import ModalAnalisisComida from '../src/components/ModalAnalisisComida';
import { abrirHojaAnotar, esperarTrasHoja } from '../test-utils/anotarComida';

jest.mock('../src/services/apiKeyStorage', () => ({
  ...jest.requireActual('../src/services/apiKeyStorage'),
  cargarApiKeyGemini: async () => 'CLAVE_DE_PRUEBA_1234567890abcdef',
}));

const PERFIL = {
  nombre: 'Prueba',
  sexo: 'Hombre',
  fechaNacimiento: '1996-05-10',
  alturaCm: 178,
  pesoKgBase: 80,
  objetivo: 'Mantenimiento',
  onboardingCompletado: true,
};

afterEach(() => {
  jest.restoreAllMocks();
  delete global.fetch;
});

describe('CA-2: la petición lleva la foto primero y la descripción en el texto', () => {
  test('parts[0] es la imagen y parts[1] el texto con los detalles', async () => {
    gemini.__reiniciarEstadoGeminiParaTests();
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [
          { content: { parts: [{ text: JSON.stringify({ nombre: 'Pollo con arroz', calorias: 600, proteinas: 50, carbohidratos: 60, grasas: 15 }) }] } },
        ],
      }),
    }));
    await gemini.analizarComidaConGemini('QUJD', 'Comida', {
      descripcionUsuario: '200 g de pollo y 1 cucharada de aceite',
      perfilUsuario: PERFIL,
      entorno: { ahora: () => 0, esperar: async () => {}, aleatorio: () => 0.5 },
    });
    const cuerpo = JSON.parse(global.fetch.mock.calls[0][1].body);
    const partes = cuerpo.contents[0].parts;
    expect(partes[0].inline_data).toEqual({ mime_type: 'image/jpeg', data: 'QUJD' });
    expect(partes[1].text).toContain('"200 g de pollo y 1 cucharada de aceite"');
    expect(partes[1].text).toContain('CÓMO COMBINAR LA FOTO Y LOS DETALLES:');
  });
});

describe('CA-3: «Cambiar foto» conserva lo escrito y analiza la foto nueva', () => {
  test('foto de la galería → «Cambiar foto» abre la galería, la vista previa y el análisis usan la nueva', async () => {
    ImagePicker.launchImageLibraryAsync
      .mockResolvedValueOnce({ canceled: false, assets: [{ uri: 'file:///cache/a.jpg', base64: 'AAAA' }] })
      .mockResolvedValueOnce({ canceled: false, assets: [{ uri: 'file:///cache/b.jpg', base64: 'BBBB' }] });
    const analizar = jest
      .spyOn(gemini, 'analizarComidaConGemini')
      .mockResolvedValue({ nombre: 'Pollo', calorias: 500, proteinas: 40, carbohidratos: 50, grasas: 10, detalles: '' });

    const { unmount } = await render(<NutricionView comidasExternas={[]} perfilUsuario={PERFIL} />);
    // Spec 293 (CA-7): Galería vive en la hoja «Anotar comida».
    await abrirHojaAnotar();
    await waitFor(() => expect(screen.getByLabelText('Galería: elegir foto de comida')).toBeTruthy());
    await fireEvent.press(screen.getByLabelText('Galería: elegir foto de comida'));
    await esperarTrasHoja();
    await act(async () => {});

    await fireEvent.changeText(screen.getByLabelText('Detalles de la comida, opcional'), 'frito con aceite');
    const camara = ImagePicker.launchCameraAsync;
    const llamadasCamara = camara.mock?.calls?.length ?? 0;
    await fireEvent.press(screen.getByLabelText('Cambiar foto'));
    await act(async () => {});

    expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledTimes(2);
    expect(camara.mock?.calls?.length ?? 0).toBe(llamadasCamara);
    expect(screen.getByLabelText('Detalles de la comida, opcional').props.value).toBe('frito con aceite');
    const arbol = JSON.stringify(screen.toJSON(), (clave, valor) => (clave.startsWith('_') ? undefined : valor));
    expect(arbol).toContain('file:///cache/b.jpg');
    expect(arbol).not.toContain('file:///cache/a.jpg');

    await fireEvent.press(screen.getByLabelText('Analizar con IA'));
    await act(async () => {});
    expect(analizar).toHaveBeenCalledWith('BBBB', expect.any(String), expect.objectContaining({ descripcionUsuario: 'frito con aceite' }));
    await unmount();
  });
});

describe('CA-3: más casos de «Cambiar foto»', () => {
  test('si se cancela, queda la foto anterior; con cámara, vuelve a abrir la cámara', async () => {
    jest.spyOn(ImagePicker, 'requestCameraPermissionsAsync').mockResolvedValue({ status: 'granted' });
    ImagePicker.launchCameraAsync
      .mockResolvedValueOnce({ canceled: false, assets: [{ uri: 'file:///cache/c.jpg', base64: 'CCCC' }] })
      .mockResolvedValueOnce({ canceled: true, assets: null });
    const galeriaAntes = ImagePicker.launchImageLibraryAsync.mock.calls.length;
    const { unmount } = await render(<NutricionView comidasExternas={[]} perfilUsuario={PERFIL} />);
    await abrirHojaAnotar();
    await waitFor(() => expect(screen.getByLabelText('Foto de la comida: escanear con la cámara')).toBeTruthy());
    await fireEvent.press(screen.getByLabelText('Foto de la comida: escanear con la cámara'));
    await esperarTrasHoja();
    await act(async () => {});
    await fireEvent.press(screen.getByLabelText('Cambiar foto'));
    await act(async () => {});
    expect(ImagePicker.launchCameraAsync).toHaveBeenCalledTimes(2);
    expect(ImagePicker.launchImageLibraryAsync.mock.calls.length).toBe(galeriaAntes);
    expect(JSON.stringify(screen.toJSON(), (k, v) => (k.startsWith('_') ? undefined : v))).toContain('file:///cache/c.jpg');
    await unmount();
  });
});

describe('CA-4: textos y foto sin comida', () => {
  const renderModal = () =>
    render(
      <ModalAnalisisComida
        visible
        fotoUri="file:///cache/a.jpg"
        fotoBase64="QUJD"
        tipoComida="Comida"
        perfilUsuario={{}}
        onCerrar={jest.fn()}
        onGuardar={jest.fn()}
        onCambiarFoto={jest.fn()}
      />
    );

  test('títulos sin jerga', async () => {
    jest.spyOn(gemini, 'analizarComidaConGemini').mockResolvedValue({ nombre: 'Manzana', calorias: 95, proteinas: 0.5, carbohidratos: 25, grasas: 0.3, detalles: '' });
    const { unmount } = await renderModal();
    expect(screen.getByText('Analizar comida')).toBeTruthy();
    expect(screen.getByText('Detalles (opcional)')).toBeTruthy();
    expect(screen.queryByText('Análisis Contextual')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Analizar con IA'));
    await act(async () => {});
    expect(screen.getByText('Revisa y guarda')).toBeTruthy();
    expect(screen.queryByText('Revisión Nutricional')).toBeNull();
    await unmount();
  });

  test('si Gemini no ve comida, no se pasa a la revisión', async () => {
    // Spec 266: la regla vive en interpretarComida, que rechaza con FOTO_NO_VALIDA.
    jest.spyOn(gemini, 'analizarComidaConGemini').mockRejectedValue(
      new gemini.GeminiError('No vemos comida en esta foto. Cambia la foto o anótala a mano.', { status: 'FOTO_NO_VALIDA' })
    );
    const { unmount } = await renderModal();
    await fireEvent.press(screen.getByLabelText('Analizar con IA'));
    await act(async () => {});
    expect(screen.getByText('No vemos comida en esta foto. Cambia la foto o anótala a mano.')).toBeTruthy();
    expect(screen.queryByText('Revisa y guarda')).toBeNull();
    expect(screen.getByText('Analizar comida')).toBeTruthy();
    await unmount();
  });
});
