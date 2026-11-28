/**
 * Metas con las que se mide cada día del mapa de calor (Spec 077).
 * Vive fuera de `storage.js` para no crear un ciclo con `utils/metaNutricional.js`, que importa `storage`.
 */
import { cargarMetaNutricion, cargarPerfilUsuario } from './storage';
import { cargarMetaAgua } from './preferenciaMetaAgua';
import { resolverMetaAgua } from '../utils/metaNutricional';
import { perfilCompleto, resolverMetaParaMostrar } from '../utils/useMetaNutricionActiva';
import { META_AGUA_POR_DEFECTO } from '../utils/metaAgua';

const positivoONull = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};

/**
 * `{ metaKcal, metaAgua }`. Sin perfil completo ni meta propia: sin meta de kcal y agua a 2 L.
 * Nunca lanza.
 */
export async function cargarMetasMapaCalor() {
  try {
    const [perfil, metaGuardada, aguaGuardada] = await Promise.all([
      cargarPerfilUsuario(),
      cargarMetaNutricion(),
      cargarMetaAgua(),
    ]);
    const metaKcal = positivoONull(resolverMetaParaMostrar(perfil, metaGuardada)?.calorias);
    const metaAgua =
      aguaGuardada !== null || perfilCompleto(perfil)
        ? positivoONull(resolverMetaAgua(aguaGuardada, perfil)) ?? META_AGUA_POR_DEFECTO
        : META_AGUA_POR_DEFECTO;
    return { metaKcal, metaAgua };
  } catch (error) {
    console.error('[metasMapaCalor] No se pudieron cargar las metas:', error);
    return { metaKcal: null, metaAgua: META_AGUA_POR_DEFECTO };
  }
}
