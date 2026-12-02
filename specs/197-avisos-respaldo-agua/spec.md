# Spec 197: Exportar lo confirma y el agua de Inicio se puede deshacer

Origen: ronda 5 (Lucía). En la web, Exportar no decía nada en pantalla. Sumar agua desde Inicio no se podía deshacer.

## Criterios
- CA-1: en la web, al exportar sale la confirmación «Respaldo descargado: <nombre del archivo>». En nativo nada cambia, porque la hoja de compartir ya confirma.
- CA-2: al sumar agua desde Inicio (Siguiente acción, consejo del día u hoja Registrar), el aviso de App dice «Sumaste 250 ml · Deshacer», con la misma duración que los demás «Deshacer» (5 s, o 15 s con lector de pantalla). Deshacer resta lo que se sumó, pasando por el candado compartido, actualiza el anillo y anuncia «Quitaste 250 ml».
- CA-3: dentro de la hoja Registrar, junto a «Sumaste 250 ml» hay un botón «Deshacer» que hace lo mismo y borra ese texto.
- CA-4: si se sumó 0 (tope de 10 L) no se ofrece deshacer. La tarjeta de agua de Nutrición (que ya tiene «−») no cambia.
