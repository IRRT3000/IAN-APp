/**
 * Spec 125: plan «Empiezo de cero». Contenido, progresión, semanas, segundos y pasos (CA-1, CA-2, CA-5).
 */
import { CATALOGO_EJERCICIOS_BASE } from '../src/constants/catalogoEjercicios';
import { PLANES_CERO, PROGRESION, planCeroPorId } from '../src/constants/planesCero';
import { PASOS_EJERCICIO, pasosDeEjercicio } from '../src/constants/pasosEjercicio';
import {
  esEstadoPlanValido,
  esRutinaDePlan,
  lineasProgresion,
  minutosCaminata,
  resumenPlan,
  rutinaDelDia,
  semanaDelPlan,
  sesionQueToca,
} from '../src/utils/planCero';
import {
  copiarEjercicioRutina,
  esEjercicioRutinaValido,
  esRutinaValida,
  expandirSuperseries,
  sanearRutinaEnCurso,
  textoSeriesRutina,
} from '../src/utils/rutinas';
import { formularioCardioInicial, formularioCardioCambiado } from '../src/utils/cardio';
import { coincideBusquedaEjercicio, normalizarTextoEjercicio } from '../src/utils/nombresEjercicio';

const CASA = planCeroPorId('cero-casa');
const GIMNASIO = planCeroPorId('cero-gimnasio');
const CAMINAR = planCeroPorId('cero-caminar');
const idsDeLosPlanes = () =>
  [...new Set(PLANES_CERO.flatMap((p) => Object.values(p.sesiones).flatMap((s) => s.map((i) => i.idCatalogo))))];
const nombre = (id) => CATALOGO_EJERCICIOS_BASE.find((e) => e.id === id)?.nombre;

describe('CA-1: contenido y rutina del día', () => {
  test('hay 3 planes y todos sus ejercicios existen en el catálogo', () => {
    expect(PLANES_CERO.map((p) => p.id)).toEqual(['cero-casa', 'cero-gimnasio', 'cero-caminar']);
    idsDeLosPlanes().forEach((id) => expect(nombre(id)).toBeDefined());
    PLANES_CERO.forEach((p) => {
      expect(p.duracion).toBe('6 semanas · 3 días por semana');
      expect(p.paraQuien).toBeTruthy();
      expect(p.material).toBeTruthy();
    });
  });

  test('casa, semana 1: sesión A con 2 × 10 y flexiones en la pared', () => {
    const r = rutinaDelDia(CASA, { semana: 1, sesionesHechas: 0 });
    expect(r.id).toBe('cero-casa-A-s1');
    expect(r.nombre).toBe('Casa · Sesión A · Semana 1');
    expect(r.ejercicios.map((e) => e.ejercicio)).toEqual([
      'Sentadilla con peso corporal',
      'Flexiones en la pared',
      'Puente de glúteo en el suelo',
      'Plancha isométrica abdominal',
    ]);
    r.ejercicios.slice(0, 3).forEach((e) => expect([e.series, e.repeticiones]).toEqual([2, 10]));
    expect(r.ejercicios[3]).toEqual(expect.objectContaining({ series: 2, repeticiones: 20, segundos: true, plan: true }));
    expect(esRutinaValida(r)).toBe(true);
  });

  test('casa, semana 3 tras 6 sesiones: sesión A con 3 × 10 y flexiones con rodillas apoyadas', () => {
    const r = rutinaDelDia(CASA, { semana: 3, sesionesHechas: 6 });
    expect(r.id).toBe('cero-casa-A-s3');
    expect(r.ejercicios[1].ejercicio).toBe('Flexiones con rodillas apoyadas');
    r.ejercicios.filter((e) => !e.segundos).forEach((e) => expect([e.series, e.repeticiones]).toEqual([3, 10]));
  });

  test('casa B, gimnasio semana 5 (3 × 12) y plancha semana 5 en 40 segundos', () => {
    const b = rutinaDelDia(CASA, { semana: 2, sesionesHechas: 1 });
    expect(b.nombre).toBe('Casa · Sesión B · Semana 2');
    expect(b.ejercicios.map((e) => e.ejercicio)).toContain('Cuadrupedia con brazo y pierna alternos');
    const g = rutinaDelDia(GIMNASIO, { semana: 5, sesionesHechas: 0 });
    g.ejercicios.filter((e) => !e.segundos).forEach((e) => expect([e.series, e.repeticiones]).toEqual([3, 12]));
    expect(g.ejercicios.map((e) => e.ejercicio)).toEqual([
      'Prensa de piernas 45°',
      'Press en máquina sentado',
      'Jalón al pecho en polea',
      'Plancha isométrica abdominal',
    ]);
    const plancha = g.ejercicios.find((e) => e.segundos);
    expect(plancha.repeticiones).toBe(40);
    expect(textoSeriesRutina(plancha)).toBe('3 series · 40 s'); // Spec 268 (CA-2)
    expect(textoSeriesRutina(g.ejercicios[0])).toBe('3 series · 12 reps');
  });

  test('cada rutina de cada semana y sesión pasa esRutinaValida, con nombres de 40 caracteres como mucho', () => {
    PLANES_CERO.forEach((p) => {
      for (let semana = 1; semana <= 6; semana += 1) {
        [0, 1].forEach((hechas) => {
          const r = rutinaDelDia(p, { semana, sesionesHechas: hechas });
          expect(esRutinaValida(r)).toBe(true);
          expect(r).toEqual(expect.objectContaining({ creadoEn: 0, actualizadoEn: 0 }));
          expect(esRutinaDePlan(r.id)).toBe(true);
          expect(Array.from(r.nombre).length).toBeLessThanOrEqual(40);
          r.ejercicios.forEach((e) => {
            expect(Array.from(e.ejercicio).length).toBeLessThanOrEqual(40);
            expect(e.plan).toBe(true);
          });
        });
      }
    });
    expect(rutinaDelDia(CASA, { semana: 7, sesionesHechas: 0 })).toBeNull();
    expect(rutinaDelDia('desconocido', { semana: 1, sesionesHechas: 0 })).toBeNull();
  });

  test('caminar y movilidad: una sola sesión y minutos 10, 10, 15, 15, 20, 20', () => {
    expect(sesionQueToca(CAMINAR, 3)).toBe('A');
    expect(sesionQueToca(CASA, 3)).toBe('B');
    expect(sesionQueToca(CASA, 4)).toBe('A');
    expect([1, 2, 3, 4, 5, 6].map((s) => minutosCaminata(CAMINAR, s))).toEqual([10, 10, 15, 15, 20, 20]);
    expect(minutosCaminata(CASA, 3)).toBeNull();
    const r = rutinaDelDia(CAMINAR, { semana: 3, sesionesHechas: 5 });
    expect(r.nombre).toBe('Movilidad · Semana 3');
    expect(r.ejercicios.map((e) => e.ejercicio)).toEqual([
      'Sentarse y levantarse de una silla',
      'Elevación de talones con apoyo',
      'Círculos de hombros',
      'Cuadrupedia con brazo y pierna alternos',
    ]);
  });

  test('progresión: 2 × 10, 3 × 10 y 3 × 12 con 20, 30 y 40 s', () => {
    expect(PROGRESION.map((p) => [p.desde, p.series, p.reps, p.segundos])).toEqual([
      [1, 2, 10, 20],
      [3, 3, 10, 30],
      [5, 3, 12, 40],
    ]);
    expect(lineasProgresion()[0]).toBe('Semanas 1 y 2: 2 × 10 (planchas: 20 s)');
  });
});

describe('CA-1: «plan» y «segundos» en la rutina en curso', () => {
  test('copiar y sanear conservan las marcas solo si son true', () => {
    const r = rutinaDelDia(CASA, { semana: 1, sesionesHechas: 0 });
    const plancha = r.ejercicios[3];
    expect(copiarEjercicioRutina(plancha)).toEqual(expect.objectContaining({ plan: true, segundos: true }));
    expect(copiarEjercicioRutina({ ...plancha, plan: false, segundos: 'sí' })).not.toHaveProperty('plan');
    expect(copiarEjercicioRutina({ ...plancha, segundos: 'sí' })).not.toHaveProperty('segundos');
    const rc = sanearRutinaEnCurso({ id: r.id, nombre: r.nombre, ejercicios: expandirSuperseries(r.ejercicios), indice: 3 });
    expect(rc.ejercicios[3]).toEqual(expect.objectContaining({ plan: true, segundos: true, repeticiones: 20 }));
    expect(rc.ejercicios[0]).not.toHaveProperty('segundos');
    expect(esEjercicioRutinaValido({ ...plancha, segundos: 'sí' })).toBe(false);
    expect(esEjercicioRutinaValido({ ...plancha, plan: 1 })).toBe(false);
  });
});

describe('CA-2: semanas con fechas locales', () => {
  test('semana 3 a los 14 días, 1 el primer día y antes, terminado desde el día 43', () => {
    expect(semanaDelPlan('2026-11-01', '2026-11-15')).toBe(3);
    expect(semanaDelPlan('2026-11-01', '2026-11-01')).toBe(1);
    expect(semanaDelPlan('2026-11-01', '2026-10-20')).toBe(1);
    expect(semanaDelPlan('2026-11-01', '2026-12-12')).toBe(6); // día 42
    expect(semanaDelPlan('2026-11-01', '2026-12-13')).toBe('terminado'); // día 43
    // Cambio de hora de marzo (Europa): sigue contando días locales.
    expect(semanaDelPlan('2027-03-22', '2027-03-29')).toBe(2);
  });

  test('esEstadoPlanValido exige plan conocido, fecha real, entero ≥ 0 y última fecha null o válida', () => {
    const ok = { planId: 'cero-casa', inicio: '2026-11-01', sesionesHechas: 0, ultimaFecha: null };
    expect(esEstadoPlanValido(ok)).toBe(true);
    expect(esEstadoPlanValido({ ...ok, ultimaFecha: '2026-11-02' })).toBe(true);
    [
      null,
      [],
      { ...ok, planId: 'otro' },
      { ...ok, inicio: '2026-02-30' },
      { ...ok, sesionesHechas: -1 },
      { ...ok, sesionesHechas: 1.5 },
      { ...ok, ultimaFecha: 'ayer' },
      { ...ok, ultimaFecha: undefined },
    ].forEach((e) => expect(esEstadoPlanValido(e)).toBe(false));
  });

  test('resumenPlan: semana, sesión que toca, minutos y terminado', () => {
    const estado = { planId: 'cero-caminar', inicio: '2026-11-01', sesionesHechas: 4, ultimaFecha: '2026-11-14' };
    const r = resumenPlan(estado, '2026-11-15');
    expect(r).toEqual(expect.objectContaining({ semana: 3, terminado: false, sesion: 'A', minutos: 15, hechaHoy: false }));
    expect(resumenPlan({ ...estado, ultimaFecha: '2026-11-15' }, '2026-11-15').hechaHoy).toBe(true);
    const fin = resumenPlan(estado, '2026-12-13');
    expect(fin).toEqual(expect.objectContaining({ terminado: true, rutina: null }));
    expect(resumenPlan({ planId: 'x' }, '2026-11-15')).toBeNull();
  });
});

describe('CA-5 y CA-6: pasos y catálogo', () => {
  test('cada ejercicio de los 3 planes tiene de 3 a 4 pasos y una nota de seguridad', () => {
    idsDeLosPlanes().forEach((id) => {
      const datos = PASOS_EJERCICIO[id];
      expect(datos).toBeDefined();
      expect(datos.pasos.length).toBeGreaterThanOrEqual(3);
      expect(datos.pasos.length).toBeLessThanOrEqual(4);
      datos.pasos.forEach((p) => expect(p.trim().length).toBeGreaterThan(0));
      expect(datos.seguridad.trim().length).toBeGreaterThan(0);
    });
  });

  test('los pasos se encuentran por id y por nombre (también con un nombre viejo)', () => {
    expect(pasosDeEjercicio({ id: 'base-casa-5' }).pasos[0]).toBe('Siéntate en el borde de una silla firme.');
    expect(pasosDeEjercicio({ nombre: 'Prensa de piernas 45°' }).id).toBe('base-pierna-2');
    expect(pasosDeEjercicio({ nombre: 'Bird Dog en colchoneta' }).id).toBe('base-core-11');
    expect(pasosDeEjercicio({ nombre: 'Curl de bíceps con barra Z' })).toBeNull();
    expect(pasosDeEjercicio(null)).toBeNull();
  });

  test('los 7 ejercicios nuevos están en el catálogo, en peso corporal y se encuentran al buscar', () => {
    const nuevos = CATALOGO_EJERCICIOS_BASE.filter((e) => e.id.startsWith('base-casa-'));
    expect(nuevos.map((e) => e.nombre)).toEqual([
      'Sentadilla con peso corporal',
      'Puente de glúteo en el suelo',
      'Flexiones en la pared',
      'Flexiones con rodillas apoyadas',
      'Sentarse y levantarse de una silla',
      'Elevación de talones con apoyo',
      'Círculos de hombros',
    ]);
    nuevos.forEach((e) => {
      expect(e.implemento).toBe('Corporal');
      expect(coincideBusquedaEjercicio(e, e.nombre.split(' ')[0])).toBe(true);
    });
    expect(CATALOGO_EJERCICIOS_BASE.filter((e) => coincideBusquedaEjercicio(e, 'silla')).map((e) => e.id)).toContain(
      'base-casa-5'
    );
    const claves = CATALOGO_EJERCICIOS_BASE.map((e) => normalizarTextoEjercicio(e.nombre));
    expect(new Set(claves).size).toBe(claves.length);
  });
});

describe('CA-4: minutos ya puestos en el cardio', () => {
  test('formularioCardioInicial acepta los minutos al crear y no cuentan como cambio', () => {
    const inicial = formularioCardioInicial(null, 'caminar', 15);
    expect(inicial).toEqual({ actividad: 'caminar', nombreOtra: '', minutosTexto: '15', distanciaTexto: '' });
    expect(formularioCardioCambiado(inicial, { ...inicial })).toBe(false);
    expect(formularioCardioInicial(null, 'caminar', 0).minutosTexto).toBe('');
    expect(formularioCardioInicial(null, 'caminar', 1000).minutosTexto).toBe('');
  });
});
