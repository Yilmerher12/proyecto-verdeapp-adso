import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { useTranslation } from "react-i18next";

import {
  calificacionElegida,
  pedirModulos,
  type Calificacion,
  type Modulo,
} from "@/admin-sistema/contenido";
import { ContenidoAuditoria } from "@/components/DetalleAuditoria";
import { EstadoVacio } from "@/components/EstadosComunes";
import { Pantalla } from "@/components/Pantalla";
import { Tarjeta } from "@/components/Tarjeta";
import { Medidas } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

export default function DetalleCalificacion() {
  const { t } = useTranslation();
  const calificacion = calificacionElegida();
  return (
    <Pantalla>
      {calificacion ? (
        <ContenidoAuditoria auditoria={calificacion} pie={<Recomendado de={calificacion} />} />
      ) : (
        <EstadoVacio
          titulo={t("auditorias.detalle.noDisponibleTitulo")}
          mensaje={t("auditorias.detalle.noDisponibleMensaje")}
        />
      )}
    </Pantalla>
  );
}

// ¿Qué? Las lecciones que se le recomiendan al conjunto: las de la categoría calificada, si no fue Buena.
function Recomendado({ de }: { de: Calificacion }) {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const [modulos, setModulos] = useState<Modulo[] | null>(null);

  useEffect(() => {
    pedirModulos()
      .then((lista) => setModulos(lista.filter((m) => m.id_categoria === de.id_categoria)))
      .catch(() => {});
  }, [de.id_categoria]);

  const recomienda = de.nivel_desempeno !== "BUENA";
  return (
    <Tarjeta>
      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
        {t("calificaciones.recomendado")}
      </Text>
      {!recomienda ? (
        <Text style={{ color: theme.textMuted }}>{t("calificaciones.sinRecomendacion")}</Text>
      ) : (
        modulos?.map((m) => (
          <Pressable
            accessibilityRole="button"
            key={m.id_contenido}
            onPress={() =>
              router.push({ pathname: "/admin-sistema/modulo", params: { id: m.id_contenido } })
            }
            style={styles.modulo}
          >
            <Text style={{ color: theme.link, fontWeight: "600" }}>{m.titulo_tema}</Text>
          </Pressable>
        ))
      )}
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  titulo: { fontSize: 15, fontWeight: "700" },
  modulo: { minHeight: Medidas.alturaTactil, justifyContent: "center" },
});
