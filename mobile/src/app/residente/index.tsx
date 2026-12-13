import { useRouter } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text } from "react-native";
import { useTranslation } from "react-i18next";

import { useSesion } from "@/auth/SesionProvider";
import { Pantalla } from "@/components/Pantalla";
import { TarjetaMiConjunto } from "@/components/TarjetaMiConjunto";
import { TarjetaShut } from "@/components/TarjetaShut";
import { useEstadoShut } from "@/hooks/use-estado-shut";
import { useResumenConjunto } from "@/hooks/use-resumen-conjunto";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Inicio del Residente: un saludo de una línea y, debajo, las tarjetas «Reportar SHUT lleno» y «Mi conjunto».
// ¿Para qué? Es el panel del Residente de la web adaptado al celular (prototipo-pantallas-residente-movil.md, sección 3).
//           La lista de notificaciones que la web trae aquí vive en la campana del encabezado.
// ¿Impacto? Las tarjetas se suman en los siguientes pasos del issue #788. La pantalla es un ScrollView para que, con letra
//           grande o en un teléfono pequeño, nada quede fuera de alcance.
export default function InicioResidente() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { perfil } = useSesion();
  const router = useRouter();
  const shut = useEstadoShut();
  const conjunto = useResumenConjunto();
  const [refrescando, setRefrescando] = useState(false);

  // ¿Qué? Deslizar hacia abajo vuelve a pedir lo que muestra el Inicio.
  async function refrescar() {
    setRefrescando(true);
    await Promise.all([shut.recargar(), conjunto.recargar()]);
    setRefrescando(false);
  }

  return (
    <Pantalla>
      <ScrollView
        contentContainerStyle={styles.contenido}
        refreshControl={
          <RefreshControl refreshing={refrescando} onRefresh={() => void refrescar()} />
        }
        style={{ backgroundColor: theme.background }}
      >
        <Text accessibilityRole="header" style={[styles.saludo, { color: theme.text }]}>
          {t("inicioResidente.saludo", { nombre: perfil?.first_name ?? "" })}
        </Text>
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
          resumen={conjunto.resumen}
        />
      </ScrollView>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 14 },
  saludo: { fontSize: 22, fontWeight: "700" },
});
