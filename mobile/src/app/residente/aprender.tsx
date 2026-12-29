// ¿Qué? Inicio de «Aprende a reciclar» del Residente (issue #963).
// ¿Para qué? Buscar una lección, ver qué repasar y entrar a una categoría.
// ¿Impacto? Se recarga al volver, así el avance ya cuenta el último quiz aprobado.
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Check, ChevronRight, TriangleAlert } from "lucide-react-native";
import { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { urlDeArchivo } from "@/api/archivos";
import { modulosDe, nombresDeCategorias, progresoDe } from "@/aprender/progreso";
import { BarraDeProgreso } from "@/components/aprender/BarraDeProgreso";
import { BuscadorLecciones } from "@/components/aprender/BuscadorLecciones";
import { TarjetaAvance } from "@/components/aprender/TarjetaAvance";
import {
  AvisoDeActualizacion,
  EsqueletoLista,
  EstadoDeError,
  EstadoVacio,
} from "@/components/EstadosComunes";
import { Pantalla } from "@/components/Pantalla";
import { GrupoDeTarjeta, Tarjeta } from "@/components/Tarjeta";
import { Espacios, Radios } from "@/constants/theme";
import { useAprender } from "@/hooks/use-aprender";
import { useTheme } from "@/hooks/use-theme";

export default function Aprender() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const { datos, error, falloAlActualizar, recargar } = useAprender();
  const [refrescando, setRefrescando] = useState(false);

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

  const { contenido, categorias, vistos, auditoria, repaso } = datos;
  const pendientes = new Set(repaso?.pendientes);

  async function refrescar() {
    setRefrescando(true);
    await recargar();
    setRefrescando(false);
  }

  return (
    <Pantalla>
      <ScrollView
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl onRefresh={() => void refrescar()} refreshing={refrescando} />
        }
      >
        {falloAlActualizar && <AvisoDeActualizacion />}
        {contenido.length === 0 ? (
          <EstadoVacio mensaje="" titulo={t("catalogoEducativo.emptyState")} />
        ) : (
          <>
            <BuscadorLecciones contenido={contenido} />
            <TarjetaAvance
              auditoria={auditoria}
              contenido={contenido}
              vistos={vistos}
              repaso={repaso}
            />
            <Text accessibilityRole="header" style={[styles.seccion, { color: theme.text }]}>
              {t("catalogoEducativo.categoriesTitle")}
            </Text>
            <GrupoDeTarjeta>
              {nombresDeCategorias(contenido).map((nombre) => {
                const progreso = progresoDe(modulosDe(contenido, nombre), vistos);
                const portada = urlDeArchivo(
                  categorias.find((c) => c.nombre === nombre)?.url_portada,
                );
                const completa = progreso.total > 0 && progreso.vistos === progreso.total;
                return (
                  <Tarjeta
                    alPresionar={() =>
                      router.push({
                        pathname: "/residente/aprender-categoria",
                        params: { nombre },
                      })
                    }
                    estilo={styles.categoria}
                    key={nombre}
                  >
                    <Image
                      contentFit="cover"
                      source={portada ? { uri: portada } : null}
                      style={[styles.portada, { backgroundColor: theme.inset }]}
                    />
                    <View style={styles.centro}>
                      <Text style={[styles.nombre, { color: theme.text }]}>{nombre}</Text>
                      <BarraDeProgreso total={progreso.total} vistos={progreso.vistos} />
                      {contenido.some(
                        (m) => m.modulo_categoria === nombre && pendientes.has(m.id_contenido),
                      ) ? (
                        <View style={styles.estado}>
                          <TriangleAlert color={theme.warning} size={14} />
                          <Text style={[styles.detalle, { color: theme.warning }]}>
                            {t("catalogoEducativo.toReview")}
                          </Text>
                        </View>
                      ) : completa ? (
                        <View style={styles.estado}>
                          <Check color={theme.accent} size={14} />
                          <Text style={[styles.detalle, { color: theme.accent }]}>
                            {t("categoriaEducativa.complete")}
                          </Text>
                        </View>
                      ) : (
                        <Text style={[styles.detalle, { color: theme.textMuted }]}>
                          {progreso.vistos === 0
                            ? t("categoriaEducativa.notStarted")
                            : t("categoriaEducativa.progress", {
                                vistos: progreso.vistos,
                                total: progreso.total,
                              })}
                        </Text>
                      )}
                    </View>
                    <ChevronRight color={theme.accent} size={20} />
                  </Tarjeta>
                );
              })}
            </GrupoDeTarjeta>
          </>
        )}
      </ScrollView>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: Espacios.l, gap: Espacios.m },
  seccion: { fontSize: 18, fontWeight: "700", marginTop: Espacios.s },
  categoria: { flexDirection: "row", alignItems: "center", gap: Espacios.m },
  portada: { width: 92, height: 62, borderRadius: Radios.campo },
  centro: { flex: 1, gap: Espacios.xs },
  nombre: { fontWeight: "700" },
  estado: { flexDirection: "row", alignItems: "center", gap: Espacios.xs },
  detalle: { fontSize: 12 },
});
