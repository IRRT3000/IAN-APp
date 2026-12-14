# IXN más clara · Decisión de color para la maqueta

Paso 0, pendiente de aprobación de Ian. La prueba usa datos ficticios del mismo martes en las seis vistas. La guía de Entrenos explica qué se podrá comparar y reúne el primer registro y los planes en casa en un solo bloque.

## Cómo se eligieron los tonos

Partí de la salvia de marca y los tonos de datos de IXN. Separé los ángulos al menos 31° en la rueda OKLCH. Dejé iguales la luminosidad y el croma dentro de cada tema para que ninguna área parezca más importante por defecto. La salvia de Inicio se desplaza hacia el verde para dejar sitio al oliva de Físico. Entre los cálidos, el terracota tira al rojo, la arena al naranja y el ocre al amarillo.

Los valores OKLCH son los objetivos antes de redondear a sRGB de ocho bits. Medí cada HEX final con luminancia relativa sRGB linealizada y la fórmula (Y mayor + 0,05) / (Y menor + 0,05). Las tres últimas columnas se leen como relaciones a uno. La última incluye el color más intenso del resplandor de la propia área. El resto del degradado se acerca al fondo liso.

## Tema oscuro

Tarjeta #212220 sin borde, fondo #000000 y botón secundario #41423F. El resplandor radial nace arriba a la izquierda, al 21 % del ancho, y desaparece a los 365 px en vertical. Su centro mezcla el tono de área al 32 % con negro en sRGB.

| Área | HEX | OKLCH | Tarjeta | Fondo | Centro |
| --- | --- | --- | --- | --- | --- |
| Inicio · salvia | #8CCBA5 | 0.79 0.085 157° | 8,52 | 11,20 | 5,84 · #2D4135 |
| Entrenos · terracota | #ECA799 | 0.79 0.085 31° | 8,03 | 10,55 | 5,67 · #4C3531 |
| Nutrición · arena | #E3AF82 | 0.79 0.085 62° | 8,16 | 10,72 | 5,70 · #49382A |
| Agua · azul niebla | #79C8E0 | 0.79 0.085 220° | 8,48 | 11,15 | 5,83 · #274048 |
| Estudio · lila | #C8ADE6 | 0.79 0.085 306° | 8,05 | 10,58 | 5,68 · #40374A |
| Ánimo · ocre | #CDBA7A | 0.79 0.085 93° | 8,29 | 10,90 | 5,72 · #423C27 |
| Sueño · índigo | #9EBBF2 | 0.79 0.085 263° | 8,25 | 10,84 | 5,72 · #333C4D |
| Físico · oliva | #AFC488 | 0.79 0.085 124° | 8,43 | 11,07 | 5,78 · #383F2C |

## Tema claro

Tarjeta #FFFFFF sin borde, fondo #F4F3EF y botón secundario #DEDFD9. El resplandor radial nace arriba a la izquierda, al 21 % del ancho, y desaparece a los 365 px en vertical. Su centro mezcla el tono de área al 19 % con blanco en sRGB.

| Área | HEX | OKLCH | Tarjeta | Fondo | Centro |
| --- | --- | --- | --- | --- | --- |
| Inicio · salvia | #2C6043 | 0.445 0.075 157° | 7,34 | 6,61 | 5,48 · #D7E1DB |
| Entrenos · terracota | #78433A | 0.445 0.075 31° | 7,89 | 7,10 | 5,81 · #E5DBDA |
| Nutrición · arena | #714A25 | 0.445 0.075 62° | 7,75 | 6,98 | 5,76 · #E4DDD6 |
| Agua · azul niebla | #125D70 | 0.445 0.075 220° | 7,43 | 6,69 | 5,49 · #D2E0E4 |
| Estudio · lila | #5E4975 | 0.445 0.075 306° | 7,82 | 7,04 | 5,79 · #E0DCE5 |
| Ánimo · ocre | #62531C | 0.445 0.075 93° | 7,57 | 6,82 | 5,63 · #E1DED4 |
| Sueño · índigo | #3E537E | 0.445 0.075 263° | 7,65 | 6,89 | 5,68 · #DADEE6 |
| Físico · oliva | #4B5B2A | 0.445 0.075 124° | 7,42 | 6,69 | 5,56 · #DDE0D7 |

El mínimo es 7,34 sobre tarjeta, 6,61 sobre fondo y 5,48 en el centro del resplandor. Los tonos sólidos superan 4,5 para texto y 3 para gráficos. Los trazos de fondo y los halos son decorativos. Los iconos, nombres y cantidades mantienen el significado sin depender del color.

## Lectura de las pantallas

En la segunda versión de Inicio, la fila superior reúne terracota, arena y ocre (Entreno, Calorías y Ánimo). Debajo, el lila pasa al índigo y al azul niebla (Estudio, Sueño y Agua). Así se conservan los tonos de cada área sin alternar cálidos y fríos en cada salto. La pista es neutra y el avance lleva el color. El icono mezcla 74 % del tono con 26 % de la tinta del tema hasta cumplir la meta. Al completarla, recupera el color pleno, el aro gana grosor y aparecen el brillo y el check. El mapa y su leyenda se muestran al 65 % de la saturación de base para que destaquen primero los anillos.

La pestaña activa y la acción principal comparten tono. El botón lleno usa tinta #171815 en oscuro y blanca en claro. El secundario lleva superficie neutra y el enlace deja ver el fondo. Agua muestra una meta cumplida con trazo completo, brillo y marca de verificación en Inicio y Nutrición.

La arena identifica las calorías y las acciones de Nutrición. Para evitar que la proteína parezca otro total, propongo cambiar solo su barra de dato a verde mineral (#8DC8AD en oscuro y #32665B en claro). Carbos conserva #93A7AA y #4A6A6F, y grasa conserva #BE9C8E y #8C5A47. Las tres barras de 6 px llevan nombre y gramos. La de calorías mide 9 px y ocupa todo el ancho disponible.

El mapa avanza de nada a completo en cinco pasos. En oscuro usa #353734, #545E53, #748B75, #95B89A y #C1EBC7. En claro usa #EEEFEB, #C9D9C9, #94B299, #588165 y #2C553A. El día elegido se identifica también por el contorno.
