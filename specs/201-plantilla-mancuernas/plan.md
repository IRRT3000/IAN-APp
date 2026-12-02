# Plan Spec 201
1. `src/constants/plantillasRutina.js`: añadir la definición (ids base-pierna-13, base-pecho-10, base-espalda-6, base-hombro-1, base-pierna-4) y `'plantilla-cuerpo-mancuernas'` al programa `cuerpo-completo`; comentario de cabecera 6 → 7 (CA-1).
2. `__tests__/rutinas.test.js`: 6 → 7 plantillas (líneas 159, 184, 185) y comprobar la nueva.
3. `LiveModeModal.jsx` ~1384: texto `ejercicioActivo?.implemento === 'Mancuerna' ? 'kg por mancuerna' : 'Peso (kg)'` (CA-2). Test en `__tests__/spec200CasillaSerie.test.js` o propio.
