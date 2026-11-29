# Spec 098 — Días pasados en Físico y semanas anteriores en Físico, Entrenos y Estudio

Origen: pruebas con 7 perfiles (2026-11-29). Hallazgo: «Físico, Entrenos, Estudio: mismo banner de día pasado que Nutrición y flechas a semanas anteriores». Una usuaria: «anotar el peso de ayer que olvidé es imposible». En Estudio «falta ver semanas anteriores»: las estadísticas solo dicen «ESTA SEMANA».

Hoy las tres vistas tienen la tira de hoy y los 6 días anteriores, con el banner «Viendo el …» y «Volver a hoy» (Specs 038 y 051). Pero Físico es de solo lectura en días pasados, y ninguna vista deja ir más atrás de 7 días.

## 1. Objetivo
- Anotar o borrar un peso olvidado en cualquier día pasado, sin que se descoloquen el último peso, la gráfica, la tendencia ni el peso del perfil.
- Recorrer semanas anteriores con flechas en Físico, Entrenos y Estudio, y registrar en esos días.
- Nunca en el futuro.

## 2. Requisitos
- **RF-1. Flechas de semana:** `SelectorSemanal` acepta la prop `navegable` (por defecto `false`, y entonces se ve igual que ahora).
  - **Fila nueva:** con `navegable`, encima de los días hay una fila con «Semana anterior» (`chevron-left`), el rango visible y «Semana siguiente» (`chevron-right`). Las flechas tienen objetivos de 44 pt o más.
  - **Formato del rango:** «23 – 29 nov», o «28 nov – 4 dic» si cambia de mes. Se añade el año si no es el de hoy. Su nombre accesible es «Del 23 al 29 de noviembre».
  - **Ventana:** la semana visible siempre es la que contiene `fechaSeleccionada`. Se calcula como 7 días que terminan en `hoy − 7k`, con `k = floor(díasEntre(fechaSeleccionada, hoy) / 7)`. Así, «Volver a hoy» devuelve también la tira a la semana actual.
  - **Al pulsar una flecha** se elige el día más reciente de la ventana nueva. «Semana siguiente» con k = 1 lleva a hoy.
  - **Límites:**
    - con k = 0, «Semana siguiente» está desactivada (`aria-disabled`);
    - con k = 52, «Semana anterior» también lo está;
    - no existen días futuros.
- **RF-2. Dónde se activa:** en Físico, Entrenos y Estudio. Nutrición no la activa (ver Fuera de alcance).
- **RF-3. Físico en un día pasado:**
  - **Banner:** lleva el detalle «Puedes anotar o borrar el peso de este día. Las fotos son solo de hoy.».
  - **Botón:** bajo el banner hay un botón secundario «Anotar peso». Su nombre accesible es «Anotar peso del <día legible>».
  - **Sin fotos:** la cámara, la galería y el análisis siguen siendo solo de hoy.
  - **Vacío:** el estado vacío de un día pasado no cambia.
- **RF-4. Modal de peso:** `ModalAnotarPeso` recibe `fecha` y `fechaHoy`.
  - Muestra la línea de solo lectura «Día: Hoy» o «Día: <día legible>».
  - En un día pasado, el momento marcado al abrir es «En ayunas».
  - La fecha se fija al abrir el modal: cambiar de día con el modal abierto no la cambia.
- **RF-5. Guardado con fecha:**
  - `guardarCambioFisico` lanza «La fecha no es válida.» si la fecha no es `YYYY-MM-DD` válida o es posterior a hoy.
  - **Orden:** inserta el registro antes del primero cuya `fecha` sea menor o igual. Con la misma fecha, va primero el más nuevo. La lista queda de más reciente a más antigua.
  - **Peso del perfil:** `pesoKgActual` solo se actualiza si ningún otro registro tiene una fecha posterior.
  - **Hora:** un peso de un día pasado se guarda con `hora12h: ''`, y su tarjeta muestra solo el momento («En ayunas»).
  - **Restaurar:** `restaurarCambioFisico` (094) reinserta con la misma regla de fecha y usa el índice guardado solo para desempatar dentro de la misma fecha, para que deshacer nunca rompa el orden.
- **RF-6. Coherencia de Físico:** después de anotar un peso pasado:
  - el último peso conocido, la comparación con el «registro anterior» y el peso del perfil siguen siendo los del registro más reciente por fecha;
  - la gráfica, la tendencia y la revisión semanal incluyen el punto en su día;
  - el mapa de calor cuenta el día.
- **RF-7. Borrar en cualquier día:** en Físico, el peso suelto y el chequeo con fotos se pueden borrar en cualquier día, con el «Deshacer» de la 094. La insignia «Historial» desaparece.
- **RF-8. Estudio en días pasados:**
  - **Banner:** lleva el detalle «Puedes añadir o corregir sesiones de este día.».
  - **Botón fijo:** se llama «Nueva sesión», con el nombre accesible «Registrar sesión de estudio el <día legible>» en un día pasado.
  - **Modal:** el subtítulo dice «Fecha: Hoy» o «Fecha: <día legible>».
  - **Fecha guardada:** la sesión se guarda con la fecha elegida, también si es de hace semanas.
- **RF-9. Estadísticas de la semana elegida:** `EstadisticasEstudioCard` recibe `fechaReferencia` (por defecto `fechaHoy`).
  - **Gráfica:** las 8 semanas terminan en la semana de lunes a domingo que contiene `fechaReferencia`. Esa semana es la última barra, la resaltada.
  - **Primera cifra:** se llama «ESTA SEMANA» si es la semana actual y «SEM. DEL 16/11» si no.
  - **Nombre accesible de la cifra:** «Esta semana: …» o «Semana del lunes 16 de noviembre: …».
  - **Sin cambios:** la media sale de esas 8 semanas, y «ÚLTIMOS 30 DÍAS» sigue contando desde hoy. (La cifra de racha la quita la Spec 099.)
- **RF-10. Entrenos:**
  - las flechas permiten añadir y editar ejercicios en cualquier día de las 52 semanas, con el flujo de la 051;
  - al restaurar un borrador o al terminar Live Mode, la vista se coloca en la fecha del registro si es válida, no es futura y entra en el límite. Así se sustituye `fechaEnTira`.
- **RF-11. Fechas:** siempre locales `YYYY-MM-DD` con aritmética `new Date(a, m − 1, d ± n)`. Nunca `toISOString()` ni `new Date('YYYY-MM-DD')`.

## 3. Fuera de alcance
- **Flechas en Nutrición:** la prop existe, pero Nutrición no la activa (su revisión semanal y su media dependen del día elegido). Queda pendiente de que ian lo decida.
- **Calendario:** un selector de calendario o de fecha libre.
- **Mover registros:** pasar un registro de un día a otro.
- **Fotos o análisis en días pasados.**
- **Recalcular `pesoKgActual` al borrar** el registro más reciente: es el comportamiento actual de la 094 y no cambia.
- **Más de 52 semanas atrás.**

## 4. Criterios de Aceptación
- **CA-1 `utils/semanasNavegables.js`** (con HOY = 2026-11-29):
  - `semanasAtras`: da 0 para HOY y para 2026-11-23; 1 para 2026-11-22; y 0 para una fecha futura o inválida.
  - `diasDeVentana(HOY, 1)`: da del 2026-11-16 al 2026-11-22 en orden.
  - `diasDeVentana('2026-03-02', 0)`: cruza febrero bien.
  - `semanasAtras` se acota a 52: una fecha de hace 400 días da 52.
  - `fechaPermitida`: rechaza 2026-11-30, «2026-13-01» y una fecha anterior a `hoy − (7·52 + 6)`.
  - `textoRango`: da «16 – 22 nov», «26 oct – 1 nov» y lleva año en una ventana de 2025.
  - `textoRangoLeido`: da «Del 16 al 22 de noviembre», «Del 26 de octubre al 1 de noviembre» y «Del 29 de diciembre de 2025 al 4 de enero de 2026».
- **CA-2 Selector:**
  - sin `navegable`, el árbol es el de ahora: 7 radios y ningún botón «Semana anterior» (el test de `barraYTiraV2` sigue verde);
  - con `navegable`, «Semana anterior» llama a `onSeleccionarFecha('2026-11-22')`;
  - con `fechaSeleccionada` = 2026-11-22, los radios son del 16 al 22 y «Semana siguiente» llama a `onSeleccionarFecha(HOY)`;
  - con k = 0, «Semana siguiente» tiene `aria-disabled` y no llama a nada;
  - con k = 52, «Semana anterior» tampoco.
- **CA-3 Storage de Físico:**
  - con [hoy 80 kg, 2026-11-20 82 kg], guardar 81 kg el 2026-11-25 deja las fechas [hoy, 25, 20] y `pesoKgActual` en 80;
  - guardar el mismo día que el más reciente lo pone en el índice 0 y actualiza `pesoKgActual`;
  - una fecha futura o inválida lanza «La fecha no es válida.» y no llama a `setItem`;
  - el test `pesoRapido` CA-1 sigue verde, y un peso de hoy conserva su `hora12h`;
  - **Deshacer con orden:** con [hoy, 2026-11-25, 2026-11-20], borrar el del 25, anotar uno el 2026-11-27 durante el aviso y pulsar «Deshacer» deja las fechas [hoy, 27, 25, 20].
- **CA-4 UI de Físico:** en un día de hace 10 días, al que se llega con «Semana anterior» y luego tocando el día:
  - aparecen el banner con el detalle y «Anotar peso del …»;
  - no aparece «Nuevo chequeo»;
  - el modal muestra «Día: <día legible>», con «En ayunas» marcado;
  - al guardar 74,5, el registro tiene esa `fecha` y `hora12h: ''`;
  - su tarjeta muestra «En ayunas» sin hora y tiene «Borrar peso de 74,5 kg»;
  - «Volver a hoy» devuelve la tira a la semana actual.
- **CA-5 Coherencia de Físico:** después de CA-4, con un peso de hoy en la lista:
  - la celda «Peso» sigue mostrando el de hoy;
  - `seriePeso` lo incluye en su fecha, en orden ascendente;
  - el «registro anterior» de un chequeo de hoy sigue siendo el chequeo con fotos anterior por fecha.
- **CA-6 Fecha fija:** si se abre el modal en un día pasado y se pulsa «Volver a hoy» detrás, se guarda con el día pasado. Si la Spec 096 ya está integrada, cerrar ese modal sin tocar nada (con «En ayunas» marcado de inicio) no pide confirmación.
- **CA-7 Estudio:**
  - con «Semana anterior», el día de hace 8 días y «Nueva sesión», la sesión se guarda con esa fecha, en la clave mensual de esa fecha;
  - el modal dice «Fecha: <día legible>»;
  - el banner lleva el detalle;
  - el botón fijo tiene el nombre accesible del RF-8.
- **CA-8 Estadísticas:**
  - con `fechaReferencia` = 2026-11-18 y sesiones de 60 min el 2026-11-17 y de 30 min el 2026-11-25, la cifra se llama «Semana del lunes 16 de noviembre: 1 hora» y la última barra es la de esa semana;
  - con `fechaReferencia` = hoy, el test actual de `estadisticasEstudioUI` sigue verde.
- **CA-9 Sin futuro:** `validarSesionEstudio` sigue rechazando mañana. Ninguna vista muestra un radio con fecha posterior a hoy.
- **CA-10 Entrenos:**
  - en un día de hace 9 días, «Añadir ejercicio al …» abre Live Mode y `guardarEntrenamiento` recibe esa `fecha`;
  - después de guardar, la vista sigue en ese día y en esa semana;
  - un borrador con una fecha de hace 9 días coloca la vista en ella.
- **CA-11 Fechas:** un test con `fs` no encuentra `toISOString` ni `new Date('` o `new Date("` en las líneas de código (sin contar comentarios) de `utils/semanasNavegables.js`, `SelectorSemanal.jsx`, `ModalAnotarPeso.jsx` y `EstadisticasEstudioCard.jsx`. El comentario de `SelectorSemanal.jsx:18` se reescribe sin esas cadenas.
- **CA-12:** `npm run gate` en verde. Los snapshots que cambien, justificados (el de Físico en un día pasado).
