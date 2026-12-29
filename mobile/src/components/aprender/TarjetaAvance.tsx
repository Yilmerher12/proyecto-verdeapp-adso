// ¿Qué? El aviso de la semana y «Tu avance», en una sola tarjeta.
// ¿Para qué? Que el Residente vea qué repasar y cuánto lleva.
// ¿Impacto? El aviso sale de la última auditoría del conjunto; si no se pudo pedir, solo se ve el avance.
import { useRouter } from "expo-router";
import { CircleCheck, Info, TriangleAlert } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { Auditoria, ContenidoEducativo } from "@/aprender/api";
import { lunesBogota, modulosDe, primeraSinVer, progresoDe } from "@/aprender/progreso";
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
}: {
  auditoria: Auditoria | null | undefined;
  contenido: ContenidoEducativo[];
  vistos: Set<string>;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const progreso = progresoDe(contenido, vistos);

  const bien = auditoria?.nivel_desempeno === "BUENA";
  const tema = auditoria?.tema_educativo ?? "";
  const lecciones = modulosDe(contenido, tema);
  const Icono = !auditoria ? Info : bien ? CircleCheck : TriangleAlert;
  const tono = !auditoria
    ? { fondo: theme.inset, texto: theme.text }
    : bien
      ? { fondo: theme.exitoSoft, texto: theme.onExitoSoft }
      : { fondo: theme.warningSoft, texto: theme.onWarningSoft };
  const esEstaSemana = !!auditoria && lunesBogota(new Date(auditoria.created_at)) === lunesBogota();

  function repasar() {
    const siguiente = primeraSinVer(lecciones, vistos);
    router.push(
      siguiente
        ? { pathname: "/residente/leccion", params: { id: siguiente.id_contenido } }
        : { pathname: "/residente/aprender-categoria", params: { nombre: tema } },
    );
  }

  return (
    <Tarjeta>
      {auditoria !== undefined && (
        <View style={[styles.aviso, { backgroundColor: tono.fondo }]}>
          <View style={styles.fila}>
            <Icono color={tono.texto} size={22} />
            <View style={styles.centro}>
              {auditoria ? (
                <>
                  <Text style={[styles.titulo, { color: tono.texto }]}>
                    {bien
                      ? t(esEstaSemana ? "avisoSemana.good" : "avisoSemana.goodBefore")
                      : t("avisoSemana.review", { tema })}
                  </Text>
                  <Text style={[styles.detalle, { color: tono.texto }]}>
                    {t(esEstaSemana ? "avisoSemana.thisWeek" : "avisoSemana.lastAudit", {
                      nivel: t(
                        `avisoSemana.niveles.${CLAVE_NIVEL[auditoria.nivel_desempeno]}`,
                      ).toLowerCase(),
                      tema,
                    })}
                  </Text>
                </>
              ) : (
                <Text style={[styles.detalle, { color: tono.texto }]}>
                  {t("avisoSemana.noAudit")}
                </Text>
              )}
            </View>
          </View>
          {auditoria && !bien && lecciones.length > 0 && (
            <Boton alPresionar={repasar} etiqueta={t("avisoSemana.action")} />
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
