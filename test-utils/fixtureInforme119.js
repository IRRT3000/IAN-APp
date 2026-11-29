/** Spec 119: datos fijos de noviembre de 2026 (CA-1, CA-3, CA-7) y un registro de octubre que no debe salir. */
export const MES = '2026-11';
export const FOTO = 'file:///doc/fotos/comidas/secreta-123.jpg';
export const NOTA = 'nota privada del hombro';

export const fixtureInforme = () => ({
  mes: MES,
  entrenamientos: [
    {
      id: 'e1',
      fecha: '2026-11-03',
      ejercicio: 'Press de banca',
      nota: NOTA,
      seriesDetalle: [
        { serie: 1, peso: 60, repeticiones: 8 },
        { serie: 2, peso: 60, repeticiones: 6 },
      ],
    },
    { id: 'e2', fecha: '2026-11-03', ejercicio: 'Sentadilla', seriesDetalle: [{ serie: 1, peso: 80, repeticiones: 5 }] },
    { id: 'e3', fecha: '2026-11-10', ejercicio: 'Sentadilla', series: 3, repeticiones: 10, peso: 70 },
    { id: 'e4', fecha: '2026-11-10', ejercicio: 'Press de banca', seriesDetalle: [{ serie: 1, peso: 62.5, repeticiones: 5 }] },
    { id: 'c1', fecha: '2026-11-05', tipo: 'cardio', actividad: 'caminar', ejercicio: 'Caminar', minutos: 30, distanciaKm: 2.5, series: 0, peso: 0 },
    { id: 'old', fecha: '2026-10-31', ejercicio: 'Peso muerto', seriesDetalle: [{ serie: 1, peso: 100, repeticiones: 5 }] },
  ],
  comidas: [
    { id: 'm1', fecha: '2026-11-03', nombre: 'Arroz con pollo', calorias: 650, proteinas: 40, uriFoto: FOTO, fotoUri: FOTO },
    { id: 'm2', fecha: '2026-11-03', nombre: 'Cena, "ligera"', calorias: 800, proteinas: 50, uriFoto: '' },
    { id: 'm3', fecha: '2026-11-10', nombre: '=SUMA(A1)', calorias: 600, proteinas: 30, uriFoto: '' },
    { id: 'm4', fecha: '2026-10-31', nombre: 'Octubre', calorias: 999, proteinas: 99, uriFoto: '' },
  ],
  agua: { '2026-11-03': 1500, '2026-11-10': 2000, '2026-10-31': 3000 },
  metaAgua: 2000,
  cambiosFisicos: [
    { id: 'p2', fecha: '2026-11-28', pesoKg: 71.8, creadoEn: 2 },
    { id: 'p1', fecha: '2026-11-01', pesoKg: 72.4, creadoEn: 1 },
    { id: 'p0', fecha: '2026-10-31', pesoKg: 80, creadoEn: 0 },
  ],
  checkins: {
    '2026-11-03': { animo: 4, suenoHoras: 7.5 },
    '2026-11-10': { animo: 5, suenoHoras: 6 },
    '2026-10-31': { animo: 1, suenoHoras: 3 },
  },
  sesionesEstudio: [
    { id: 's1', fecha: '2026-11-03', materiaId: 'mat', tema: 'Derivadas', minutos: 45, apuntes: 'apunte secreto', creadaEn: 1 },
    { id: 's2', fecha: '2026-11-10', materiaId: 'his', tema: 'Revolución', minutos: 30, apuntes: '', creadaEn: 2 },
    { id: 's3', fecha: '2026-10-31', materiaId: 'mat', tema: 'Octubre', minutos: 99, apuntes: '', creadaEn: 0 },
  ],
  materias: [
    { id: 'mat', nombre: 'Matemáticas' },
    { id: 'his', nombre: 'Historia' },
  ],
});
