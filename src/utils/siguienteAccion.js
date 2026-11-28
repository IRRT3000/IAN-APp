/**
 * «Siguiente acción» de Inicio (Spec 076, RF-2): una sola sugerencia por reglas simples, sin IA.
 * Función pura: recibe la hora (0–23) en lugar de leer el reloj.
 */
export const DIAS_REGRESO = 3;

const formatearLitros = (ml) => `${String(Math.round(ml / 100) / 10).replace('.', ',')} L`;

/**
 * @param {Object} d
 * @param {boolean} d.perfilCompleto
 * @param {boolean} d.hayMeta - hay meta nutricional (automática o propia)
 * @param {number} d.ejerciciosHoy
 * @param {number} d.diasEntrenadosSemana
 * @param {number|null} d.metaSemanal
 * @param {number} d.proteinas
 * @param {number} d.metaProteinas
 * @param {number} d.aguaMl
 * @param {number|null} d.metaAgua
 * @param {boolean} [d.hoyHayActividad] - Spec 082: algo registrado hoy (entreno, comida, agua o estudio)
 * @param {{ nombre: string }|null} [d.estancado] - Spec 083: ejercicio reciente sin mejorar en 3 sesiones
 * @param {number|null} [d.diasSinActividad] - Spec 082: días desde la última actividad antes de hoy
 * @param {number} hora - 0 a 23, hora local
 * @returns {{ id: string, texto: string, accion: { id: string, texto: string, icono: string } }}
 */
export function siguienteAccion(d, hora) {
  if (!d.perfilCompleto && !d.hayMeta) {
    return {
      id: 'perfil',
      texto: 'Completa tu perfil para calcular tus metas.',
      accion: { id: 'perfil', texto: 'Completar perfil', icono: 'user' },
    };
  }
  // Spec 082, RF-4: recibir bien al que vuelve tras 3 días o más, sin hablar de rachas perdidas.
  if (!d.hoyHayActividad && Number.isFinite(d.diasSinActividad) && d.diasSinActividad >= DIAS_REGRESO) {
    return {
      id: 'regreso',
      texto: 'Qué bueno verte de nuevo. Empieza con algo pequeño: un vaso de agua ya cuenta.',
      accion: { id: 'agua', texto: '+ 250 ml', icono: 'droplet' },
    };
  }
  const meta = Number(d.metaSemanal) || 0;
  const entrenados = Number(d.diasEntrenadosSemana) || 0;
  if ((Number(d.ejerciciosHoy) || 0) === 0 && meta > 0 && entrenados < meta) {
    const faltan = meta - entrenados;
    return {
      id: 'entreno',
      texto: `Aún no entrenas hoy. Te ${faltan === 1 ? 'falta 1 día' : `faltan ${faltan} días`} esta semana.`,
      accion: { id: 'entreno', texto: 'Empezar entreno', icono: 'activity' },
    };
  }
  const metaProt = Number(d.metaProteinas) || 0;
  const prot = Number(d.proteinas) || 0;
  if (hora >= 12 && metaProt > 0 && prot < metaProt * 0.5) {
    return {
      id: 'proteina',
      texto: `Te faltan ${Math.round(metaProt - prot)} g de proteína hoy.`,
      accion: { id: 'comida', texto: 'Registrar comida', icono: 'plus' },
    };
  }
  const metaAgua = Number(d.metaAgua) || 0;
  const agua = Number(d.aguaMl) || 0;
  if (hora >= 15 && metaAgua > 0 && agua < metaAgua * 0.5) {
    return {
      id: 'agua',
      texto: `Te faltan ${formatearLitros(metaAgua - agua)} de agua hoy.`,
      accion: { id: 'agua', texto: '+ 250 ml', icono: 'droplet' },
    };
  }
  // Spec 083, RF-4: sin alarma; sugiere cómo salir del estancamiento.
  if (d.estancado?.nombre) {
    return {
      id: 'estancamiento',
      texto: `${d.estancado.nombre} lleva 3 sesiones sin mejorar. Prueba bajar un poco el peso y sumar repeticiones.`,
      accion: { id: 'entreno', texto: 'Ir a Entrenos', icono: 'trending-up' },
    };
  }
  return {
    id: 'al-dia',
    texto: 'Vas al día. Sigue así.',
    accion: { id: 'semana', texto: 'Ver tu año', icono: 'calendar' },
  };
}
