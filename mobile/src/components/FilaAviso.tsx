import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import {
  Bell,
  Building2,
  CircleCheck,
  CircleX,
  Newspaper,
  Trash2,
  Truck,
  type LucideIcon,
} from "lucide-react-native";

import type { components } from "@/api/esquema-api";
import { CirculoIcono } from "@/components/CirculoIcono";
import { Espacios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { tiempoRelativo } from "@/notificaciones/tiempo";

type Aviso = components["schemas"]["NotificacionResponse"];
// ¿Qué? De dónde viene el aviso, dicho con color: SHUT lleno (amarillo), SHUT disponible (verde), reciclador (azul),
//       VerdeApp (morado) y solicitud rechazada (rojo).
type Tono = "aviso" | "exito" | "info" | "morado" | "error";

// ¿Qué? El ícono, el color y la clave del título de cada tipo que puede llegar a los avisos de un conjunto.
// ¿Impacto? Los tipos los escribe el backend. Uno que no esté aquí sale con la campana y el título «Aviso»: nunca se oculta.
const TIPOS: Record<string, { icono: LucideIcon; tono: Tono; titulo: string }> = {
  SHUT_LLENO: { icono: Trash2, tono: "aviso", titulo: "shutLleno" },
  SHUT_LIBRE: { icono: CircleCheck, tono: "exito", titulo: "shutLibre" },
  LLEGADA_RECICLADOR: { icono: Truck, tono: "info", titulo: "llegada" },
  FINALIZACION_RECICLADOR: { icono: Truck, tono: "info", titulo: "retiro" },
  NOVEDAD_NUEVA: { icono: Newspaper, tono: "morado", titulo: "novedad" },
  NOVEDAD_ACTUALIZADA: { icono: Newspaper, tono: "morado", titulo: "novedad" },
  CONJUNTO_ASIGNADO: { icono: Building2, tono: "morado", titulo: "asignado" },
  DESVINCULACION_RECHAZADA: { icono: CircleX, tono: "error", titulo: "rechazada" },
};
const OTRO = { icono: Bell, tono: "info" as Tono, titulo: "otro" };

// ¿Qué? Un aviso de un conjunto: ícono a la izquierda y, al lado, el título con el tiempo y debajo el mensaje.
// ¿Para qué? El mismo orden de las tarjetas de comunicados y novedades: antes iba una etiqueta «Reporte» suelta arriba, que
//           salía igual para un SHUT lleno que para la llegada del reciclador, y el nombre del conjunto repetido.
// ¿Impacto? Sin leer lleva un punto y el mensaje en negrita; el lector de pantalla dice «Nueva» o «Leída».
export function FilaAviso({ aviso, alTocar }: { aviso: Aviso; alTocar: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const tipo = TIPOS[aviso.tipo] ?? OTRO;
  const color = {
    aviso: { fondo: theme.warningSoft, texto: theme.onWarningSoft },
    exito: { fondo: theme.exitoSoft, texto: theme.onExitoSoft },
    info: { fondo: theme.infoSoft, texto: theme.info },
    morado: { fondo: theme.moradoSoft, texto: theme.morado },
    error: { fondo: theme.errorSoft, texto: theme.error },
  }[tipo.tono];
  const titulo = t(`adminConjunto.avisos.titulos.${tipo.titulo}`);
  const tiempo = tiempoRelativo(aviso.created_at, t);

  return (
    <Pressable
      accessibilityHint={aviso.leida ? undefined : t("notificaciones.pistaMarcarLeida")}
      accessibilityLabel={`${aviso.leida ? t("notificaciones.leida") : t("notificaciones.nueva")}. ${titulo}. ${aviso.mensaje}. ${tiempo}`}
      accessibilityRole="button"
      onPress={alTocar}
      style={[styles.fila, { borderTopColor: theme.border }]}
    >
      <CirculoIcono icono={tipo.icono} fondo={color.fondo} color={color.texto} />
      <View style={styles.contenido}>
        <View style={styles.cabecera}>
          <Text style={[styles.titulo, { color: color.texto }]}>{titulo}</Text>
          <View style={styles.cuando}>
            {aviso.leida ? null : (
              <View style={[styles.punto, { backgroundColor: theme.accent }]} />
            )}
            <Text style={[styles.tiempo, { color: theme.textMuted }]}>{tiempo}</Text>
          </View>
        </View>
        <Text style={[{ color: theme.text }, !aviso.leida && styles.nuevo]}>{aviso.mensaje}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: "row",
    gap: Espacios.m,
    padding: Espacios.l,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  contenido: { flex: 1, gap: Espacios.xs },
  cabecera: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: Espacios.s,
  },
  titulo: { fontSize: 13, fontWeight: "700", flexShrink: 1 },
  cuando: { flexDirection: "row", alignItems: "center", gap: 6 },
  punto: { width: 8, height: 8, borderRadius: 4 },
  tiempo: { fontSize: 12 },
  nuevo: { fontWeight: "700" },
});
