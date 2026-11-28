import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import DaySummaryModal from './heatmap/DaySummaryModal';
import MonthBlock from './heatmap/MonthBlock';
import { TOKENS } from '../theme/tokens';
import TarjetaMotivacion from './TarjetaMotivacion';
import { useMotivacionEntrenos } from '../utils/useMotivacionEntrenos';
import { useMetaNutricionActiva, perfilCompleto } from '../utils/useMetaNutricionActiva';
import { useAguaHoy } from '../utils/useAguaHoy';
import { formatearCantidadAgua } from './nutricion/TarjetaAgua';
import { fechaEncabezado } from '../utils/etiquetasFecha';
import { EncabezadoPantalla, EncabezadoSeccion, EntradaSuave } from './base';
import AnillosDelDia from './inicio/AnillosDelDia';
import TarjetaSiguienteAccion from './inicio/TarjetaSiguienteAccion';
import BotonRegistrar, { TAMANO_BOTON_REGISTRAR } from './inicio/BotonRegistrar';
import HojaRegistro from './inicio/HojaRegistro';
import { siguienteAccion } from '../utils/siguienteAccion';

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const textoEjercicios = (n) => (n === 1 ? '1 ejercicio' : `${n} ejercicios`);
/** Meta de estudio por defecto del anillo (Spec 076): no hay meta configurable todavía. */
export const META_ESTUDIO_MIN = 60;

/**
 * Inicio (Spec 076, Q4 del dueño): saludo, anillos del día tocables (cada uno lleva a su área),
 * «Siguiente acción», la semana y la racha, y el mes al final. Sin metas inventadas si falta el perfil.
 */
export default function MenuBienvenida({
  fechaHoy,
  totalEjerciciosHoy = 0,
  caloriasHoy = 0,
  proteinasHoy = 0,
  minutosEstudioHoy = 0,
  resumenAnual = {},
  contextoHabitos = null,
  perfilUsuario = null,
  entrenamientos,
  recargaDescansos,
  onAlternarDescanso,
  onIrAFitnessTracker,
  onIrANutricion,
  onIrAEstudio,
  onRegistrar,
  onIrAHeatmap,
  onAbrirConfiguracion,
  onAbrirEdicionPerfil,
}) {
  // Spec 034: racha de entrenos y semana frente a la meta.
  const motivacion = useMotivacionEntrenos({ entrenamientos, fechaHoy, recarga: recargaDescansos });
  const meta = useMetaNutricionActiva(perfilUsuario);
  // Spec 073: el agua de hoy y su meta (automática según el perfil o propia).
  const agua = useAguaHoy(perfilUsuario, fechaHoy);
  // Mes y año de fechaHoy (YYYY-MM-DD local), no de new Date(): así coinciden con el resto de la pantalla.
  const [anioHoy, mesHoy] = String(fechaHoy || '').split('-').map(Number);
  const anioActual = Number.isInteger(anioHoy) ? anioHoy : new Date().getFullYear();
  const mesActualIndex = Number.isInteger(mesHoy) && mesHoy >= 1 && mesHoy <= 12 ? mesHoy - 1 : new Date().getMonth();
  const [fechaSeleccionada, setFechaSeleccionada] = useState(null);
  const [hojaRegistroVisible, setHojaRegistroVisible] = useState(false);

  const nombreLimpio = String(perfilUsuario?.nombre || '').trim();
  const titulo = nombreLimpio ? `Hola, ${nombreLimpio}` : 'Inicio';
  const subtitulo = fechaEncabezado(fechaHoy);
  const tienePerfil = perfilCompleto(perfilUsuario);
  const metaKcal = Number(meta?.calorias) > 0 ? Number(meta.calorias) : 0;
  const ejercicios = Number(totalEjerciciosHoy) || 0;
  const kcal = Math.round(Number(caloriasHoy) || 0);
  const minutos = Math.round(Number(minutosEstudioHoy) || 0);
  const abrirPerfil = typeof onAbrirEdicionPerfil === 'function' ? onAbrirEdicionPerfil : onAbrirConfiguracion;

  const metaProteinas = Number(meta?.proteinas) > 0 ? Number(meta.proteinas) : 0;

  const anillos = [
    {
      clave: 'entreno',
      etiqueta: 'Entreno',
      icono: 'activity',
      valor: ejercicios,
      meta: 1,
      cifra: ejercicios,
      etiquetaAccesible: `Entreno: ${textoEjercicios(ejercicios)}. Abrir Entrenos`,
      onPress: onIrAFitnessTracker,
    },
    {
      clave: 'calorias',
      etiqueta: 'Calorías',
      icono: 'zap',
      valor: kcal,
      meta: metaKcal,
      color: TOKENS.colors.dato.calorias,
      cifra: kcal,
      etiquetaAccesible: metaKcal
        ? `Calorías: ${kcal} de ${metaKcal} kilocalorías. Abrir Nutrición`
        : `Calorías: ${kcal} kilocalorías. Abrir Nutrición`,
      onPress: onIrANutricion,
    },
    {
      clave: 'agua',
      etiqueta: 'Agua',
      icono: 'droplet',
      valor: agua.ml,
      meta: agua.meta ?? 0,
      color: TOKENS.colors.dato.agua,
      cifra: formatearCantidadAgua(agua.ml),
      etiquetaAccesible: agua.meta
        ? `Agua: ${formatearCantidadAgua(agua.ml)} de ${formatearCantidadAgua(agua.meta)}. Abrir Nutrición`
        : `Agua: ${formatearCantidadAgua(agua.ml)}. Abrir Nutrición`,
      onPress: onIrANutricion,
    },
    {
      clave: 'estudio',
      etiqueta: 'Estudio',
      icono: 'book-open',
      valor: minutos,
      meta: META_ESTUDIO_MIN,
      cifra: minutos,
      formato: (n) => `${n} min`,
      etiquetaAccesible: `Estudio: ${minutos} de ${META_ESTUDIO_MIN} minutos. Abrir Estudio`,
      onPress: onIrAEstudio,
    },
  ];

  const sugerencia = siguienteAccion(
    {
      perfilCompleto: tienePerfil,
      hayMeta: Boolean(meta),
      ejerciciosHoy: ejercicios,
      diasEntrenadosSemana: motivacion.semana?.diasEntrenados ?? 0,
      metaSemanal: motivacion.meta,
      proteinas: Math.round(Number(proteinasHoy) || 0),
      metaProteinas,
      aguaMl: agua.ml,
      metaAgua: agua.meta,
    },
    new Date().getHours()
  );

  const puedeRegistrar = typeof onRegistrar === 'function';

  return (
    <View style={styles.raiz}>
    <ScrollView style={styles.scrollView} contentContainerStyle={[styles.scrollContent, puedeRegistrar && styles.huecoBotonRegistrar]} showsVerticalScrollIndicator={false}>
      <EncabezadoPantalla
        grande
        sinInsetSuperior
        titulo={titulo}
        subtitulo={subtitulo}
        accion={
          typeof onAbrirConfiguracion === 'function'
            ? { icono: 'settings', etiqueta: 'Abrir configuración', onPress: onAbrirConfiguracion }
            : undefined
        }
      />

      <EntradaSuave clave="inicio-anillos" indice={0} style={styles.bloque}>
        <AnillosDelDia anillos={anillos} />
      </EntradaSuave>

      <EntradaSuave clave="inicio-accion" indice={1} style={styles.bloque}>
        {/* Sin la meta semanal cargada no se decide (evita mostrar «Vas al día» un instante). */}
        {motivacion.cargado ? (
        <TarjetaSiguienteAccion
          sugerencia={sugerencia}
          fechaHoy={fechaHoy}
          onAguaSumada={agua.fijarMl}
          manejadores={{
            perfil: abrirPerfil,
            entreno: onIrAFitnessTracker,
            comida: onIrANutricion,
            semana: onIrAHeatmap,
          }}
        />
        ) : null}
      </EntradaSuave>

      <EntradaSuave clave="inicio-semana" indice={2}>
        <TarjetaMotivacion {...motivacion} />
      </EntradaSuave>

      <EncabezadoSeccion
        etiqueta={`${MESES[mesActualIndex]} ${anioActual}`}
        accion={typeof onIrAHeatmap === 'function' ? { texto: 'Ver año', etiqueta: 'Ver el año completo', onPress: onIrAHeatmap } : undefined}
        style={styles.encabezadoMes}
      />
      {/* MonthBlock ya dibuja su propia caja: no va dentro de otra tarjeta. */}
      <View>
        <MonthBlock
          year={anioActual}
          monthIndex={mesActualIndex}
          resumenAnual={resumenAnual}
          fechaHoy={fechaHoy}
          onSelectDay={setFechaSeleccionada}
          anchoCompleto={true}
          tamanoGrande={true}
          mostrarTitulo={false}
        />
      </View>

      {/* Modal de desglose del día al tocar una celda */}
      {fechaSeleccionada ? (
        <DaySummaryModal
          visible={Boolean(fechaSeleccionada)}
          fechaStr={fechaSeleccionada}
          resumen={resumenAnual[fechaSeleccionada] || null}
          contextoHabitos={contextoHabitos}
          fechaHoy={fechaHoy}
          onClose={() => setFechaSeleccionada(null)}
          onAlternarDescanso={onAlternarDescanso}
          onIrAEntrenos={onIrAFitnessTracker}
          onIrANutricion={onIrANutricion}
        />
      ) : null}
    </ScrollView>

    {/* Spec 078: botón «+» y su hoja de registro rápido. */}
    {puedeRegistrar ? <BotonRegistrar onPress={() => setHojaRegistroVisible(true)} /> : null}
    {puedeRegistrar ? (
      <HojaRegistro
        visible={hojaRegistroVisible}
        fechaHoy={fechaHoy}
        aguaMl={agua.ml}
        metaAgua={agua.meta}
        onAguaSumada={agua.fijarMl}
        onCerrar={() => setHojaRegistroVisible(false)}
        onElegir={(tipo) => {
          setHojaRegistroVisible(false);
          onRegistrar(tipo);
        }}
      />
    ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1 },
  scrollView: { flex: 1 },
  // Spec 078: el botón «+» flota sobre el final del scroll; este hueco evita que tape el mes.
  huecoBotonRegistrar: {
    paddingBottom: TOKENS.layout.bottomBarClearance + TOKENS.spacing.xl + TAMANO_BOTON_REGISTRAR + TOKENS.spacing.md,
  },
  scrollContent: {
    paddingBottom: TOKENS.layout.bottomBarClearance + TOKENS.spacing.xl, // Spec 038: hueco para la barra de pestañas anclada
  },
  bloque: { marginBottom: TOKENS.layout.cardGap },
  encabezadoMes: { marginTop: TOKENS.spacing.sm },
});
