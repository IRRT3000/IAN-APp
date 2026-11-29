/**
 * Spec 119: informe mensual en PDF (una página) y hoja de cálculo CSV. Todo se arma en el teléfono, sin red.
 * Teléfono: `expo-print` + `expo-sharing` (como el respaldo). Web: diálogo de impresión sobre un iframe
 * oculto y descarga del CSV con un enlace.
 */
import { Platform } from 'react-native';
import {
  cargarCambiosFisicos,
  cargarComidas,
  cargarEntrenamientos,
  cargarAgua,
  cargarMetaNutricion,
  cargarPerfilUsuario,
} from './storage';
import { cargarCheckins } from './checkin';
import { cargarMaterias, cargarSesionesEstudio } from './estudioStorage';
import { cargarMetasMapaCalor } from './metasMapaCalor';
import { descargarEnWeb } from './respaldo';
import { resolverMetaParaMostrar } from '../utils/useMetaNutricionActiva';
import { datosInformeMes, etiquetaMes } from '../utils/informeMes';
import { htmlInforme } from '../utils/htmlInforme';
import { csvMes } from '../utils/csvMes';
import { obtenerFechaLocal } from '../utils/dateUtilsLocal';

export const PREFIJO_PDF = 'informe-ixn-';
export const PREFIJO_CSV = 'ixn-mes-';
export const ESPERA_QUITAR_IFRAME_MS = 60000;

export const nombrePdf = (mes) => `${PREFIJO_PDF}${mes}.pdf`;
export const nombreCsv = (mes) => `${PREFIJO_CSV}${mes}.csv`;

/** El mes elegido no tiene ningún registro (RF-5). */
export class ErrorMesVacio extends Error {
  constructor() {
    super('Este mes no tiene registros');
    this.name = 'ErrorMesVacio';
  }
}
export const esErrorMesVacio = (error) => error instanceof ErrorMesVacio || error?.name === 'ErrorMesVacio';

const esWeb = () => Platform.OS === 'web';
const cargarFileSystem = () => require('expo-file-system');

let exportacionesEnCurso = 0;
// PDF de `expo-print` que no se pudo renombrar: se comparte con su nombre y se borra al empezar la
// siguiente exportación (INC-020: Android lo lee después de que `shareAsync` resuelva).
let pdfsSinRenombrar = [];

const borrarSiExiste = (archivo) => {
  try {
    if (archivo.exists) archivo.delete();
  } catch {
    // la caché la limpia el sistema
  }
};

/**
 * Borra de la caché los informes y CSV de exportaciones anteriores (INC-020: nunca el recién compartido).
 * No hace nada en la web ni con una exportación en curso, y nunca lanza.
 */
export const limpiarInformesTemporales = () => {
  if (esWeb() || exportacionesEnCurso > 0) return;
  try {
    const { Directory, File, Paths } = cargarFileSystem();
    new Directory(Paths.cache)
      .list()
      .filter(
        (h) =>
          h instanceof File &&
          ((h.name.startsWith(PREFIJO_PDF) && h.name.endsWith('.pdf')) ||
            (h.name.startsWith(PREFIJO_CSV) && h.name.endsWith('.csv')))
      )
      .forEach(borrarSiExiste);
  } catch {
    // sin caché que listar: nada que limpiar
  }
  const pendientes = pdfsSinRenombrar;
  pdfsSinRenombrar = [];
  pendientes.forEach((uri) => {
    try {
      const { File } = cargarFileSystem();
      borrarSiExiste(new File(uri));
    } catch {
      // la caché la limpia el sistema
    }
  });
};

/** Lee todo lo que necesita el mes, en paralelo. */
export async function cargarDatosMes(mes) {
  const [entrenamientos, comidas, agua, metaNutricion, perfil, metas, cambiosFisicos, checkins, sesionesEstudio, materias] =
    await Promise.all([
      cargarEntrenamientos(),
      cargarComidas(),
      cargarAgua(),
      cargarMetaNutricion(),
      cargarPerfilUsuario(),
      cargarMetasMapaCalor(),
      cargarCambiosFisicos(),
      cargarCheckins(),
      cargarSesionesEstudio(),
      cargarMaterias(),
    ]);
  const proteinas = Number(resolverMetaParaMostrar(perfil, metaNutricion)?.proteinas);
  const crudos = { mes, entrenamientos, comidas, agua, cambiosFisicos, checkins, sesionesEstudio, materias };
  const datos = datosInformeMes({
    ...crudos,
    metaKcal: metas?.metaKcal ?? null,
    metaAgua: metas?.metaAgua ?? null,
    metaProt: Number.isFinite(proteinas) && proteinas > 0 ? proteinas : null,
  });
  return { crudos, datos };
}

/**
 * Web: escribe el HTML en un iframe oculto y abre el diálogo de impresión cuando carga.
 * El iframe se quita con `afterprint` o, si no llega, a los 60 s. Si a los 60 s no cargó nunca, la promesa
 * se rechaza (los botones no se quedan ocupados).
 */
export function imprimirEnWeb(html) {
  return new Promise((resolve, reject) => {
    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.setAttribute('tabindex', '-1');
    iframe.setAttribute('title', 'Informe para imprimir');
    Object.assign(iframe.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
    let quitado = false;
    let cargado = false;
    let temporizador = null;
    const quitar = () => {
      if (quitado) return;
      quitado = true;
      clearTimeout(temporizador);
      iframe.remove();
    };
    iframe.onload = () => {
      // Solo la primera carga del informe: ni un segundo `load` ni el `about:blank` inicial.
      if (cargado || quitado) return;
      const href = iframe.contentWindow?.location?.href;
      if (href && href !== 'about:srcdoc') return;
      cargado = true;
      try {
        const ventana = iframe.contentWindow;
        if (!ventana || typeof ventana.print !== 'function') throw new Error('Este navegador no puede imprimir');
        ventana.addEventListener?.('afterprint', quitar);
        ventana.focus?.();
        ventana.print();
        resolve();
      } catch (error) {
        quitar();
        reject(error);
      }
    };
    temporizador = setTimeout(() => {
      if (!cargado) reject(new Error('El informe no llegó a cargarse'));
      quitar();
    }, ESPERA_QUITAR_IFRAME_MS);
    iframe.srcdoc = html;
    document.body.appendChild(iframe);
  });
}

/** Mueve el PDF de `expo-print` a `informe-ixn-AAAA-MM.pdf` en la caché; si falla, deja el uri original. */
async function renombrarEnCache(uri, nombre) {
  try {
    const { File, Paths } = cargarFileSystem();
    const destino = new File(Paths.cache, nombre);
    borrarSiExiste(destino);
    await new File(uri).move(destino);
    return destino.uri;
  } catch {
    return uri;
  }
}

/** RF-2/RF-3: crea el informe del mes y lo comparte (teléfono) o lo imprime (web). */
export async function compartirInforme(mes) {
  const { datos } = await cargarDatosMes(mes);
  if (datos.vacio) throw new ErrorMesVacio();
  const html = htmlInforme(datos, { etiquetaMes: etiquetaMes(mes), generadoEl: obtenerFechaLocal() });
  if (esWeb()) {
    await imprimirEnWeb(html);
    return;
  }
  limpiarInformesTemporales();
  exportacionesEnCurso += 1;
  try {
    const Print = require('expo-print');
    const { uri } = await Print.printToFileAsync({ html });
    const uriFinal = await renombrarEnCache(uri, nombrePdf(mes));
    if (uriFinal === uri) pdfsSinRenombrar = [...pdfsSinRenombrar, uri];
    const Sharing = require('expo-sharing');
    await Sharing.shareAsync(uriFinal, {
      mimeType: 'application/pdf',
      dialogTitle: 'Compartir informe',
      UTI: 'com.adobe.pdf',
    });
  } finally {
    exportacionesEnCurso -= 1;
  }
}

/** RF-4: crea `ixn-mes-AAAA-MM.csv` y lo comparte (teléfono) o lo descarga (web). */
export async function compartirCsv(mes) {
  const { crudos, datos } = await cargarDatosMes(mes);
  if (datos.vacio) throw new ErrorMesVacio();
  const texto = csvMes(crudos);
  const nombre = nombreCsv(mes);
  if (esWeb()) {
    descargarEnWeb(texto, nombre, 'text/csv;charset=utf-8');
    return;
  }
  limpiarInformesTemporales();
  const { File, Paths } = cargarFileSystem();
  const archivo = new File(Paths.cache, nombre);
  exportacionesEnCurso += 1;
  try {
    await archivo.write(texto);
    const Sharing = require('expo-sharing');
    await Sharing.shareAsync(archivo.uri, {
      mimeType: 'text/csv',
      dialogTitle: 'Compartir hoja de cálculo',
      UTI: 'public.comma-separated-values-text',
    });
  } catch (error) {
    borrarSiExiste(archivo);
    throw error;
  } finally {
    exportacionesEnCurso -= 1;
  }
}
