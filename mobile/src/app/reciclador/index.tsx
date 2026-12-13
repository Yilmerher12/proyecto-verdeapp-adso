import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { api } from "@/api/cliente";
import { BotonesDeAviso } from "@/components/BotonesDeAviso";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { Pantalla } from "@/components/Pantalla";
import { TarjetaConjuntoReciclador } from "@/components/TarjetaConjuntoReciclador";
import { TarjetaAuditoriaPendiente } from "@/components/TarjetaAuditoriaPendiente";
import { TarjetaInvitacion } from "@/components/TarjetaInvitacion";
import { useInicioReciclador } from "@/hooks/use-inicio-reciclador";
import { useTheme } from "@/hooks/use-theme";
import { conjuntoActivo, necesitaAuditoria } from "@/reciclador/reglas";

// ¿Qué? Inicio del Reciclador: sus invitaciones pendientes, la auditoría pendiente, el conjunto que está atendiendo con su estado y
//       los 4 botones de aviso.
// ¿Para qué? Es `RecicladorDashboard` de la web adaptado al celular (prototipo-pantallas-reciclador-movil.md, sección 3). Un
//           conjunto a la vez: lo que elige en el selector decide el estado, los botones y la auditoría de todo el Inicio.
// ¿Impacto? Es un ScrollView para que con letra grande o en un teléfono pequeño nada quede fuera de alcance. Deslizar hacia abajo
//           vuelve a pedir todo. Si una de las cuatro cargas falla pero hay datos, se ve lo que llegó y un aviso con «Reintentar».
export default function InicioReciclador() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const datos = useInicioReciclador();
  const [elegido, setElegido] = useState<string | null>(null);
  const [refrescando, setRefrescando] = useState(false);
  const primera = useRef(true);
  const { recargar } = datos;

  // ¿Qué? Vuelve a pedir los datos cuando se regresa a esta pestaña (por ejemplo después de enviar una auditoría).
  // ¿Para qué? La barra de pestañas deja las pantallas montadas: sin esto, «Auditoría pendiente» seguiría saliendo después de
  //           auditar. La primera vez no se pide, porque ya se está cargando.
  useFocusEffect(
    useCallback(() => {
      if (primera.current) {
        primera.current = false;
        return;
      }
      void recargar();
    }, [recargar]),
  );

  async function refrescar() {
    setRefrescando(true);
    await datos.recargar();
    setRefrescando(false);
  }

  // ¿Qué? Acepta o rechaza una invitación y vuelve a cargar el Inicio: si se aceptó, el conjunto aparece en «Mis conjuntos».
  // ¿Impacto? Si el servidor falla, el error sube a la tarjeta, que lo muestra y deja reintentar.
  async function responderInvitacion(id: string, aceptar: boolean) {
    await api.post(`/api/v1/reciclador-conjunto/invitaciones/${id}/responder`, { aceptar });
    await datos.recargar();
  }

  const activo = conjuntoActivo(datos.conjuntos, datos.estados, elegido);
  const hayDatos = datos.conjuntos.length > 0 || datos.invitaciones.length > 0;

  function contenido() {
    if (datos.cargando) return <EsqueletoLista filas={3} />;
    if (datos.error && !hayDatos) {
      return <EstadoDeError error={datos.error} alReintentar={() => void datos.recargar()} />;
    }
    return (
      <>
        {datos.error ? (
          <View style={[styles.aviso, { backgroundColor: theme.errorSoft }]}>
            <Text style={{ color: theme.error }}>{t("estados.noSePudoCargar")}</Text>
          </View>
        ) : null}
        {datos.invitaciones.map((invitacion) => (
          <TarjetaInvitacion
            key={invitacion.id}
            invitacion={invitacion}
            alResponder={(aceptar) => responderInvitacion(invitacion.id, aceptar)}
          />
        ))}
        {activo && necesitaAuditoria(datos.ultimas, activo.id_conjunto_residencial) ? (
          <TarjetaAuditoriaPendiente
            nombreConjunto={activo.nombre_conjunto}
            alAbrir={() =>
              router.push({
                pathname: "/reciclador/auditar",
                params: { conjunto: activo.id_conjunto_residencial },
              })
            }
          />
        ) : null}
        {activo ? (
          <>
            <TarjetaConjuntoReciclador
              conjuntos={datos.conjuntos}
              activo={activo}
              estado={datos.estados.find(
                (e) => e.id_conjunto_residencial === activo.id_conjunto_residencial,
              )}
              ultimas={datos.ultimas}
              alElegir={setElegido}
            />
            <BotonesDeAviso conjunto={activo} estados={datos.estados} alCambiar={datos.recargar} />
          </>
        ) : (
          <EstadoVacio
            titulo={t("inicioReciclador.sinConjuntosTitulo")}
            mensaje={t("inicioReciclador.sinConjuntos")}
          />
        )}
      </>
    );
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
        {contenido()}
      </ScrollView>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 14 },
  aviso: { borderRadius: 8, padding: 12 },
});
