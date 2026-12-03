/**
 * Anotar el peso sin fotos ni IA (Spec 047, CA-1 a CA-3).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import CambioFisicoView from '../src/components/CambioFisicoView';
import { parsearPeso, pesoValido } from '../src/components/cambioFisico/ModalAnotarPeso';
import {
  STORAGE_KEY_CAMBIOS_FISICOS,
  cargarCambiosFisicos,
  cargarPerfilUsuario,
  guardarCambioFisico,
  guardarPerfilCompletoUsuario,
  obtenerFechaLocal,
} from '../src/services/storage';

const PERFIL = {
  nombre: 'Prueba',
  sexo: 'Hombre',
  fechaNacimiento: '1996-05-10',
  alturaCm: 178,
  pesoKgBase: 80,
  fechaInicioEntreno: '2024-02-01',
  objetivo: 'Recomposición',
  onboardingCompletado: true,
};
const HOY = obtenerFechaLocal();

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('CA-1: almacenamiento', () => {
  it('guarda soloPeso, sin fotos, y actualiza el peso del perfil', async () => {
    await guardarPerfilCompletoUsuario(PERFIL);
    const lista = await guardarCambioFisico({ soloPeso: true, pesoKg: 74.5, urisFotos: [], cantidadFotos: 0 });
    expect(lista[0]).toMatchObject({ soloPeso: true, pesoKg: 74.5, cantidadFotos: 0, urisFotos: [] });
    expect((await cargarPerfilUsuario()).pesoKgActual).toBe(74.5);
    const normal = await guardarCambioFisico({ pesoKg: 75, urisFotos: ['file:///a.jpg'], cantidadFotos: 1 });
    expect(normal[0].soloPeso).toBe(false);
  });

  it('parsearPeso y pesoValido', () => {
    expect(parsearPeso('74,5')).toBe(74.5);
    expect(parsearPeso(' 80.25 ')).toBe(80.3);
    expect(parsearPeso('abc')).toBeNull();
    expect(parsearPeso('')).toBeNull();
    expect(pesoValido(parsearPeso('400'))).toBe(false);
    expect(pesoValido(parsearPeso('19,9'))).toBe(false);
    expect(pesoValido(parsearPeso('20'))).toBe(true);
  });
});

const montar = async (cambios = []) => {
  await render(
    <CambioFisicoView
      cambiosExternos={cambios}
      entrenamientosHoy={[]}
      comidasHoy={[]}
      perfilExterno={PERFIL}
      perfilUsuario={PERFIL}
      onCambioFisicoActualizado={jest.fn()}
      onPerfilActualizado={jest.fn()}
    />
  );
  await act(async () => {});
};

describe('CA-2: modal', () => {
  it('abre con el último peso, guarda 74,5 con el momento elegido', async () => {
    await montar();
    await fireEvent.press(screen.getByRole('button', { name: 'Anotar peso sin fotos' }));
    const campo = screen.getByLabelText('Peso en kilogramos');
    expect(campo.props.value).toBe('80');
    await fireEvent.changeText(campo, '74,5');
    await fireEvent.press(screen.getByRole('radio', { name: 'Noche' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar peso' }));
    await act(async () => {});
    const guardados = await cargarCambiosFisicos();
    expect(guardados[0]).toMatchObject({ soloPeso: true, pesoKg: 74.5, momentoDia: 'Noche', fecha: HOY });
    expect(screen.queryByLabelText('Peso en kilogramos')).toBeNull();
  });

  it('fuera de rango muestra el error y no guarda; cancelar no guarda', async () => {
    await montar();
    await fireEvent.press(screen.getByRole('button', { name: 'Anotar peso sin fotos' }));
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos'), '400');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar peso' }));
    expect(screen.getByText('El peso debe estar entre 20 y 300 kg.')).toBeTruthy();
    // Spec 096: con el peso cambiado, «Cancelar» pregunta; «Descartar» cierra sin guardar.
    const alerta = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(alerta).toHaveBeenCalledWith('Descartar cambios', '¿Descartar los cambios?', expect.any(Array));
    await act(async () => {
      alerta.mock.calls[0][2].find((b) => b.text === 'Descartar').onPress();
    });
    alerta.mockRestore();
    expect(screen.queryByLabelText('Peso en kilogramos')).toBeNull();
    expect(await cargarCambiosFisicos()).toHaveLength(0);
  });
});

describe('CA-3: lista y comparación', () => {
  const base = { fecha: HOY, alturaCm: 178, momentoDia: 'En ayunas', objetivo: 'Recomposición' };
  it('pinta el peso suelto sin «Comparar» y compara contra el anterior con fotos', async () => {
    const lista = [
      { ...base, id: 'f2', hora12h: '09:00 PM', pesoKg: 79.2, urisFotos: [], cantidadFotos: 1, resumenSimple: 'Nuevo.', veredicto: 8 },
      { ...base, id: 'p1', hora12h: '08:00 AM', pesoKg: 79.6, soloPeso: true, urisFotos: [], cantidadFotos: 0 },
      { ...base, id: 'f1', hora12h: '07:00 AM', pesoKg: 80.1, urisFotos: [], cantidadFotos: 1, resumenSimple: 'Base.', veredicto: 7 },
    ];
    await AsyncStorage.setItem(STORAGE_KEY_CAMBIOS_FISICOS, JSON.stringify(lista));
    await montar(lista);
    // Spec 290 (CA-7): la fila del peso dice «Peso · hora · momento»; el detalle de cada chequeo se abre al tocarlo.
    expect(screen.getByText('Peso · 08:00 · En ayunas')).toBeTruthy();
    expect(screen.getByLabelText('Peso: 79,6 kilogramos')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /, 79,2 kg, / }));
    await fireEvent.press(screen.getByRole('button', { name: /, 80,1 kg, / }));
    // Solo el chequeo con fotos más reciente tiene anterior con fotos; el peso suelto no ofrece comparar.
    expect(screen.getAllByText('Comparar con registro anterior')).toHaveLength(1);
    expect(screen.getAllByText('Primer registro base')).toHaveLength(1);
  });

  it('un toque en «Borrar» del peso suelto lo borra sin alerta (Spec 094)', async () => {
    const lista = [{ ...base, id: 'p1', hora12h: '08:00 AM', pesoKg: 79.6, soloPeso: true, urisFotos: [], cantidadFotos: 0 }];
    await AsyncStorage.setItem(STORAGE_KEY_CAMBIOS_FISICOS, JSON.stringify(lista));
    await montar(lista);
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar peso de 79,6 kg' }));
    await waitFor(async () =>
      expect(JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_CAMBIOS_FISICOS))).toEqual([])
    );
    expect(screen.queryByText('Mantén presionado 1 segundo para eliminar este peso')).toBeNull();
  });
});
