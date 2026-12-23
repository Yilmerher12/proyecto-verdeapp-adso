import { useEffect, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { api } from "@/api/cliente";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { Chip } from "@/components/Chip";
import { Tarjeta } from "@/components/Tarjeta";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { useTheme } from "@/hooks/use-theme";
import {
  claveBloqueo,
  type ConjuntoAutorizado,
  type EstadoRecicladorConjunto,
  type TipoAviso,
} from "@/reciclador/reglas";
import {
  Check,
  CircleCheck,
  DoorOpen,
  TriangleAlert,
  Truck,
  type LucideIcon,
} from "lucide-react-native";

// ¿Qué? Cada aviso con su texto, su ícono y su color: verde = llegar, ámbar = SHUT lleno, neutro = SHUT libre y oscuro =
//       finalizar. El ícono y el texto siempre acompañan al color.
const ACCIONES = {
  LLEGADA_RECICLADOR: { clave: "llegada", icono: Truck, color: "verde" },
  SHUT_LLENO: { clave: "shutLleno", icono: TriangleAlert, color: "ambar" },
  SHUT_LIBRE: { clave: "shutLibre", icono: CircleCheck, color: "neutro" },
  FINALIZACION_RECICLADOR: { clave: "finalizacion", icono: DoorOpen, color: "oscuro" },
} as const satisfies Record<TipoAviso, { clave: string; icono: LucideIcon; color: string }>;

// ¿Qué? «Tu visita a [conjunto]»: la visita del Reciclador en tres pasos (llegada, estado del SHUT y final de la
//       separación), ofreciendo en cada uno solo el aviso que aplica.
// ¿Para qué? Los avisos llegan a los residentes y al administrador del conjunto elegido; la tarjeta cuenta el orden de la
//           visita (rediseño #847, sección 10.4, issue #888).
// ¿Impacto? Las reglas son las del backend (`claveBloqueo`). Cada aviso pide confirmación y se manda al conjunto que había
//           al abrir la ventana. Si el servidor rechaza, el motivo sale en la tarjeta y se vuelven a pedir los datos. Sin el
//           estado del conjunto (falló la carga) se ofrecen todos los avisos y decide el servidor.
export function BotonesDeAviso({
  conjunto,
  estados,
  alCambiar,
}: {
  conjunto: ConjuntoAutorizado;
  estados: EstadoRecicladorConjunto[];
  alCambiar: () => Promise<void>;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { pedirConfirmacion, ventana } = useConfirmar();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  // ¿Qué? «Notificación enviada» se quita sola a los 5 segundos.
  useEffect(() => {
    if (!aviso) return;
    const reloj = setTimeout(() => setAviso(null), 5000);
    return () => clearTimeout(reloj);
  }, [aviso]);

  const id = conjunto.id_conjunto_residencial;
  const estado = estados.find((e) => e.id_conjunto_residencial === id);
  // ¿Qué? `false` solo si el servidor dijo que no está; sin estado no se apaga ningún paso.
  const porLlegar = estado?.presente === false;

  async function enviar(tipo: TipoAviso, idConjunto: string) {
    setEnviando(true);
    try {
      await api.post("/api/v1/notificaciones/enviar", {
        tipo,
        id_conjunto_residencial: idConjunto,
      });
      setAviso(
        t("inicioReciclador.avisoEnviado", {
          label: t(`inicioReciclador.acciones.${ACCIONES[tipo].clave}`),
        }),
      );
    } catch (e) {
      setError(mensajeDeError(e, t("common.actionError"), t));
    }
    await alCambiar();
    setEnviando(false);
  }

  function pedir(tipo: TipoAviso) {
    setError(null);
    setAviso(null);
    pedirConfirmacion({
      titulo: t(`inicioReciclador.confirmTitulos.${ACCIONES[tipo].clave}`),
      mensaje: t("inicioReciclador.confirmDescripcion", { conjunto: conjunto.nombre_conjunto }),
      confirmar: t("inicioReciclador.enviarAviso"),
      alConfirmar: () => void enviar(tipo, id),
    });
  }

  function boton(tipo: TipoAviso) {
    const { clave, icono: Icono, color } = ACCIONES[tipo];
    const razon = claveBloqueo(tipo, estado);
    const apagado = razon !== null || enviando;
    const colores = {
      verde: { fondo: theme.accent, texto: theme.onAccent },
      ambar: { fondo: theme.warning, texto: theme.onWarning },
      neutro: { fondo: theme.secundario, texto: theme.text },
      oscuro: { fondo: theme.text, texto: theme.background },
    }[color];
    const texto = razon !== null ? theme.textMuted : colores.texto;
    return (
      <View style={styles.accion}>
        <Pressable
          accessibilityRole="button"
          accessibilityHint={razon ? t(`inicioReciclador.razon.${razon}`) : undefined}
          accessibilityState={{ disabled: apagado }}
          disabled={apagado}
          onPress={() => pedir(tipo)}
          style={[
            styles.boton,
            razon !== null
              ? { backgroundColor: theme.inset, borderColor: theme.border, borderWidth: 1 }
              : { backgroundColor: colores.fondo, opacity: enviando ? 0.5 : 1 },
          ]}
        >
          <Icono size={20} color={texto} />
          <Text style={[styles.textoBoton, { color: texto }]}>
            {t(`inicioReciclador.acciones.${clave}`)}
          </Text>
        </Pressable>
        {razon ? (
          <Text style={{ color: theme.textMuted, fontSize: 13 }}>
            {t(`inicioReciclador.razon.${razon}`)}
          </Text>
        ) : null}
      </View>
    );
  }

  const bloqueadoHastaLlegar = (
    <Text style={{ color: theme.textMuted }}>{t("inicioReciclador.razon.debesLlegarPrimero")}</Text>
  );

  return (
    <Tarjeta estilo={styles.tarjeta}>
      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
        {t("inicioReciclador.visita.titulo", { conjunto: conjunto.nombre_conjunto })}
      </Text>

      <Paso numero={1} hecho={estado?.presente} titulo={t("inicioReciclador.visita.llegada")}>
        {estado?.presente ? (
          <Text style={{ color: theme.textMuted }}>{t("inicioReciclador.visita.yaAvisaste")}</Text>
        ) : (
          boton("LLEGADA_RECICLADOR")
        )}
      </Paso>

      <Paso
        numero={2}
        apagado={porLlegar}
        titulo={t("inicioReciclador.visita.shut")}
        etiqueta={
          estado ? (
            <Chip
              icono={estado.shut_lleno ? TriangleAlert : CircleCheck}
              texto={t(`inicioReciclador.visita.${estado.shut_lleno ? "lleno" : "libre"}`)}
              tono={estado.shut_lleno ? "aviso" : "neutro"}
            />
          ) : null
        }
      >
        {porLlegar ? (
          bloqueadoHastaLlegar
        ) : (
          <>
            {!estado?.shut_lleno && boton("SHUT_LLENO")}
            {(!estado || estado.shut_lleno) && boton("SHUT_LIBRE")}
          </>
        )}
      </Paso>

      <Paso numero={3} apagado={porLlegar} titulo={t("inicioReciclador.visita.final")}>
        {porLlegar ? bloqueadoHastaLlegar : boton("FINALIZACION_RECICLADOR")}
      </Paso>

      {error ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {error}
        </Text>
      ) : null}
      <Text accessibilityLiveRegion="polite" style={{ color: theme.accent, fontWeight: "600" }}>
        {aviso ?? ""}
      </Text>
      {ventana}
    </Tarjeta>
  );
}

// ¿Qué? Un paso de la visita: su número (o un chulo si ya está hecho), su título y lo que se puede hacer en él.
function Paso({
  numero,
  titulo,
  etiqueta,
  hecho = false,
  apagado = false,
  children,
}: {
  numero: number;
  titulo: string;
  etiqueta?: ReactNode;
  hecho?: boolean;
  apagado?: boolean;
  children: ReactNode;
}) {
  const theme = useTheme();
  const activo = !hecho && !apagado;
  return (
    <View style={styles.paso}>
      <View style={[styles.numero, { backgroundColor: activo ? theme.accent : theme.inset }]}>
        {hecho ? (
          <Check size={16} color={theme.text} />
        ) : (
          <Text style={{ color: activo ? theme.onAccent : theme.textMuted, fontWeight: "700" }}>
            {numero}
          </Text>
        )}
      </View>
      <View style={styles.cuerpo}>
        <View style={styles.cabecera}>
          <Text style={[styles.tituloPaso, { color: apagado ? theme.textMuted : theme.text }]}>
            {titulo}
          </Text>
          {etiqueta}
        </View>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: { padding: 16, gap: 16 },
  titulo: { fontSize: 18, fontWeight: "700" },
  paso: { flexDirection: "row", gap: 12 },
  numero: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  cuerpo: { flex: 1, gap: 8 },
  cabecera: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    minHeight: 28,
  },
  tituloPaso: { fontSize: 16, fontWeight: "700" },
  accion: { gap: 4 },
  boton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 52,
    borderRadius: 999,
    paddingHorizontal: 16,
  },
  textoBoton: { fontSize: 16, fontWeight: "700", flexShrink: 1 },
});
