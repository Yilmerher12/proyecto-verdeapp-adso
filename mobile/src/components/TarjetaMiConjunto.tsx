import { StyleSheet, Text, View, Pressable } from "react-native";
import { useTranslation } from "react-i18next";

import { Chip, type TonoChip } from "@/components/Chip";
import { EsqueletoLista } from "@/components/EstadosComunes";
import { IconoNivel } from "@/components/IconoNivel";
import { Tarjeta } from "@/components/Tarjeta";
import type { NivelDesempeno } from "@/desempeno/calculos";
import { SEMANAS_DEL_RESUMEN, type ResumenConjunto } from "@/hooks/use-resumen-conjunto";
import { useTheme } from "@/hooks/use-theme";
import { ChevronRight } from "lucide-react-native";

const TONOS: Record<NivelDesempeno, TonoChip> = {
  BUENA: "exito",
  REGULAR: "aviso",
  DEFICIENTE: "peligro",
};

const TAMANO_PUNTO = 28;

// ¿Qué? Tarjeta de desempeño del Inicio del Residente: nombre del conjunto, «9 de 12 Bueno», el nivel de la última
//       auditoría, un punto por cada una de las últimas 8 semanas y el tema a reforzar. Toda la tarjeta abre Desempeño.
// ¿Para qué? Ver de un vistazo cómo va el conjunto (rediseño #847, sección 10, issue #887).
// ¿Impacto? Cada punto lleva la carita de su nivel además del color; una semana sin auditorías es gris con «–». El lector
//           de pantalla lee la tarjeta entera, semana por semana. Sin auditorías en el período no hay puntos, solo el
//           mensaje. Si falló cargar y no hay datos, pide «Reintentar» en vez de abrir Desempeño.
export function TarjetaMiConjunto({
  nombreConjunto,
  resumen,
  cargando,
  error,
  alAbrir,
  alReintentar,
}: {
  nombreConjunto: string | null;
  resumen: ResumenConjunto | null;
  cargando: boolean;
  error: boolean;
  alAbrir: () => void;
  alReintentar: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const titulo = nombreConjunto ?? t("inicioResidente.conjunto.titulo");

  if (error && !resumen) {
    return (
      <Tarjeta estilo={styles.tarjeta}>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {titulo}
        </Text>
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {t("inicioResidente.conjunto.errorDeCarga")}
        </Text>
        <Pressable accessibilityRole="button" onPress={alReintentar} style={styles.reintentar}>
          <Text style={{ color: theme.link, fontWeight: "700" }}>{t("estados.reintentar")}</Text>
        </Pressable>
      </Tarjeta>
    );
  }

  if (cargando && !resumen) return <EsqueletoLista filas={1} sinMargen />;

  const periodo = t("inicioResidente.conjunto.periodo", { semanas: SEMANAS_DEL_RESUMEN });
  const hayAuditorias = !!resumen && resumen.total > 0;
  const nombreNivel = (nivel: NivelDesempeno) => t(`desempeno.niveles.${nivel}`);
  const buenas = hayAuditorias
    ? t("inicioResidente.conjunto.buenas", { buenas: resumen.buenas, total: resumen.total })
    : t("inicioResidente.conjunto.sinAuditorias");
  const ultima =
    hayAuditorias && resumen.ultima
      ? t("inicioResidente.conjunto.ultima", { nivel: nombreNivel(resumen.ultima) })
      : null;
  const tema =
    hayAuditorias && resumen.temaAReforzar
      ? t("inicioResidente.conjunto.temaAReforzar", { tema: resumen.temaAReforzar })
      : null;
  const puntos = hayAuditorias
    ? t("inicioResidente.conjunto.puntos", {
        niveles: resumen.semanas
          .map((s) =>
            s.nivel ? nombreNivel(s.nivel) : t("inicioResidente.conjunto.sinAuditoriasSemana"),
          )
          .join(", "),
      })
    : null;

  return (
    <Tarjeta
      accesibilidad={[titulo, periodo, buenas, ultima, puntos, tema].filter(Boolean).join(". ")}
      alPresionar={alAbrir}
      estilo={styles.tarjeta}
      pista={t("inicioResidente.conjunto.pistaAbrir")}
    >
      <View style={styles.cabecera}>
        <View style={styles.flexible}>
          <Text style={[styles.titulo, { color: theme.text }]}>{titulo}</Text>
          <Text style={{ color: theme.textMuted }}>{periodo}</Text>
        </View>
        <ChevronRight size={18} color={theme.textMuted} />
      </View>
      {!hayAuditorias ? (
        <Text style={{ color: theme.textMuted }}>{buenas}</Text>
      ) : (
        <>
          <View style={styles.fila}>
            <Text style={[styles.cifra, { color: theme.text }]}>{buenas}</Text>
            {resumen.ultima && ultima && <Chip texto={ultima} tono={TONOS[resumen.ultima]} />}
          </View>
          <View style={styles.puntos}>
            {resumen.semanas.map((s) =>
              s.nivel ? (
                <IconoNivel key={s.lunes} nivel={s.nivel} tamano={TAMANO_PUNTO} />
              ) : (
                <View key={s.lunes} style={[styles.sinDatos, { backgroundColor: theme.inset }]}>
                  <Text style={{ color: theme.textMuted }}>–</Text>
                </View>
              ),
            )}
          </View>
          {tema && <Text style={{ color: theme.text }}>{tema}</Text>}
        </>
      )}
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  tarjeta: { padding: 16, gap: 10, minHeight: 48 },
  cabecera: { flexDirection: "row", alignItems: "center", gap: 8 },
  flexible: { flex: 1 },
  titulo: { fontSize: 18, fontWeight: "700" },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    flexWrap: "wrap",
  },
  cifra: { fontSize: 20, fontWeight: "700" },
  puntos: { flexDirection: "row", justifyContent: "space-between" },
  sinDatos: {
    width: TAMANO_PUNTO,
    height: TAMANO_PUNTO,
    borderRadius: TAMANO_PUNTO / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  reintentar: { minHeight: 44, justifyContent: "center" },
});
