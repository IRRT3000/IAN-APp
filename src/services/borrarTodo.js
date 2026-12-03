/**
 * «Borrar todos los datos» (Spec 103, RF-6). Deja la app como recién instalada en este teléfono o
 * navegador. No toca claves de otras librerías (p. ej. expo-notifications) ni de otras apps.
 * Lo que no se limpia: la caché del selector de imágenes (la gestiona el sistema) y las
 * notificaciones ya entregadas en la bandeja.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { confirmarPendiente } from '../utils/deshacer';
import { cancelarTodosLosRecordatorios } from './recordatorios';
import { cancelarAvisoDescanso } from './avisoDescanso';
import { eliminarApiKeyGemini } from './apiKeyStorage';
import { limpiarRespaldosTemporales } from './respaldo';
import { cargarPreferenciaSonidos } from './sonidos';
import { cargarHapticos } from './preferenciaHapticos';
import { recargarMetaCuenta, recargarMetaSemanal } from './preferenciaMetaSemanal';
import { recargarAreas } from './preferenciaAreas';
import { recargarPestanas } from './preferenciaPestanas';
import { cargarPreferenciasPantalla } from './preferenciasPantalla';
import { olvidarConsejoEnCurso } from './consejoDiario';
import { olvidarAnalisisEstudioEnCurso } from '../utils/useEstudio';
import { avanzarGeneracionDatos } from '../utils/generacionDatos';
import { olvidarAvisosPrivacidadIA } from './avisoPrivacidadIA';
import { olvidarAnalisisSesionEnCurso } from './analisisSesion';
import { olvidarExplicacionProgresoEnCurso } from './explicacionProgreso';
import { olvidarProgresionIAEnCurso } from './progresionIA';
import { olvidarExplicacionSemanaEnCurso } from './constancia';
import { olvidarResumenDiaEnCurso } from './resumenDia';
import { olvidarPlanRepasoEnCurso } from './planRepaso';

export const PREFIJO_CLAVES_APP = '@fitness_tracker_';

const cargarFileSystem = () => require('expo-file-system');

/** Borra `Paths.document/fotos/` (solo nativo). Devuelve si quedó sin fotos. Nunca lanza. */
const borrarCarpetaFotos = () => {
  if (Platform.OS === 'web') return true; // en la web las fotos son claves con el prefijo
  try {
    const { Directory, Paths } = cargarFileSystem();
    const carpeta = new Directory(Paths.document, 'fotos');
    if (carpeta.exists) carpeta.delete();
    return true;
  } catch {
    return false;
  }
};

const recargarPreferenciasEnMemoria = async () => {
  await Promise.all([
    cargarPreferenciaSonidos().catch(() => {}),
    cargarHapticos().catch(() => {}),
    recargarMetaSemanal().catch(() => {}),
    // Spec 123: sin preferencias vuelven las seis áreas y la meta cuenta entrenos.
    recargarAreas().catch(() => {}),
    recargarMetaCuenta().catch(() => {}),
    // Spec 145: sin preferencias vuelven a verse las 5 pestañas.
    recargarPestanas().catch(() => {}),
    cargarPreferenciasPantalla().catch(() => {}),
  ]);
  // Spec 115 (RF-5): sin preferencias, la nota de privacidad de la IA vuelve a poder salir.
  olvidarAvisosPrivacidadIA();
};

/**
 * @returns {Promise<{ fotosBorradas: boolean, claveBorrada: boolean }>}
 * Lanza si no se pudieron borrar los datos guardados (y entonces no toca las fotos).
 */
export const borrarTodosLosDatos = async () => {
  // 0. Las tareas largas en curso (consejo del día, análisis de Estudio) ya no escribirán nada.
  avanzarGeneracionDatos();
  olvidarConsejoEnCurso();
  olvidarAnalisisEstudioEnCurso();
  olvidarAnalisisSesionEnCurso();
  olvidarExplicacionProgresoEnCurso();
  olvidarProgresionIAEnCurso();
  olvidarExplicacionSemanaEnCurso();
  olvidarResumenDiaEnCurso();
  olvidarPlanRepasoEnCurso();

  // 1. Un borrado con «Deshacer» abierto queda definitivo (su onConfirmar borra sus fotos).
  await confirmarPendiente();

  // 2. Recordatorios de IXN (general y hábitos, Spec 118) apagados y cancelados (nunca lanza).
  await cancelarTodosLosRecordatorios();
  // Spec 120 (M6): y el aviso de fin de descanso, si hubiera uno vivo (nunca rompe el borrado).
  await cancelarAvisoDescanso().catch(() => {});

  // 3. Todas las claves de la app, y solo esas.
  const claves = (await AsyncStorage.getAllKeys()).filter(
    (k) => typeof k === 'string' && k.startsWith(PREFIJO_CLAVES_APP)
  );
  if (claves.length) await AsyncStorage.multiRemove(claves);

  // 4. La clave de Gemini (SecureStore y copia antigua; en la web ya cayó en el paso 3).
  let claveBorrada = false;
  try {
    claveBorrada = (await eliminarApiKeyGemini()) === true;
  } catch {
    claveBorrada = false;
  }

  // 5. Fotos y respaldos temporales de la caché.
  const fotosBorradas = borrarCarpetaFotos();
  limpiarRespaldosTemporales();

  // 6. Preferencias en memoria a sus valores por defecto.
  await recargarPreferenciasEnMemoria();

  return { fotosBorradas, claveBorrada };
};
