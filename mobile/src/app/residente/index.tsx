import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { AppState, RefreshControl, ScrollView, StyleSheet, Text } from "react-native";
import { useTranslation } from "react-i18next";

import { useSesion } from "@/auth/SesionProvider";
import { AvisoDeActualizacion } from "@/components/EstadosComunes";
import { Pantalla } from "@/components/Pantalla";
import { TarjetaAvisosRecientes } from "@/components/TarjetaAvisosRecientes";
import { TarjetaMiConjunto } from "@/components/TarjetaMiConjunto";
import { TarjetaShut } from "@/components/TarjetaShut";
import { useEstadoShut } from "@/hooks/use-estado-shut";
import { useNotificaciones } from "@/hooks/use-notificaciones";
import { useResumenConjunto } from "@/hooks/use-resumen-conjunto";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Inicio del Residente: un saludo y, debajo, «Reportar SHUT lleno», el desempeño del conjunto y los avisos recientes.
// ¿Para qué? Es el panel del Residente de la web adaptado al celular (rediseño #847, sección 10, issue #887).
// ¿Impacto? Es un ScrollView para que, con letra grande o en un teléfono pequeño, nada quede fuera de alcance. Si deslizar
//           para actualizar falla, se conserva lo que se veía y sale `AvisoDeActualizacion`. Los avisos se vuelven a pedir
//           al volver a esta pestaña y a primer plano.
export default function InicioResidente() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { perfil } = useSesion();
  const router = useRouter();
  const shut = useEstadoShut();
  const conjunto = useResumenConjunto();
  const avisos = useNotificaciones();
  const [refrescando, setRefrescando] = useState(false);
  const [falloAlActualizar, setFalloAlActualizar] = useState(false);
  const primera = useRef(true);
  const { recargar: recargarAvisos } = avisos;

  useFocusEffect(
    useCallback(() => {
      // La primera vez no: el hook ya los está pidiendo.
      if (primera.current) primera.current = false;
      else void recargarAvisos();
      const suscripcion = AppState.addEventListener("change", (nuevo) => {
        if (nuevo === "active") void recargarAvisos();
      });
      return () => suscripcion.remove();
    }, [recargarAvisos]),
  );

  // ¿Qué? Deslizar hacia abajo vuelve a pedir lo que muestra el Inicio.
  async function refrescar() {
    setRefrescando(true);
    const [, conjuntoBien, avisosBien] = await Promise.all([
      shut.recargar(),
      conjunto.recargar(),
      recargarAvisos(),
    ]);
    // Sin datos previos, cada tarjeta ya muestra su propio error.
    setFalloAlActualizar(
      (!conjuntoBien && !!conjunto.resumen) || (!avisosBien && avisos.estado === "listo"),
    );
    setRefrescando(false);
  }

  return (
    <Pantalla>
      <ScrollView
        contentContainerStyle={styles.contenido}
        refreshControl={
          <RefreshControl refreshing={refrescando} onRefresh={() => void refrescar()} />
        }
        style={{ backgroundColor: theme.inset }}
      >
        <Text accessibilityRole="header" style={[styles.saludo, { color: theme.text }]}>
          {t("inicioResidente.saludo", { nombre: perfil?.first_name ?? "" })}
        </Text>
        {falloAlActualizar && <AvisoDeActualizacion />}
        <TarjetaShut
          alReintentar={() => void shut.recargar()}
          alReportar={shut.recargar}
          cargando={shut.cargando}
          errorDeCarga={shut.error}
          estado={shut.estado}
          nombreConjunto={perfil?.nombre_conjunto ?? null}
        />
        <TarjetaMiConjunto
          alAbrir={() => router.push("/residente/desempeno")}
          alReintentar={() => void conjunto.recargar()}
          cargando={conjunto.cargando}
          error={conjunto.error}
          nombreConjunto={perfil?.nombre_conjunto ?? null}
          resumen={conjunto.resumen}
        />
        <TarjetaAvisosRecientes
          alAbrir={() => router.push("/residente/avisos")}
          alReintentar={avisos.reintentar}
          avisos={avisos.items.slice(0, 2)}
          estado={avisos.estado}
        />
      </ScrollView>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 14 },
  saludo: { fontSize: 22, fontWeight: "700" },
});
