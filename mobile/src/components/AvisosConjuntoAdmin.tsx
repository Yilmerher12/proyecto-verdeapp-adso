import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { Chip } from "@/components/Chip";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { EnTarjeta } from "@/components/Tarjeta";
import { FilaNotificacion } from "@/components/FilaNotificacion";
import { avisarCambioDeNotificaciones } from "@/hooks/cambios-de-notificaciones";
import { usePaginado } from "@/hooks/use-paginado";
import { useTheme } from "@/hooks/use-theme";

type Aviso = components["schemas"]["NotificacionResponse"];

// ¿Qué? Los tipos de aviso que escribe VerdeApp (el Administrador del Sistema) como respuesta a una consulta del administrador.
// ¿Para qué? La lista mezcla dos orígenes: reportes de residentes y recicladores («el shut está lleno», «llegué al conjunto») y
//           respuestas de VerdeApp a las consultas de soporte del administrador. Sin etiqueta no se distinguían (issue #827).
// ¿Impacto? Todo tipo que no está aquí se rotula «Reporte». Es solo una etiqueta: no cambia qué avisos llegan ni cómo se marcan.
const TIPOS_DE_VERDEAPP: ReadonlySet<string> = new Set(["RESPUESTA_SOPORTE", "ESTADO_SOPORTE"]);

// ¿Qué? Pestaña «Avisos» del detalle de un conjunto: los reportes de residentes y recicladores y las respuestas de VerdeApp
//       a las solicitudes de ese conjunto (GET /api/v1/notificaciones/por-conjunto/{id}). Tocar uno nuevo lo marca como leído.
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
      {lista.items.map((aviso) => (
        <View key={aviso.id} style={[styles.aviso, { borderTopColor: theme.border }]}>
          <View style={styles.origen}>
            {TIPOS_DE_VERDEAPP.has(aviso.tipo) ? (
              <Chip texto={t("adminConjunto.avisos.deVerdeapp")} tono="info" />
            ) : (
              <Chip texto={t("adminConjunto.avisos.reporte")} />
            )}
          </View>
          <EnTarjeta.Provider value="plana">
            <FilaNotificacion
              alTocar={() => void tocar(aviso)}
              notificacion={{ ...aviso, leida: aviso.leida || leidas.has(aviso.id) }}
              tieneDestino={false}
            />
          </EnTarjeta.Provider>
        </View>
      ))}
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
  lista: { gap: 10, paddingVertical: 12 },
  margen: { paddingHorizontal: 16 },
  aviso: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10 },
  origen: { flexDirection: "row", paddingHorizontal: 16 },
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
