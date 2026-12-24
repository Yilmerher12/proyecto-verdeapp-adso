import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { api } from "@/api/cliente";
import { tomarInvitacionEnviada } from "@/avisos/invitacion-enviada";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { AvisoExito } from "@/components/AvisoExito";
import { EsqueletoLista, EstadoDeError } from "@/components/EstadosComunes";
import {
  useRecicladoresConjunto,
  type InvitacionEnviada,
  type RecicladorAutorizado,
} from "@/hooks/use-recicladores-conjunto";
import { Tarjeta } from "@/components/Tarjeta";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { useTheme } from "@/hooks/use-theme";
import { CircleCheck, CircleX, Clock, UserMinus } from "lucide-react-native";

// ¿Qué? Pestaña «Recicladores» del detalle de un conjunto: los recicladores autorizados (con el botón de revocar su acceso) y las
//       invitaciones enviadas con su estado (Pendiente, Aceptada o Rechazada).
// ¿Para qué? Es la pestaña «Recicladores» de la web (RecicladoresConjunto.tsx), sección 3.1 del prototipo.
// ¿Impacto? «+ Invitar reciclador» abre la pantalla `invitar-reciclador`. Revocar siempre pide confirmación (`useConfirmar`) y avisa al reciclador desde el backend. El estado de cada invitación se
//           dice con texto e ícono además del color. Al volver a esta pantalla (por ejemplo desde «Invitar reciclador») se piden
//           las listas de nuevo; la primera vez no, porque ya se están cargando.
export function RecicladoresConjuntoAdmin({ idConjunto }: { idConjunto: string }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const datos = useRecicladoresConjunto(idConjunto);
  const [errorRevocar, setErrorRevocar] = useState<string | null>(null);
  const [revocando, setRevocando] = useState<string | null>(null);
  const [invitada, setInvitada] = useState(false);
  const primera = useRef(true);
  const { recargar } = datos;

  useFocusEffect(
    useCallback(() => {
      if (tomarInvitacionEnviada()) setInvitada(true);
      if (primera.current) {
        primera.current = false;
        return;
      }
      void recargar();
    }, [recargar]),
  );

  const { pedirConfirmacion, ventana } = useConfirmar();
  function confirmarRevocar(r: RecicladorAutorizado) {
    const nombre = `${r.nombre} ${r.apellidos}`;
    pedirConfirmacion({
      titulo: t("adminConjunto.recicladores.revocarTitulo", { nombre }),
      mensaje: t("adminConjunto.recicladores.revocarAviso"),
      confirmar: t("adminConjunto.recicladores.revocarConfirmar"),
      alConfirmar: () => void revocar(r),
    });
  }

  async function revocar(r: RecicladorAutorizado) {
    setErrorRevocar(null);
    setRevocando(r.id_reciclador);
    try {
      await api.delete(
        `/api/v1/reciclador-conjunto/mi-conjunto/${idConjunto}/autorizados/${r.id_reciclador}`,
      );
      await recargar();
    } catch (error) {
      setErrorRevocar(mensajeDeError(error, t("adminConjunto.recicladores.revocarError"), t));
    } finally {
      setRevocando(null);
    }
  }

  if (datos.cargando) return <EsqueletoLista filas={3} />;

  return (
    <View style={styles.todo}>
      {invitada ? (
        <View style={styles.margen}>
          <AvisoExito texto={t("adminConjunto.recicladores.invitacionEnviada")} />
        </View>
      ) : null}
      {errorRevocar ? (
        <Text accessibilityRole="alert" style={[styles.margen, { color: theme.error }]}>
          {errorRevocar}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={() =>
          router.push({
            pathname: "/admin-conjunto/invitar-reciclador",
            params: { id: idConjunto },
          })
        }
        style={[styles.invitar, { backgroundColor: theme.accent }]}
      >
        <Text style={{ color: theme.onAccent, fontSize: 16, fontWeight: "600" }}>
          {t("adminConjunto.recicladores.invitar")}
        </Text>
      </Pressable>

      <Text
        accessibilityRole="header"
        style={[styles.subtitulo, styles.margen, { color: theme.textMuted }]}
      >
        {t("adminConjunto.recicladores.autorizados")}
      </Text>
      {datos.errorAutorizados ? (
        <EstadoDeError error={datos.errorAutorizados} alReintentar={() => void recargar()} />
      ) : datos.autorizados.length === 0 ? (
        <Text style={[styles.margen, { color: theme.textMuted }]}>
          {t("adminConjunto.recicladores.sinAutorizados")}
        </Text>
      ) : (
        datos.autorizados.map((r) => (
          <FilaAutorizado
            key={r.id_reciclador}
            reciclador={r}
            revocando={revocando === r.id_reciclador}
            alRevocar={() => confirmarRevocar(r)}
          />
        ))
      )}

      <Text
        accessibilityRole="header"
        style={[styles.subtitulo, styles.margen, { color: theme.textMuted }]}
      >
        {t("adminConjunto.recicladores.invitaciones")}
      </Text>
      {datos.errorInvitaciones ? (
        <EstadoDeError error={datos.errorInvitaciones} alReintentar={() => void recargar()} />
      ) : datos.invitaciones.length === 0 ? (
        <Text style={[styles.margen, { color: theme.textMuted }]}>
          {t("adminConjunto.recicladores.sinInvitaciones")}
        </Text>
      ) : (
        datos.invitaciones.map((inv) => <FilaInvitacion key={inv.id} invitacion={inv} />)
      )}
      {ventana}
    </View>
  );
}

function FilaAutorizado({
  reciclador: r,
  revocando,
  alRevocar,
}: {
  reciclador: RecicladorAutorizado;
  revocando: boolean;
  alRevocar: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const nombre = `${r.nombre} ${r.apellidos}`;

  return (
    <Tarjeta estilo={styles.fila}>
      <View style={styles.datos}>
        <Text style={{ color: theme.text, fontWeight: "600" }}>{nombre}</Text>
        <Text style={{ color: theme.textMuted }}>{r.correo_electronico}</Text>
        {r.asociacion ? (
          <Text style={{ color: theme.textMuted, fontSize: 12 }}>{r.asociacion}</Text>
        ) : null}
      </View>
      <Pressable
        accessibilityLabel={t("adminConjunto.recicladores.revocarAria", { nombre })}
        accessibilityRole="button"
        accessibilityState={{ disabled: revocando }}
        disabled={revocando}
        onPress={alRevocar}
        style={[styles.revocar, { borderColor: theme.borderControl }]}
      >
        {revocando ? (
          <ActivityIndicator color={theme.error} />
        ) : (
          <UserMinus size={22} color={theme.error} />
        )}
      </Pressable>
    </Tarjeta>
  );
}

// ¿Qué? Cada estado con su color, su ícono y su palabra: el color nunca es lo único que dice algo.
function FilaInvitacion({ invitacion: inv }: { invitacion: InvitacionEnviada }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const estado =
    inv.estado === "ACEPTADA"
      ? {
          texto: t("adminConjunto.recicladores.estado.aceptada"),
          fondo: theme.inset,
          color: theme.link,
          icono: CircleCheck,
        }
      : inv.estado === "RECHAZADA"
        ? {
            texto: t("adminConjunto.recicladores.estado.rechazada"),
            fondo: theme.errorSoft,
            color: theme.error,
            icono: CircleX,
          }
        : {
            texto: t("adminConjunto.recicladores.estado.pendiente"),
            fondo: theme.warningSoft,
            color: theme.onWarningSoft,
            icono: Clock,
          };
  const nombre = `${inv.nombre_reciclador} ${inv.apellidos_reciclador}`;

  return (
    <Tarjeta
      accesibilidad={`${nombre}. ${inv.correo_reciclador}. ${estado.texto}`}
      estilo={styles.fila}
    >
      <View style={styles.datos}>
        <Text style={{ color: theme.text, fontWeight: "600" }}>{nombre}</Text>
        <Text style={{ color: theme.textMuted }}>{inv.correo_reciclador}</Text>
      </View>
      <View style={[styles.estado, { backgroundColor: estado.fondo }]}>
        <estado.icono size={14} color={estado.color} />
        <Text style={{ color: estado.color, fontWeight: "700", fontSize: 12 }}>{estado.texto}</Text>
      </View>
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  todo: { gap: 10, paddingVertical: 12 },
  margen: { paddingHorizontal: 16 },
  subtitulo: { fontSize: 12, fontWeight: "700", textTransform: "uppercase", marginTop: 4 },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    padding: 12,
    minHeight: 64,
  },
  invitar: {
    marginHorizontal: 16,
    minHeight: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  datos: { flex: 1, gap: 2 },
  revocar: {
    minWidth: 44,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  estado: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
});
