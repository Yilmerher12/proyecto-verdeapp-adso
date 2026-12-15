import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { EsqueletoLista, EstadoVacio } from "@/components/EstadosComunes";
import type { NivelDesempeno } from "@/desempeno/calculos";
import { NIVELES } from "@/desempeno/niveles";
import { formatearFecha } from "@/fechas/formato";
import type { AuditoriaConjunto } from "@/hooks/use-auditorias-semana";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Una fila de auditoría: el tema, la fecha y su calificación (ícono + nombre + color suave).
// ¿Para qué? La usan la pestaña «Semana elegida», la lista del período con pocos datos, el historial completo (pestaña
//           «Todas») y «Mis auditorías» del Reciclador.
// ¿Impacto? El color nunca es la única señal: la calificación lleva su ícono y su nombre. La fila se lee entera.
//           `mostrarConjunto` agrega el nombre del conjunto (el Reciclador atiende varios). Con `alAbrir` la fila es un botón
//           con una flecha y abre el detalle; sin él es solo lectura.
export function FilaAuditoria({
  auditoria,
  mostrarConjunto = false,
  alAbrir,
}: {
  auditoria: AuditoriaConjunto;
  mostrarConjunto?: boolean;
  alAbrir?: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const nivel: NivelDesempeno = auditoria.nivel_desempeno;
  const nombre = t(`desempeno.niveles.${nivel}`);
  const fecha = formatearFecha(auditoria.created_at);
  const detalle = mostrarConjunto ? `${auditoria.nombre_conjunto} · ${fecha}` : fecha;
  return (
    <Pressable
      accessible
      accessibilityRole={alAbrir ? "button" : undefined}
      accessibilityLabel={`${auditoria.tema_educativo}, ${detalle}, ${nombre}`}
      disabled={!alAbrir}
      onPress={alAbrir}
      style={[styles.fila, { borderBottomColor: theme.border }]}
    >
      <View style={styles.texto}>
        <Text style={{ color: theme.text }}>{auditoria.tema_educativo}</Text>
        <Text style={[styles.fecha, { color: theme.textMuted }]}>{detalle}</Text>
      </View>
      <View style={styles.nivel}>
        <View style={[styles.punto, { backgroundColor: theme[NIVELES[nivel].relleno] }]} />
        <SymbolView name={NIVELES[nivel].icono} size={18} tintColor={theme.text} />
        <Text style={{ color: theme.text, fontWeight: "600" }}>{nombre}</Text>
        {alAbrir ? (
          <SymbolView
            name={{ ios: "chevron.right", android: "chevron_right" }}
            size={14}
            tintColor={theme.textMuted}
          />
        ) : null}
      </View>
    </Pressable>
  );
}

// ¿Qué? Las auditorías de una semana (o de un período) con su título y cantidad, en sus tres estados: cargando, con
//       error o vacía, y la lista.
// ¿Para qué? Es `ListaAuditoriasSemana` de la web. Tocar una fila abre el detalle de la auditoría (issue #842); antes no hacía nada.
// ¿Impacto? `auditorias`: `undefined` = cargando, `null` = falló, lista = lista (puede venir vacía).
export function ListaAuditoriasSemana({
  titulo,
  auditorias,
  mensajeVacio,
}: {
  titulo: string;
  auditorias: AuditoriaConjunto[] | null | undefined;
  mensajeVacio: string;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <View accessibilityLabel={titulo} style={styles.bloque}>
      <View style={styles.cabecera}>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {titulo}
        </Text>
        {auditorias && auditorias.length > 0 ? (
          <Text style={[styles.fecha, { color: theme.textMuted }]}>
            {t("desempeno.semana.cantidad", { count: auditorias.length })}
          </Text>
        ) : null}
      </View>
      {auditorias === undefined ? (
        <EsqueletoLista compacto filas={3} />
      ) : auditorias === null ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {t("desempeno.semana.errorCarga")}
        </Text>
      ) : auditorias.length === 0 ? (
        <EstadoVacio titulo={t("desempeno.semana.sinAuditorias")} mensaje={mensajeVacio} />
      ) : (
        auditorias.map((a) => (
          <FilaAuditoria
            key={a.id_auditoria}
            auditoria={a}
            alAbrir={() => router.push({ pathname: "/auditoria", params: { id: a.id_auditoria } })}
          />
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bloque: { gap: 8 },
  cabecera: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 8,
  },
  titulo: { fontSize: 17, fontWeight: "700" },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 56,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  texto: { flex: 1 },
  fecha: { fontSize: 12 },
  nivel: { flexDirection: "row", alignItems: "center", gap: 6 },
  punto: { width: 10, height: 10, borderRadius: 3 },
});
