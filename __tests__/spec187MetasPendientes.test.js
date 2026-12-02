/**
 * Spec 187: un alta cerrada tras el paso 6 deja la marca `metasPendientes` e Inicio invita a terminar las metas.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import MenuBienvenida from '../src/components/MenuBienvenida';
import { siguienteAccion } from '../src/utils/siguienteAccion';
import { STORAGE_KEY_PERFIL, cargarPerfilUsuario, guardarPerfilCompletoUsuario, obtenerFechaLocal } from '../src/services/storage';
import { recargarAreas } from '../src/services/preferenciaAreas';

const BASE = { nombre: 'Cami', sexo: 'Mujer', fechaNacimiento: '2009-05-01', alturaCm: 158, pesoKgBase: 50, objetivo: 'Volumen' };

beforeEach(async () => {
  await AsyncStorage.clear();
  await recargarAreas();
});

describe('CA-1 y CA-2: la marca en el perfil', () => {
  test('perfil antiguo sin marca → false; true y false se guardan; sin dato se conserva', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify({ ...BASE, onboardingCompletado: true }));
    expect((await cargarPerfilUsuario()).metasPendientes).toBe(false);
    await guardarPerfilCompletoUsuario({ ...BASE, metasPendientes: true });
    expect((await cargarPerfilUsuario()).metasPendientes).toBe(true);
    // Editar el perfil (sin la marca) la conserva.
    await guardarPerfilCompletoUsuario({ ...BASE, nombre: 'Camila' });
    expect((await cargarPerfilUsuario()).metasPendientes).toBe(true);
    await guardarPerfilCompletoUsuario({ metasPendientes: false, actualizarPesoActual: false });
    expect((await cargarPerfilUsuario()).metasPendientes).toBe(false);
  });
});

describe('CA-3 y CA-4: Siguiente acción', () => {
  const datos = { perfilCompleto: true, hayMeta: true, comidasHoy: 0, totalEntrenos: 0 };
  test('con la marca, «Terminar mis metas» va antes que lo demás', () => {
    const s = siguienteAccion({ ...datos, metasPendientes: true, diasSinActividad: 5 }, 10);
    expect(s).toEqual({
      id: 'metas',
      texto: 'Te faltan unas preguntas para afinar tu meta.',
      accion: { id: 'metas', texto: 'Terminar mis metas', icono: 'sliders' },
    });
  });
  test('sin la marca o sin perfil completo, no sale', () => {
    expect(siguienteAccion({ ...datos }, 10).id).toBe(siguienteAccion({ ...datos, metasPendientes: false }, 10).id);
    expect(siguienteAccion({ ...datos }, 10).id).not.toBe('metas');
    expect(siguienteAccion({ ...datos, perfilCompleto: false, hayMeta: false, metasPendientes: true }, 10).id).toBe('perfil');
  });
  test('en Inicio, el botón abre «Recalcular mis metas»', async () => {
    const onRecalcularMetas = jest.fn();
    await render(
      <MenuBienvenida
        fechaHoy={obtenerFechaLocal()}
        entrenamientos={[]}
        resumenAnual={{}}
        perfilUsuario={{ ...BASE, pesoKgActual: 50, diasEntrenoSemana: 3, nivelActividad: 'ligera', onboardingCompletado: true, metasPendientes: true }}
        datosCargados
        onRecalcularMetas={onRecalcularMetas}
        onIrAFitnessTracker={jest.fn()}
        onIrANutricion={jest.fn()}
        onIrAEstudio={jest.fn()}
        onIrAHeatmap={jest.fn()}
      />
    );
    await act(async () => {});
    expect(screen.getByText('Te faltan unas preguntas para afinar tu meta.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Terminar mis metas' }));
    expect(onRecalcularMetas).toHaveBeenCalledTimes(1);
  });
});
