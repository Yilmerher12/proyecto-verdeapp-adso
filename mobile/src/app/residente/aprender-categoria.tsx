// ¿Qué? Las lecciones de una categoría, con su estado y el botón para seguir donde se quedó.
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ChevronRight, FileText } from "lucide-react-native";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { enlaceDeVideo } from "@/api/youtube";
import { modulosDe, primeraSinVer, progresoDe } from "@/aprender/progreso";
import { BarraDeProgreso } from "@/components/aprender/BarraDeProgreso";
import { Boton } from "@/components/Boton";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { Pantalla } from "@/components/Pantalla";
import { GrupoDeTarjeta, Tarjeta } from "@/components/Tarjeta";
import { Espacios, Radios } from "@/constants/theme";
import { useAprender } from "@/hooks/use-aprender";
import { useTheme } from "@/hooks/use-theme";

export default function AprenderCategoria() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const { nombre = "" } = useLocalSearchParams<{ nombre: string }>();
  const { datos, error, recargar } = useAprender();

  if (!datos) {
    return (
      <Pantalla>
        {error ? (
          <EstadoDeError alReintentar={() => void recargar()} error={error} />
        ) : (
          <EsqueletoLista />
        )}
      </Pantalla>
    );
  }

  const { contenido, categorias, vistos, auditoria } = datos;
  const lecciones = modulosDe(contenido, nombre);
  const progreso = progresoDe(lecciones, vistos);
  const siguiente = primeraSinVer(lecciones, vistos);
  const frase = categorias.find((c) => c.nombre === nombre)?.frase;
  const porRepasar =
    !!auditoria && auditoria.nivel_desempeno !== "BUENA" && auditoria.tema_educativo === nombre;
  const abrir = (id: string) => router.push({ pathname: "/residente/leccion", params: { id } });

  return (
    <Pantalla>
      {lecciones.length === 0 ? (
        <EstadoVacio mensaje="" titulo={t("categoriaEducativa.emptyForCategory")} />
      ) : (
        <ScrollView contentContainerStyle={styles.contenido}>
          <Tarjeta>
            <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
              {nombre}
            </Text>
            {frase ? <Text style={{ color: theme.textMuted }}>{frase}</Text> : null}
            <Text style={[styles.detalle, { color: theme.textMuted }]}>
              {t("categoriaEducativa.lessonCount", { count: lecciones.length })} ·{" "}
              {t("categoriaEducativa.seenCount", { count: progreso.vistos })}
            </Text>
            <BarraDeProgreso total={progreso.total} vistos={progreso.vistos} />
            {siguiente ? (
              <Boton
                alPresionar={() => abrir(siguiente.id_contenido)}
                etiqueta={t(
                  progreso.vistos === 0
                    ? "categoriaEducativa.start"
                    : "categoriaEducativa.continue",
                  { titulo: siguiente.titulo_tema },
                )}
              />
            ) : progreso.total > 0 ? (
              <Text style={[styles.estado, { color: theme.accent }]}>
                {t("categoriaEducativa.complete")}
              </Text>
            ) : null}
          </Tarjeta>
          <GrupoDeTarjeta>
            {lecciones.map((leccion, i) => {
              const id = enlaceDeVideo(leccion.url_video)?.split("v=")[1];
              const estado = porRepasar
                ? { texto: t("catalogoEducativo.toReview"), color: theme.warning }
                : vistos.has(leccion.id_contenido)
                  ? { texto: t("categoriaEducativa.seen"), color: theme.accent }
                  : siguiente?.id_contenido === leccion.id_contenido
                    ? { texto: t("categoriaEducativa.nextHere"), color: theme.accent }
                    : null;
              return (
                <Tarjeta
                  alPresionar={() => abrir(leccion.id_contenido)}
                  estilo={styles.fila}
                  key={leccion.id_contenido}
                >
                  <View style={[styles.miniatura, { backgroundColor: theme.inset }]}>
                    {id ? (
                      <Image
                        contentFit="cover"
                        source={{ uri: `https://img.youtube.com/vi/${id}/mqdefault.jpg` }}
                        style={StyleSheet.absoluteFill}
                      />
                    ) : (
                      <FileText color={theme.textMuted} size={20} />
                    )}
                  </View>
                  <View style={styles.centro}>
                    <Text style={[styles.nombre, { color: theme.text }]}>
                      {i + 1}. {leccion.titulo_tema}
                    </Text>
                    {estado && (
                      <Text style={[styles.detalle, { color: estado.color }]}>{estado.texto}</Text>
                    )}
                  </View>
                  <ChevronRight color={theme.accent} size={20} />
                </Tarjeta>
              );
            })}
          </GrupoDeTarjeta>
        </ScrollView>
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: Espacios.l, gap: Espacios.m },
  titulo: { fontSize: 22, fontWeight: "700" },
  detalle: { fontSize: 13 },
  estado: { fontWeight: "700" },
  fila: { flexDirection: "row", alignItems: "center", gap: Espacios.m },
  miniatura: {
    width: 68,
    height: 46,
    borderRadius: Radios.campo,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  centro: { flex: 1, gap: Espacios.xs },
  nombre: { fontWeight: "600" },
});
