/**
 * Tarjeta «Consejo del día» de Inicio (Spec 079, RF-1 y RF-6). Sin consejo no se pinta.
 * El texto del botón lo pone la app según la acción; el agua suma aquí con `useSumarVaso`.
 * Spec 155: con `cargando` (y sin consejo aún) muestra el esqueleto solo si la carga pasa de 400 ms (antes no pinta
 * nada) y entonces anuncia «Preparando tu consejo»; al llegar, «Consejo listo» y entrada por partes, solo si el
 * esqueleto llegó a verse. El consejo ya guardado del día llega antes: en cada visita a Inicio aparece de una vez.
 * Spec 270: sin botón si repite el de la siguiente acción (`accionVecina`).
 */
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Boton, BotonIA, EncabezadoSeccion, Esqueleto, ParteEntrada, Tarjeta, Text } from '../base';
import { anunciar } from '../../utils/accesibilidad';
import { TOKENS } from '../../theme/tokens';
import { ACCIONES_CONSEJO } from '../../utils/consejoDiario';
import { useSumarVaso } from '../../utils/useSumarVaso';

export const ESPERA_ANUNCIO_CONSEJO = 400;

export default function TarjetaConsejoDelDia({
  consejo,
  cargando = false,
  sinConexion = false,
  fechaHoy,
  onAguaSumada,
  manejadores = {},
  accionVecina = null,
}) {
  const { sumarVaso, guardando } = useSumarVaso(fechaHoy, onAguaSumada);
  // Spec 155 (CA-2): el esqueleto solo aparece si la carga pasa de 400 ms, y solo el consejo que llega después de
  // verse el esqueleto entra por partes (se queda en true para esa llegada).
  const [vioCarga, setVioCarga] = useState(false);
  const anuncioRef = useRef(false);
  const esperando = cargando && !consejo;
  useEffect(() => {
    if (!esperando) return undefined;
    const t = setTimeout(() => {
      setVioCarga(true);
      anuncioRef.current = true;
      anunciar('Preparando tu consejo');
    }, ESPERA_ANUNCIO_CONSEJO);
    return () => clearTimeout(t);
  }, [esperando]);
  useEffect(() => {
    if (!consejo || !anuncioRef.current) return;
    anuncioRef.current = false;
    anunciar('Consejo listo');
  }, [consejo]);

  if (esperando) {
    if (!vioCarga) return null;
    return (
      <Tarjeta>
        <View aria-busy testID="consejo-del-dia-cargando">
          <EncabezadoSeccion etiqueta="Consejo del día" style={styles.encabezado} />
          <Esqueleto forma="consejo" />
        </View>
      </Tarjeta>
    );
  }
  // Spec 263 (CA-10): sin red se dice en vez de desaparecer.
  if (sinConexion) {
    return (
      <Tarjeta>
        <EncabezadoSeccion etiqueta="Consejo del día" style={styles.encabezado} />
        <Text style={styles.texto}>Sin conexión: el consejo llegará cuando vuelvas a tener internet</Text>
      </Tarjeta>
    );
  }
  if (!consejo) return null;

  // Spec 263 (CA-8): un consejo de descanso nunca lleva «Empezar ejercicio».
  const accion =
    consejo.area === 'descanso' && consejo.accion === 'entreno' ? null : ACCIONES_CONSEJO[consejo.accion];
  const alPulsar = consejo.accion === 'agua' ? sumarVaso : manejadores[consejo.accion];

  return (
    <Tarjeta>
      <View accessible accessibilityRole="summary" accessibilityLabel={`Consejo del día. ${consejo.titulo}. ${consejo.consejo}`} testID="consejo-del-dia">
        <EncabezadoSeccion etiqueta="Consejo del día" style={styles.encabezado} />
        <ParteEntrada indice={0} animar={vioCarga}>
          <Text style={styles.titulo}>{consejo.titulo}</Text>
        </ParteEntrada>
        <ParteEntrada indice={1} animar={vioCarga}>
          <Text style={styles.texto}>{consejo.consejo}</Text>
        </ParteEntrada>
      </View>
      {accion && accion.texto !== accionVecina && typeof alPulsar === 'function' ? (
        <Boton
          variante="secundario"
          tamano="mediano"
          anchoCompleto
          icono={accion.icono}
          texto={accion.texto}
          etiqueta={accion.etiqueta ?? accion.texto}
          deshabilitado={consejo.accion === 'agua' && guardando}
          onPress={alPulsar}
        />
      ) : null}
    </Tarjeta>
  );
}

/**
 * Spec 115 (B2): sin clave, Inicio muestra esta tarjeta compacta con el botón de IA apagado (no hay consejo local
 * inventado). Con clave, el consejo sigue siendo automático (una llamada al día) y esta tarjeta no sale.
 */
export function TarjetaConsejoSinClave({ onIrAConfiguracion }) {
  return (
    <Tarjeta>
      <EncabezadoSeccion etiqueta="Consejo del día" style={styles.encabezado} />
      <BotonIA
        texto="Consejo del día con IA"
        etiquetaAccesible="Consejo del día con IA"
        variante="secundario"
        disponible={false}
        onIrAConfiguracion={onIrAConfiguracion}
        testID="boton-consejo-ia"
      />
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  encabezado: { minHeight: 0, marginBottom: TOKENS.spacing.sm },
  titulo: { ...TOKENS.typography.headline, color: TOKENS.colors.textPrimary, marginBottom: TOKENS.spacing.xs },
  texto: { ...TOKENS.typography.body, color: TOKENS.colors.textSecondary, marginBottom: TOKENS.spacing.ms },
});
