import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { FilaAviso } from "@/components/FilaAviso";
import { avisarCambioDeNotificaciones } from "@/hooks/cambios-de-notificaciones";
import { usePaginado } from "@/hooks/use-paginado";
import { useTheme } from "@/hooks/use-theme";

type Aviso = components["schemas"]["NotificacionResponse"];

// ¿Qué? Pestaña «Avisos» del detalle de un conjunto: lo que pasa en él (SHUT, reciclador) y lo que VerdeApp le avisa (GET /api/v1/notificaciones/por-conjunto/{id}). Tocar uno nuevo lo marca como leído.
//       Las respuestas de soporte no llegan aquí (el backend las guarda sin conjunto): solo salen en la campana.
// ¿Para qué? Es la pestaña «Avisos» de la web (AvisosConjunto.tsx), en solo lectura (sección 3.1 del prototipo).
// ¿Impacto? Vive dentro del ScrollView de la pantalla, y una FlatList no puede ir dentro de otro scroll: por eso no usa
//           `ListaPaginada` sino el hook `usePaginado` con el botón «Ver más avisos» (de a 20). `alCambio` avisa al Inicio para
//           que baje el contador de la pestaña y de la tarjeta; la campana se entera por `avisarCambioDeNotificaciones`.
//           «Marcar todas» y «Limpiar leídas» de la web no se hicieron (el issue #796 no los pide).
export function AvisosConjuntoAdmin({
  idConjunto,
  alCambio,
}: {
  idConjunto: string;
  alCambio: () => Promise<void> | void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const lista = usePaginado<Aviso>(async (limit, offset) => {
    const { data } = await api.get<{ items: Aviso[]; total: number }>(
      `/api/v1/notificaciones/por-conjunto/${idConjunto}`,
      { params: { limit, offset } },
    );
    return data;
  }, idConjunto);
  // ¿Qué? Los avisos que se marcaron como leídos en esta pantalla; `usePaginado` no deja cambiar sus elementos.
  const [leidas, setLeidas] = useState<ReadonlySet<string>>(new Set());
  const [errorAccion, setErrorAccion] = useState(false);

  async function tocar(aviso: Aviso) {
    if (aviso.leida || leidas.has(aviso.id)) return;
    setErrorAccion(false);
    try {
      await api.post(`/api/v1/notificaciones/${aviso.id}/leer`, {});
      setLeidas((antes) => new Set(antes).add(aviso.id));
      avisarCambioDeNotificaciones();
      await alCambio();
    } catch {
      setErrorAccion(true);
    }
  }

  if (lista.cargandoInicial) return <EsqueletoLista filas={3} />;
  if (lista.errorInicial) {
    return <EstadoDeError error={lista.errorInicial} alReintentar={() => lista.recargar()} />;
  }
  if (lista.items.length === 0) {
    return (
      <EstadoVacio
        titulo={t("adminConjunto.avisos.vacioTitulo")}
        mensaje={t("adminConjunto.avisos.vacioMensaje")}
      />
    );
  }

  return (
    <View style={styles.lista}>
      <Text style={[styles.margen, { color: theme.textMuted }]}>
        {t("adminConjunto.avisos.descripcion")}
      </Text>
      {errorAccion ? (
        <Text accessibilityRole="alert" style={[styles.margen, { color: theme.error }]}>
          {t("notificaciones.errorAlMarcar")}
        </Text>
      ) : null}
      <View>
        {lista.items.map((aviso) => (
          <FilaAviso
            key={aviso.id}
            alTocar={() => void tocar(aviso)}
            aviso={{ ...aviso, leida: aviso.leida || leidas.has(aviso.id) }}
          />
        ))}
      </View>
      <Text style={[styles.margen, { color: theme.textMuted }]}>
        {t("lista.mostrando", { cargados: lista.items.length, total: lista.total })}
      </Text>
      {lista.errorMas ? (
        <Text accessibilityRole="alert" style={[styles.margen, { color: theme.error }]}>
          {t("lista.noSePudoCargarMas")}
        </Text>
      ) : null}
      {lista.hayMas ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: lista.cargandoMas }}
          disabled={lista.cargandoMas}
          onPress={() => void lista.cargarMas()}
          style={[
            styles.verMas,
            { borderColor: theme.borderControl, backgroundColor: theme.inset },
          ]}
        >
          {lista.cargandoMas ? (
            <ActivityIndicator color={theme.accent} />
          ) : (
            <Text style={{ color: theme.text, fontWeight: "600" }}>
              {lista.errorMas ? t("estados.reintentar") : t("adminConjunto.avisos.verMas")}
            </Text>
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  lista: { gap: 10, paddingBottom: 12 },
  margen: { paddingHorizontal: 16 },
  verMas: {
    marginHorizontal: 16,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
});
