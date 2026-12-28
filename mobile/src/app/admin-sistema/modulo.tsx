import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { useTranslation } from "react-i18next";

import { pedirModulos, textoPlano, type Modulo } from "@/admin-sistema/contenido";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { Pantalla } from "@/components/Pantalla";
import { Espacios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Leer un módulo, sin editarlo: crear y editar módulos en la app llega con las tarjetas y el quiz (issue #960).
export default function VerModulo() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [modulos, setModulos] = useState<Modulo[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    pedirModulos()
      .then((lista) => {
        setModulos(lista);
        setError(null);
      })
      .catch(setError);
  }, [intento]);

  const modulo = modulos?.find((m) => m.id_contenido === id);

  return (
    <Pantalla>
      {error ? (
        <EstadoDeError error={error} alReintentar={() => setIntento((n) => n + 1)} />
      ) : !modulos ? (
        <EsqueletoLista />
      ) : !modulo ? (
        <EstadoVacio
          titulo={t("contenidoAdmin.moduloNoDisponible")}
          mensaje={t("contenidoAdmin.moduloNoDisponibleMensaje")}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.contenido}>
          <Text style={[styles.categoria, { color: theme.accent }]}>{modulo.modulo_categoria}</Text>
          <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
            {modulo.titulo_tema}
          </Text>
          <Text selectable style={[styles.cuerpo, { color: theme.text }]}>
            {textoPlano(modulo.cuerpo_texto)}
          </Text>
        </ScrollView>
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: Espacios.l, gap: Espacios.m },
  categoria: { fontSize: 13, fontWeight: "700" },
  titulo: { fontSize: 22, fontWeight: "700" },
  cuerpo: { fontSize: 16, lineHeight: 24 },
});
