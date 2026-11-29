/**
 * Ayudantes para recorrer el alta en tests (Spec 095): los datos ya no vienen elegidos, así que
 * cada paso del perfil se rellena antes de pulsar «Continuar».
 * Requiere temporizadores falsos (jest.useFakeTimers) y un render ya montado.
 */
import { act, fireEvent, screen } from '@testing-library/react-native';
import { etiquetaObjetivo } from '../src/utils/textosObjetivo';

export const avanzarTiempo = async () => {
  await act(async () => {
    await jest.runOnlyPendingTimersAsync();
  });
};

export const escribir = async (etiqueta, texto) => {
  await fireEvent.changeText(screen.getByLabelText(etiqueta), texto);
  await avanzarTiempo();
};

export const pulsarEtiqueta = async (etiqueta) => {
  await fireEvent.press(screen.getByLabelText(etiqueta));
  await avanzarTiempo();
};

export const pulsarTexto = async (texto) => {
  await fireEvent.press(screen.getByText(texto));
  await avanzarTiempo();
};

/** Los mismos datos que el antiguo perfil por defecto, para que lo guardado no cambie. */
export const DATOS_ALTA = {
  sexo: 'Hombre',
  nacimiento: { dia: '26', mes: '11', anio: '2010' },
  estatura: '182',
  peso: '74',
  inicio: { dia: '1', mes: '11', anio: '2025' },
  objetivo: 'Mantenimiento',
  // Spec 105 (RF-e2): actividad y días tampoco vienen elegidos en el primer alta.
  actividad: 'Ligera',
  dias: '3 días',
};

/** Rellena el paso del perfil que esté en pantalla (el nombre es opcional y se deja vacío). */
export async function rellenarPasoActual(datos = DATOS_ALTA) {
  if (screen.queryByText('¿Cuál es tu sexo?')) {
    await pulsarEtiqueta(`Seleccionar ${datos.sexo}`);
  } else if (screen.queryByText('¿Cuándo naciste?')) {
    await escribir('Día de nacimiento', datos.nacimiento.dia);
    await escribir('Mes de nacimiento', datos.nacimiento.mes);
    await escribir('Año de nacimiento', datos.nacimiento.anio);
  } else if (screen.queryByText('Tu estatura y peso')) {
    await escribir('Estatura en centímetros', datos.estatura);
    await escribir('Peso en kilos', datos.peso);
    if (datos.pesoObjetivo !== undefined) await escribir('Peso objetivo en kilos, opcional', datos.pesoObjetivo);
  } else if (screen.queryByText('¿Desde cuándo entrenas?')) {
    await escribir('Día de inicio', datos.inicio.dia);
    await escribir('Mes de inicio', datos.inicio.mes);
    await escribir('Año de inicio', datos.inicio.anio);
  } else if (screen.queryByText('¿Cuál es tu objetivo?')) {
    await pulsarEtiqueta(`Objetivo ${etiquetaObjetivo(datos.objetivo)}`);
  } else if (screen.queryByText('¿Cuánto te mueves fuera del gimnasio?')) {
    await pulsarEtiqueta(`Actividad ${datos.actividad ?? DATOS_ALTA.actividad}`);
  } else if (screen.queryByText('¿Cuántos días entrenas a la semana?')) {
    await pulsarEtiqueta(datos.dias ?? DATOS_ALTA.dias);
  }
}

/** Rellena y pasa `pasos` pantallas seguidas con «Continuar». */
export async function rellenarYContinuar(pasos, datos = DATOS_ALTA) {
  for (let i = 0; i < pasos; i += 1) {
    await rellenarPasoActual(datos);
    await pulsarTexto('Continuar');
  }
}
