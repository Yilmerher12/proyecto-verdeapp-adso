import { isAxiosError } from "axios";
import { Image } from "expo-image";
import { useRef, useState, type ComponentRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useTranslation } from "react-i18next";

import { urlDeArchivo } from "@/api/archivos";
import { useSesion } from "@/auth/SesionProvider";
import { DestelloDeBorde } from "@/components/DestelloDeBorde";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { IconoNivel } from "@/components/IconoNivel";
import { Tarjeta } from "@/components/Tarjeta";
import { TarjetaDeDetalles } from "@/components/TarjetaDeDetalles";
import { useAbrirImagen } from "@/components/VisorDeImagen";
import { Espacios, Radios } from "@/constants/theme";
import { NIVELES } from "@/desempeno/niveles";
import { formatearFecha } from "@/fechas/formato";
import { useAuditoria, type Auditoria } from "@/hooks/use-auditoria";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Una auditoría completa, en su propia pantalla (issue #929): las fotos deslizables arriba, la tarjeta del resultado
//       (franja del color del nivel con su carita, el nivel y el tema; debajo la descripción) y la tarjeta «Detalles»
//       (quién auditó, fecha y conjunto).
// ¿Para qué? Ver de un vistazo cómo salió y por qué, sin buscar el dato entre líneas sueltas.
// ¿Impacto? Las fotos se arman con `urlDeArchivo` (solo direcciones propias de `/uploads/`); al tocar una se abre el visor, que
//           también se desliza y al cerrar deja la galería en la última vista. Sin fotos (se borran por el plazo de retención) lo
//           dice. El Residente no ve el conjunto porque solo tiene uno. Una auditoría que no existe o que no es de esa persona
//           (404) dice que no está disponible; cualquier otro fallo ofrece «Reintentar».
export function DetalleAuditoria({ id }: { id: string }) {
  const { t } = useTranslation();
  const { auditoria, error, recargar } = useAuditoria(id);

  if (error) {
    if (isAxiosError(error) && error.response?.status === 404) {
      return (
        <EstadoVacio
          titulo={t("auditorias.detalle.noDisponibleTitulo")}
          mensaje={t("auditorias.detalle.noDisponibleMensaje")}
        />
      );
    }
    return <EstadoDeError error={error} alReintentar={() => void recargar()} />;
  }
  if (!auditoria) return <EsqueletoLista filas={3} />;
  return <Contenido auditoria={auditoria} />;
}

function Contenido({ auditoria }: { auditoria: Auditoria }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { perfil } = useSesion();
  const nivel = auditoria.nivel_desempeno;
  const nombreNivel = t(`desempeno.niveles.${nivel}`);
  const colorTexto = theme[NIVELES[nivel].numero];
  const rutas = [
    auditoria.ruta_evidencia,
    auditoria.ruta_evidencia_2,
    auditoria.ruta_evidencia_3,
  ].filter((ruta): ruta is string => !!ruta && urlDeArchivo(ruta) !== null);
  const filas = [
    [t("auditorias.detalle.auditor"), auditoria.nombre_reciclador],
    [t("auditorias.detalle.fecha"), formatearFecha(auditoria.created_at)],
    ...(perfil?.role_id === 2
      ? []
      : [[t("auditorias.detalle.conjunto"), auditoria.nombre_conjunto]]),
  ];
  return (
    <View style={styles.pantalla}>
      <ScrollView contentContainerStyle={styles.contenido}>
        <Galeria rutas={rutas} />

        <Tarjeta estilo={styles.resultado}>
          <View
            accessible
            accessibilityLabel={`${nombreNivel}. ${auditoria.tema_educativo}`}
            style={[styles.franja, { backgroundColor: theme[NIVELES[nivel].relleno] }]}
          >
            <IconoNivel color={colorTexto} nivel={nivel} tamano={44} variante="linea" />
            <View style={styles.textos}>
              <Text style={[styles.nivel, { color: colorTexto }]}>{nombreNivel}</Text>
              <Text style={[styles.tema, { color: colorTexto }]}>{auditoria.tema_educativo}</Text>
            </View>
          </View>
          <Text selectable style={[styles.descripcion, { color: theme.text }]}>
            {auditoria.descripcion?.trim() || t("auditorias.detalle.sinDescripcion")}
          </Text>
        </Tarjeta>

        <TarjetaDeDetalles titulo={t("auditorias.detalle.titulo")} filas={filas} />
      </ScrollView>
      <DestelloDeBorde color={theme[NIVELES[nivel].relleno]} />
    </View>
  );
}

// ¿Qué? Las fotos de evidencia, una a la vista y las demás deslizando, con contador y puntos.
// ¿Impacto? Con una sola foto no salen ni contador ni puntos. Se desliza con el `ScrollView` por páginas, sin librería.
function Galeria({ rutas }: { rutas: string[] }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const abrirImagen = useAbrirImagen();
  const ancho = useWindowDimensions().width - Espacios.l * 2;
  const [actual, setActual] = useState(0);
  const lista = useRef<ComponentRef<typeof ScrollView>>(null);

  if (rutas.length === 0) {
    return (
      <Tarjeta estilo={styles.sinFotos}>
        <Text style={{ color: theme.textMuted }}>{t("auditorias.detalle.sinFotos")}</Text>
      </Tarjeta>
    );
  }

  function volverA(indice: number) {
    setActual(indice);
    lista.current?.scrollTo({ x: indice * ancho, animated: false });
  }

  return (
    <View style={styles.galeria}>
      <View style={styles.marco}>
        <ScrollView
          horizontal
          onMomentumScrollEnd={(e) => setActual(Math.round(e.nativeEvent.contentOffset.x / ancho))}
          pagingEnabled
          ref={lista}
          showsHorizontalScrollIndicator={false}
          testID="galeria"
        >
          {rutas.map((ruta, i) => (
            <Pressable
              accessibilityLabel={t("auditorias.detalle.fotoAria", { n: i + 1 })}
              accessibilityRole="button"
              key={ruta}
              onPress={() => void abrirImagen(ruta, { rutas, alCerrar: volverA })}
            >
              <Image
                contentFit="cover"
                source={{ uri: urlDeArchivo(ruta) ?? undefined }}
                style={{ width: ancho, aspectRatio: 4 / 3, backgroundColor: theme.card }}
              />
            </Pressable>
          ))}
        </ScrollView>
        {rutas.length > 1 ? (
          <Text
            style={[styles.contador, { backgroundColor: theme.visorControl, color: theme.onVisor }]}
          >
            {actual + 1} / {rutas.length}
          </Text>
        ) : null}
      </View>
      {rutas.length > 1 ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.puntos}
        >
          {rutas.map((ruta, i) => (
            <View
              key={ruta}
              style={[styles.punto, { backgroundColor: i === actual ? theme.text : theme.border }]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1 },
  contenido: { padding: Espacios.l, gap: Espacios.m },
  galeria: { gap: Espacios.s },
  marco: { borderRadius: Radios.tarjeta, overflow: "hidden" },
  contador: {
    position: "absolute",
    right: Espacios.s,
    bottom: Espacios.s,
    borderRadius: Radios.pildora,
    overflow: "hidden",
    paddingHorizontal: Espacios.s,
    paddingVertical: 2,
    fontSize: 12,
  },
  puntos: { flexDirection: "row", justifyContent: "center", gap: 6 },
  punto: { width: 8, height: 8, borderRadius: 4 },
  sinFotos: { alignItems: "center", paddingVertical: Espacios.xl * 2 },
  resultado: { padding: 0, gap: 0, overflow: "hidden" },
  franja: { flexDirection: "row", alignItems: "center", gap: Espacios.m, padding: Espacios.l },
  textos: { flex: 1 },
  nivel: { fontSize: 22, fontWeight: "700" },
  tema: { fontSize: 16 },
  descripcion: { fontSize: 16, lineHeight: 24, padding: Espacios.l },
});
