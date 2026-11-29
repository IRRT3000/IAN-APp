/**
 * Spec 107 (RF-8, D2): los ejercicios del día van en el orden de la sesión, del primero que se guardó al
 * último. El almacén guarda el más nuevo primero, así que el índice descendente es el orden de guardado.
 * - Sin `creadoEn` (registros viejos): primero, por índice descendente.
 * - Con `creadoEn`: después, por `creadoEn` ascendente y, en empate, por índice descendente.
 * Editar conserva `creadoEn`, así que un ejercicio editado no se mueve.
 */
const tieneCreadoEn = (registro) => Number.isFinite(registro?.creadoEn);

export const registrosDelDiaEnOrden = (registros, fecha) => {
  if (!Array.isArray(registros)) return [];
  return registros
    .map((registro, indice) => ({ registro, indice }))
    .filter(({ registro }) => registro?.fecha === fecha)
    .sort((a, b) => {
      const conA = tieneCreadoEn(a.registro);
      const conB = tieneCreadoEn(b.registro);
      if (conA !== conB) return conA ? 1 : -1;
      if (conA && a.registro.creadoEn !== b.registro.creadoEn) return a.registro.creadoEn - b.registro.creadoEn;
      return b.indice - a.indice;
    })
    .map(({ registro }) => registro);
};
