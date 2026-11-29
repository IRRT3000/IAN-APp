/**
 * Spec 107 (RF-3, I5): cuándo se cerró el último modal (web y nativo). La barra de pestañas ignora los
 * toques durante `MS_SIN_TOQUES_TRAS_MODAL`, para que el toque que cierra un modal no la «atraviese».
 * Vive aparte de `ModalAccesible` para que un test que simula el modal no deje la barra sin esta marca.
 */
export const MS_SIN_TOQUES_TRAS_MODAL = 400;

let ultimoCierreMs = -Infinity;

export const marcarCierreModal = () => {
  ultimoCierreMs = Date.now();
};

export const msDesdeUltimoCierreModal = (ahora = Date.now()) => ahora - ultimoCierreMs;

export const toqueBloqueadoPorCierreModal = (ahora = Date.now()) =>
  msDesdeUltimoCierreModal(ahora) < MS_SIN_TOQUES_TRAS_MODAL;

/** Solo para tests. */
export const __reiniciarUltimoCierreModalParaTests = () => {
  ultimoCierreMs = -Infinity;
};
