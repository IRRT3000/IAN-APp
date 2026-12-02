/**
 * Plantillas de rutina incluidas (Spec 101, RF-3): 7 rutinas en 3 programas, todas de 3 series.
 * Cada ejercicio se resuelve por su `id` en `CATALOGO_EJERCICIOS_BASE` al cargar el módulo, para que
 * nombre, grupo e implemento sean siempre los del catálogo. Las plantillas no se editan ni se borran.
 */
import { CATALOGO_EJERCICIOS_BASE } from './catalogoEjercicios';
import { SERIES_POR_DEFECTO } from '../utils/rutinas';

const DEFINICIONES = [
  {
    id: 'plantilla-cuerpo-completo',
    nombre: 'Cuerpo completo',
    items: [
      ['base-pierna-13', 10], // Sentadilla con mancuerna al pecho
      ['base-pecho-10', 10], // Press de banca plano con mancuernas
      ['base-espalda-1', 10], // Jalón al pecho en polea
      ['base-hombro-1', 10], // Press militar sentado con mancuernas
      ['base-pierna-3', 10], // Peso muerto rumano
    ],
  },
  {
    // Spec 201: para entrenar en casa solo con mancuernas.
    id: 'plantilla-cuerpo-mancuernas',
    nombre: 'Cuerpo completo con mancuernas',
    items: [
      ['base-pierna-13', 10], // Sentadilla con mancuerna al pecho
      ['base-pecho-10', 10], // Press de banca plano con mancuernas
      ['base-espalda-6', 10], // Remo unilateral con mancuerna
      ['base-hombro-1', 10], // Press militar sentado con mancuernas
      ['base-pierna-4', 10], // Zancadas caminando con mancuernas
    ],
  },
  {
    id: 'plantilla-torso',
    nombre: 'Torso',
    items: [
      ['base-pecho-1', 8], // Press de banca plano con barra
      ['base-espalda-2', 8], // Remo con barra pronado
      ['base-hombro-1', 10], // Press militar sentado con mancuernas
      ['base-espalda-1', 10], // Jalón al pecho en polea
      ['base-brazo-1', 12], // Curl de bíceps con barra Z
      ['base-brazo-2', 12], // Extensiones de tríceps en polea alta (Cuerda)
    ],
  },
  {
    id: 'plantilla-pierna-a',
    nombre: 'Pierna A',
    items: [
      ['base-pierna-1', 8], // Sentadilla libre con barra
      ['base-pierna-3', 10], // Peso muerto rumano
      ['base-pierna-2', 12], // Prensa de piernas 45°
      ['base-pierna-5', 12], // Curl femoral acostado
      ['base-pierna-7', 15], // Elevación de talones de pie (Gemelos)
    ],
  },
  {
    id: 'plantilla-empuje',
    nombre: 'Empuje',
    items: [
      ['base-pecho-1', 8], // Press de banca plano con barra
      ['base-pecho-2', 10], // Press inclinado con mancuernas
      ['base-hombro-2', 8], // Press militar de pie con barra
      ['base-hombro-3', 15], // Elevaciones laterales con mancuernas
      ['base-brazo-2', 12], // Extensiones de tríceps en polea alta (Cuerda)
    ],
  },
  {
    id: 'plantilla-tiron',
    nombre: 'Tirón',
    items: [
      ['base-espalda-4', 8], // Dominadas pronadas
      ['base-espalda-2', 8], // Remo con barra pronado
      ['base-espalda-3', 10], // Remo en polea baja
      ['base-hombro-7', 15], // Jalón a la cara en polea alta
      ['base-brazo-3', 12], // Curl martillo con mancuernas
    ],
  },
  {
    id: 'plantilla-pierna-b',
    nombre: 'Pierna B',
    items: [
      ['base-pierna-1', 8], // Sentadilla libre con barra
      ['base-pierna-2', 12], // Prensa de piernas 45°
      ['base-pierna-3', 10], // Peso muerto rumano
      ['base-pierna-6', 12], // Extensiones de cuádriceps
      ['base-pierna-7', 15], // Elevación de talones de pie (Gemelos)
    ],
  },
];

/** Definiciones tal cual (los tests comprueban cada `idCatalogo` contra el catálogo). */
export const DEFINICIONES_PLANTILLA = DEFINICIONES.map((d) => ({
  id: d.id,
  nombre: d.nombre,
  items: d.items.map(([idCatalogo, repeticiones]) => ({ idCatalogo, series: SERIES_POR_DEFECTO, repeticiones })),
}));

const porId = new Map(CATALOGO_EJERCICIOS_BASE.map((e) => [e.id, e]));

/** Las 7 plantillas resueltas, con la forma de una rutina (`creadoEn` y `actualizadoEn` a 0). */
export const PLANTILLAS_RUTINA = DEFINICIONES_PLANTILLA.map((d) => ({
  id: d.id,
  nombre: d.nombre,
  ejercicios: d.items
    .map((item) => {
      const base = porId.get(item.idCatalogo);
      if (!base) return null;
      return {
        ejercicio: base.nombre,
        grupoMuscular: base.grupoMuscular,
        implemento: base.implemento,
        series: item.series,
        repeticiones: item.repeticiones,
      };
    })
    .filter(Boolean),
  creadoEn: 0,
  actualizadoEn: 0,
}));

export const PROGRAMAS_PLANTILLA = [
  {
    id: 'cuerpo-completo',
    titulo: 'Cuerpo completo',
    ayuda: 'Todo el cuerpo en cada sesión. Para 2 o 3 días por semana.',
    plantillas: ['plantilla-cuerpo-completo', 'plantilla-cuerpo-mancuernas'],
  },
  {
    id: 'torso-pierna',
    titulo: 'Torso / Pierna',
    ayuda: 'Alterna torso y pierna. Para 4 días por semana.',
    plantillas: ['plantilla-torso', 'plantilla-pierna-a'],
  },
  {
    id: 'empuje-tiron-pierna',
    titulo: 'Empuje / Tirón / Pierna',
    ayuda: 'Pecho, hombro y tríceps; espalda y bíceps; pierna. Para 3 o 6 días por semana.',
    plantillas: ['plantilla-empuje', 'plantilla-tiron', 'plantilla-pierna-b'],
  },
];

export const plantillaPorId = (id) => PLANTILLAS_RUTINA.find((p) => p.id === id) ?? null;
