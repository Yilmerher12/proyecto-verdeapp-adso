// ¿Qué? Una lección: video, «En resumen», explicación plegable, «Siguiente» y el botón del quiz.
// ¿Para qué? Estudiar y pasar al quiz; «Hacer el quiz» queda fijo abajo, a la mano del pulgar.
// ¿Impacto? Con `?tema=` (venir del resultado del quiz) abre la explicación y baja hasta esa parte.
import { Image } from "expo-image";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { ChevronDown, ChevronRight, ChevronUp, ExternalLink } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type ScrollViewInstance,
} from "react-native";
import { useTranslation } from "react-i18next";

import { urlDeArchivo } from "@/api/archivos";
import { partesDeLeccion } from "@/aprender/partes";
import { modulosDe } from "@/aprender/progreso";
import { abrirEnlaceDeLeccion, TextoMarkdown } from "@/components/aprender/TextoMarkdown";
import { VideoYoutube } from "@/components/aprender/VideoYoutube";
import { Boton } from "@/components/Boton";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { Fila } from "@/components/Fila";
import { Pantalla } from "@/components/Pantalla";
import { Tarjeta } from "@/components/Tarjeta";
import { Espacios, Medidas, Radios } from "@/constants/theme";
import { useAprender } from "@/hooks/use-aprender";
import { useTheme } from "@/hooks/use-theme";

export default function Leccion() {
  const { id = "", tema } = useLocalSearchParams<{ id: string; tema?: string }>();
  // La clave reinicia «plegado» y el desplazamiento al pasar a otra lección.
  return <Contenido id={id} key={`${id}-${tema ?? ""}`} tema={tema} />;
}

function Contenido({ id, tema }: { id: string; tema?: string }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const navigation = useNavigation();
  const { datos, error, recargar } = useAprender();
  const [abierta, setAbierta] = useState(!!tema);
  const scroll = useRef<ScrollViewInstance>(null);
  // La parte que se quiere mostrar está dentro de la tarjeta: se suman las dos posiciones cuando ya se conocen.
  const tarjetaY = useRef<number | null>(null);
  const parteY = useRef<number | null>(null);
  function bajarALaParte() {
    if (tarjetaY.current === null || parteY.current === null) return;
    scroll.current?.scrollTo({ y: tarjetaY.current + parteY.current });
  }
  function alMedirTarjeta(e: LayoutChangeEvent) {
    tarjetaY.current = e.nativeEvent.layout.y;
    bajarALaParte();
  }
  function alMedirParte(e: LayoutChangeEvent) {
    parteY.current = e.nativeEvent.layout.y;
    bajarALaParte();
  }

  const leccion = datos?.contenido.find((c) => c.id_contenido === id);
  const vecinas = leccion ? modulosDe(datos!.contenido, leccion.modulo_categoria) : [];
  const posicion = vecinas.findIndex((m) => m.id_contenido === id);
  const siguiente = posicion >= 0 ? vecinas[posicion + 1] : undefined;

  useEffect(() => {
    if (posicion >= 0) {
      navigation.setOptions({
        title: t("leccionEducativa.title", { n: posicion + 1, total: vecinas.length }),
      });
    }
  }, [navigation, posicion, vecinas.length, t]);

  if (!datos || !leccion) {
    return (
      <Pantalla>
        {datos ? (
          <EstadoVacio mensaje="" titulo={t("leccionEducativa.unavailable")} />
        ) : error ? (
          <EstadoDeError alReintentar={() => void recargar()} error={error} />
        ) : (
          <EsqueletoLista />
        )}
      </Pantalla>
    );
  }

  const { introduccion, secciones, cierre, fuente } = partesDeLeccion(leccion.cuerpo_texto);
  const conVideo = !!leccion.url_video;
  const mostrarTexto = !conVideo || abierta;
  const Flecha = abierta ? ChevronUp : ChevronDown;

  return (
    <Pantalla>
      <ScrollView contentContainerStyle={styles.contenido} ref={scroll}>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {leccion.titulo_tema}
        </Text>
        {leccion.url_video && <VideoYoutube titulo={leccion.titulo_tema} url={leccion.url_video} />}
        {leccion.resumen.length > 0 && (
          <Tarjeta>
            <Text accessibilityRole="header" style={[styles.subtitulo, { color: theme.text }]}>
              {t("leccionMuro.summary")}
            </Text>
            {leccion.resumen.map((punto) => (
              <Text key={punto} style={[styles.punto, { color: theme.text }]}>
                • {punto}
              </Text>
            ))}
          </Tarjeta>
        )}
        <View
          style={[styles.explicacion, { backgroundColor: theme.card }]}
          onLayout={alMedirTarjeta}
        >
          {conVideo ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: abierta }}
              onPress={() => setAbierta((a) => !a)}
              style={styles.encabezado}
            >
              <Text style={[styles.subtitulo, styles.centro, { color: theme.text }]}>
                {t("leccionMuro.fullText")}
              </Text>
              <Flecha color={theme.accent} size={20} />
            </Pressable>
          ) : (
            <View style={styles.encabezado}>
              <Text accessibilityRole="header" style={[styles.subtitulo, { color: theme.text }]}>
                {t("leccionMuro.explanation")}
              </Text>
            </View>
          )}
          {mostrarTexto && (
            <>
              {introduccion ? (
                <Fila>
                  <TextoMarkdown texto={introduccion} />
                </Fila>
              ) : null}
              {secciones.map((seccion, n) => {
                const imagen = seccion.imagen?.startsWith("/uploads/adjuntos/")
                  ? urlDeArchivo(seccion.imagen)
                  : null;
                return (
                  <View
                    key={`${n}-${seccion.titulo ?? ""}`}
                    onLayout={tema && seccion.titulo === tema ? alMedirParte : undefined}
                  >
                    <Fila>
                      {seccion.titulo ? (
                        <Text
                          accessibilityRole="header"
                          style={[styles.subtitulo, { color: theme.text }]}
                        >
                          {seccion.titulo}
                        </Text>
                      ) : null}
                      {imagen && (
                        <Image contentFit="cover" source={{ uri: imagen }} style={styles.imagen} />
                      )}
                      <TextoMarkdown texto={seccion.texto} />
                    </Fila>
                  </View>
                );
              })}
              {cierre ? (
                <Fila>
                  <TextoMarkdown texto={cierre} />
                </Fila>
              ) : null}
              {fuente ? (
                <Fila>
                  <TextoMarkdown texto={fuente.texto} />
                </Fila>
              ) : null}
              {leccion.url_guia ? (
                <Fila>
                  <Pressable
                    accessibilityRole="link"
                    onPress={() => abrirEnlaceDeLeccion(leccion.url_guia!)}
                    style={styles.guia}
                  >
                    <Text style={[styles.subtitulo, styles.centro, { color: theme.link }]}>
                      {t("leccionMuro.openGuide")}
                    </Text>
                    <ExternalLink color={theme.link} size={18} />
                  </Pressable>
                </Fila>
              ) : null}
            </>
          )}
        </View>
        {siguiente && (
          <Tarjeta
            alPresionar={() => router.setParams({ id: siguiente.id_contenido, tema: "" })}
            estilo={styles.siguiente}
          >
            <View style={styles.centro}>
              <Text style={{ color: theme.textMuted }}>{t("leccionEducativa.next")}</Text>
              <Text style={[styles.subtitulo, { color: theme.text }]}>{siguiente.titulo_tema}</Text>
            </View>
            <ChevronRight color={theme.accent} size={20} />
          </Tarjeta>
        )}
      </ScrollView>
      {leccion.tiene_quiz && (
        <View style={styles.fijo}>
          <Boton
            alPresionar={() => router.push({ pathname: "/quiz", params: { id } })}
            etiqueta={t("quiz.start")}
          />
        </View>
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: Espacios.l, gap: Espacios.m },
  titulo: { fontSize: 22, fontWeight: "700" },
  subtitulo: { fontSize: 16, fontWeight: "700" },
  punto: { fontSize: 15, lineHeight: 22 },
  explicacion: { borderRadius: Radios.tarjeta, paddingHorizontal: Espacios.l },
  encabezado: { flexDirection: "row", alignItems: "center", paddingVertical: Espacios.l },
  guia: { flexDirection: "row", alignItems: "center", minHeight: Medidas.alturaTactil },
  centro: { flex: 1 },
  imagen: { aspectRatio: 16 / 9, borderRadius: Radios.tarjeta },
  siguiente: { flexDirection: "row", alignItems: "center" },
  fijo: { paddingHorizontal: Espacios.l, paddingVertical: Espacios.s },
});
