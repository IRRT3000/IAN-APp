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
import {
  BarraProgreso,
  Boton,
  EncabezadoPantalla,
  EncabezadoSeccion,
  EntradaSuave,
  FilaMetricas,
  Tarjeta,
  Text,
} from './base';

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const formatearEntero = (n) => String(Math.round(Number(n) || 0));
const textoEjercicios = (n) => (n === 1 ? '1 ejercicio' : `${n} ejercicios`);

/**
 * Inicio (Spec 039, rediseño fase 2; contrato en specs/037-rediseno-ui/diseno.md §5).
 * Encabezado con saludo, tarjeta «Hoy» con tres métricas del mismo día, una acción principal,
 * la semana de entrenos y el mes con enlace al año. Sin datos inventados si falta el perfil.
 */
export default function MenuBienvenida({
  fechaHoy,
  totalEjerciciosHoy = 0,
  caloriasHoy = 0,
  minutosEstudioHoy = 0,
  resumenAnual = {},
  perfilUsuario = null,
  entrenamientos,
  recargaDescansos,
  onAlternarDescanso,
  onIrAFitnessTracker,
  onIrANutricion,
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

  const nombreLimpio = String(perfilUsuario?.nombre || '').trim();
  const titulo = nombreLimpio ? `Hola, ${nombreLimpio}` : 'Inicio';
  const subtitulo = fechaEncabezado(fechaHoy);
  const tienePerfil = perfilCompleto(perfilUsuario);
  const metaKcal = Number(meta?.calorias) > 0 ? Number(meta.calorias) : 0;
  const ejercicios = Number(totalEjerciciosHoy) || 0;
  const kcal = Math.round(Number(caloriasHoy) || 0);
  const minutos = Math.round(Number(minutosEstudioHoy) || 0);
  const abrirPerfil = typeof onAbrirEdicionPerfil === 'function' ? onAbrirEdicionPerfil : onAbrirConfiguracion;

  const metricas = [
    {
      clave: 'entreno',
      animar: true,
      etiqueta: 'Entreno',
      valor: String(ejercicios),
      etiquetaAccesible: `Entreno: ${textoEjercicios(ejercicios)}`,
      pie: (
        <BarraProgreso valor={ejercicios} meta={1} etiquetaAccesible="Entreno de hoy" altura={4} style={styles.barra} />
      ),
    },
    {
      clave: 'calorias',
      animar: true,
      etiqueta: 'Calorías',
      valor: formatearEntero(kcal),
      unidad: metaKcal ? `/ ${metaKcal} kcal` : 'kcal',
      cumplida: metaKcal > 0 && kcal >= metaKcal,
      etiquetaAccesible: metaKcal ? `Calorías: ${kcal} / ${metaKcal} kcal` : `Calorías: ${kcal} kcal`,
      pie: metaKcal ? (
        <BarraProgreso valor={kcal} meta={metaKcal} etiquetaAccesible="Calorías frente a la meta" altura={4} color={TOKENS.colors.dato.calorias} style={styles.barra} />
      ) : null,
    },
    {
      clave: 'agua',
      etiqueta: 'Agua',
      valor: formatearCantidadAgua(agua.ml),
      unidad: agua.meta ? `/ ${formatearCantidadAgua(agua.meta)}` : undefined,
      cumplida: Boolean(agua.meta) && agua.ml >= agua.meta,
      etiquetaAccesible: agua.meta
        ? `Agua: ${formatearCantidadAgua(agua.ml)} de ${formatearCantidadAgua(agua.meta)}`
        : `Agua: ${formatearCantidadAgua(agua.ml)}`,
      pie: agua.meta ? (
        <BarraProgreso valor={agua.ml} meta={agua.meta} etiquetaAccesible="Agua frente a la meta" altura={4} color={TOKENS.colors.dato.agua} style={styles.barra} />
      ) : null,
    },
    {
      clave: 'estudio',
      animar: true,
      etiqueta: 'Estudio',
      valor: String(minutos),
      unidad: 'min',
      etiquetaAccesible: `Estudio: ${minutos} min`,
    },
  ];

  const accionPrincipal =
    ejercicios === 0
      ? { texto: 'Empezar entreno', icono: 'activity', onPress: onIrAFitnessTracker }
      : { texto: 'Registrar comida', icono: 'camera', onPress: onIrANutricion };

  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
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

      <EntradaSuave clave="inicio-hoy" indice={0} style={styles.bloque}>
        <Tarjeta>
          <EncabezadoSeccion etiqueta="Hoy" style={styles.encabezadoEnTarjeta} />
          <FilaMetricas items={metricas} columnas={2} />
        </Tarjeta>
      </EntradaSuave>

      <EntradaSuave clave="inicio-accion" indice={1} style={styles.bloque}>
        <Boton
          variante="primario"
          tamano="grande"
          anchoCompleto
          texto={accionPrincipal.texto}
          icono={accionPrincipal.icono}
          onPress={accionPrincipal.onPress}
        />
      </EntradaSuave>

      {!tienePerfil && !meta ? (
        <Tarjeta style={styles.bloque}>
          <Text style={styles.textoPerfil}>Completa tu perfil para calcular tu meta diaria.</Text>
          <Boton variante="secundario" tamano="mediano" icono="user" texto="Completar perfil" onPress={abrirPerfil} />
        </Tarjeta>
      ) : null}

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
          fechaHoy={fechaHoy}
          onClose={() => setFechaSeleccionada(null)}
          onAlternarDescanso={onAlternarDescanso}
          onIrAEntrenos={onIrAFitnessTracker}
          onIrANutricion={onIrANutricion}
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  scrollContent: {
    paddingBottom: TOKENS.layout.bottomBarClearance + TOKENS.spacing.xl, // Spec 038: hueco para la barra de pestañas anclada
  },
  bloque: { marginBottom: TOKENS.layout.cardGap },
  encabezadoEnTarjeta: { minHeight: 0, marginBottom: TOKENS.spacing.ms },
  barra: { marginTop: TOKENS.spacing.sm },
  textoPerfil: {
    ...TOKENS.typography.body,
    color: TOKENS.colors.textSecondary,
    marginBottom: TOKENS.spacing.ms,
  },
  encabezadoMes: { marginTop: TOKENS.spacing.sm },
});
