# Spec 251: Configuración básica, con «Más opciones» aparte

Idea de la ronda 13 (Gaby), aprobada por Ian: Configuración tiene 11 secciones seguidas y quien empieza no sabe qué tocar.

## Criterios
- CA-1: al abrir Configuración se ven solo lo básico, en este orden: Perfil, Pantalla, Qué cuenta en tu día, Recordatorios, IA (la sección de la clave) y Ayuda.
- CA-2: después hay un botón «Más opciones» con `aria-expanded`. Su nombre accesible es «Más opciones: sonido, vibraciones, esfuerzo, respaldo, informe y borrar datos».
- CA-3: al pulsarlo aparecen, debajo y en este orden, Sonido (con Vibraciones), Entrenos (RPE), Respaldo, Informe y hoja de cálculo, y Datos. Al volver a pulsar se pliegan.
- CA-4: cada vez que se abre el panel, «Más opciones» empieza plegado. El contenido y el funcionamiento de cada sección no cambian.
- CA-5: los créditos siguen al final.
