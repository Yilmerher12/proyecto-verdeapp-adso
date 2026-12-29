// ¿Qué? El aviso de la semana y «Tu avance», en una sola tarjeta.
// ¿Para qué? Que el Residente vea qué repasar y cuánto lleva.
// ¿Impacto? El aviso sale de la última auditoría del conjunto; si no se pudo pedir, solo se ve el avance.
import { useRouter } from "expo-router";
import { CircleCheck, Info, TriangleAlert } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { Auditoria, ContenidoEducativo, Repaso } from "@/aprender/api";
import { lunesBogota, progresoDe } from "@/aprender/progreso";
import { resumenDeRepaso } from "@/aprender/repaso";
import { BarraDeProgreso } from "@/components/aprender/BarraDeProgreso";
import { Boton } from "@/components/Boton";
import { Tarjeta } from "@/components/Tarjeta";
import { Espacios, Radios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

const CLAVE_NIVEL = { BUENA: "buena", REGULAR: "regular", DEFICIENTE: "deficiente" } as const;

export function TarjetaAvance({
  auditoria,
  contenido,
  vistos,
  repaso,
}: {
  auditoria: Auditoria | null | undefined;
  contenido: ContenidoEducativo[];
  vistos: Set<string>;
  repaso: Repaso | undefined;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const progreso = progresoDe(contenido, vistos);

  const tema = auditoria?.tema_educativo ?? "";
  const resumen = repaso ? resumenDeRepaso(contenido, repaso, tema) : null;
  const bien = auditoria?.nivel_desempeno === "BUENA" || resumen?.caso === "hecho";
  const Icono = !auditoria ? Info : bien ? CircleCheck : TriangleAlert;
  const tono = !auditoria
    ? { fondo: theme.inset, texto: theme.text }
    : bien
      ? { fondo: theme.exitoSoft, texto: theme.onExitoSoft }
      : { fondo: theme.warningSoft, texto: theme.onWarningSoft };
  const esEstaSemana = !!auditoria && lunesBogota(new Date(auditoria.created_at)) === lunesBogota();

  function titulo() {
    if (resumen?.caso === "hecho") return t("avisoSemana.done");
    if (resumen?.caso === "una")
      return t("avisoSemana.review", { tema: resumen.siguiente?.titulo_tema ?? tema });
    if (resumen?.caso === "varias") return t("avisoSemana.reviewSeveral", { count: resumen.total });
    if (auditoria?.nivel_desempeno === "BUENA")
      return t(esEstaSemana ? "avisoSemana.good" : "avisoSemana.goodBefore");
    return t("avisoSemana.review", { tema });
  }

  function detalle(a: Auditoria) {
    if (resumen?.caso === "hecho")
      return t("avisoSemana.doneDetail", { count: resumen.total, tema });
    const base = t(esEstaSemana ? "avisoSemana.thisWeek" : "avisoSemana.lastAudit", {
      nivel: t(`avisoSemana.niveles.${CLAVE_NIVEL[a.nivel_desempeno]}`).toLowerCase(),
      tema,
    });
    return resumen && resumen.total > 1
      ? `${base} ${t("avisoSemana.soFar", { hechas: resumen.total - resumen.faltan, total: resumen.total })}`
      : base;
  }

  return (
    <Tarjeta>
      {auditoria !== undefined && repaso && (
        <View style={[styles.aviso, { backgroundColor: tono.fondo }]}>
          <View style={styles.fila}>
            <Icono color={tono.texto} size={22} />
            <View style={styles.centro}>
              {auditoria ? (
                <>
                  <Text style={[styles.titulo, { color: tono.texto }]}>{titulo()}</Text>
                  <Text style={[styles.detalle, { color: tono.texto }]}>{detalle(auditoria)}</Text>
                </>
              ) : (
                <Text style={[styles.detalle, { color: tono.texto }]}>
                  {t("avisoSemana.noAudit")}
                </Text>
              )}
            </View>
          </View>
          {auditoria && !bien && resumen?.siguiente && (
            <Boton
              alPresionar={() =>
                router.push({
                  pathname: "/residente/leccion",
                  params: { id: resumen.siguiente!.id_contenido },
                })
              }
              etiqueta={t(
                resumen.caso === "varias" ? "avisoSemana.actionNext" : "avisoSemana.action",
              )}
            />
          )}
        </View>
      )}
      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
        {t("catalogoEducativo.progress.title")}
      </Text>
      <Text style={{ color: theme.textMuted }}>
        {t("catalogoEducativo.progress.count", { vistos: progreso.vistos, total: progreso.total })}
      </Text>
      <BarraDeProgreso total={progreso.total} vistos={progreso.vistos} />
      <Text style={[styles.detalle, { color: theme.textMuted }]}>
        {t("catalogoEducativo.progress.hint")}
      </Text>
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  aviso: { borderRadius: Radios.tarjeta, padding: Espacios.m, gap: Espacios.m },
  fila: { flexDirection: "row", gap: Espacios.s },
  centro: { flex: 1, gap: Espacios.xs },
  titulo: { fontSize: 16, fontWeight: "700" },
  detalle: { fontSize: 13 },
});
