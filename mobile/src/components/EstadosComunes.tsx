import { useRouter } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { tipoDeError } from "@/api/tipo-de-error";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Los estados que comparten todas las pantallas cuando no hay nada que mostrar (docs/gestion-proyecto/
//       prototipo-navegacion-base-movil.md, sección 5): vacío, error del servidor con «Reintentar», sin permiso
//       y cargando (silueta). «Sin conexión» no está aquí: es la franja roja (FranjaSinConexion).
// ¿Para qué? Que cada pantalla diga lo mismo con las mismas palabras y se comporte igual. Una lista que llega
//           vacía NO es un error: EstadoVacio explica qué irá ahí.
// ¿Impacto? Los textos de «vacío» los pone cada pantalla (ya traducidos), porque dependen de lo que falte.
function Mensaje({
  icono,
  titulo,
  mensaje,
  children,
}: {
  icono: SymbolViewProps["name"];
  titulo: string;
  mensaje: string;
  children?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={styles.centro}>
      <SymbolView name={icono} tintColor={theme.textMuted} size={40} />
      <Text style={[styles.titulo, { color: theme.text }]}>{titulo}</Text>
      <Text style={[styles.mensaje, { color: theme.textMuted }]}>{mensaje}</Text>
      {children}
    </View>
  );
}

function Boton({ texto, alTocar }: { texto: string; alTocar: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={alTocar}
      style={[styles.boton, { backgroundColor: theme.accent }]}
    >
      <Text style={[styles.textoBoton, { color: theme.onAccent }]}>{texto}</Text>
    </Pressable>
  );
}

// ¿Qué? Lista o pantalla sin datos. Ejemplo: titulo «Aún no hay avisos», mensaje «Cuando tu conjunto publique uno, lo verás aquí.»
export function EstadoVacio({ titulo, mensaje }: { titulo: string; mensaje: string }) {
  return <Mensaje icono={{ ios: "tray", android: "inbox" }} titulo={titulo} mensaje={mensaje} />;
}

// ¿Qué? El servidor respondió 5xx: mensaje y botón «Reintentar».
export function EstadoErrorServidor({ alReintentar }: { alReintentar: () => void }) {
  const { t } = useTranslation();
  return (
    <Mensaje
      icono={{ ios: "exclamationmark.triangle", android: "warning" }}
      titulo={t("estados.errorServidorTitulo")}
      mensaje={t("estados.errorServidorMensaje")}
    >
      <Boton texto={t("estados.reintentar")} alTocar={alReintentar} />
    </Mensaje>
  );
}

// ¿Qué? El servidor respondió 403: la persona no tiene acceso a esta pantalla. El botón vuelve a la anterior.
export function EstadoSinPermiso() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <Mensaje
      icono={{ ios: "lock", android: "lock" }}
      titulo={t("estados.sinPermisoTitulo")}
      mensaje={t("estados.sinPermisoMensaje")}
    >
      <Boton texto={t("common.back")} alTocar={() => router.back()} />
    </Mensaje>
  );
}

// ¿Qué? Elige el estado que corresponde al error de una petición: 403 → sin permiso; 5xx → error del servidor;
//       sin respuesta u otro (404, por ejemplo) → «No se pudo cargar» con «Reintentar» (la franja roja ya
//       avisa si es por falta de conexión).
export function EstadoDeError({
  error,
  alReintentar,
}: {
  error: unknown;
  alReintentar: () => void;
}) {
  const { t } = useTranslation();
  const tipo = tipoDeError(error);
  if (tipo === "sin-permiso") return <EstadoSinPermiso />;
  if (tipo === "servidor") return <EstadoErrorServidor alReintentar={alReintentar} />;
  return (
    <Mensaje
      icono={{ ios: "exclamationmark.triangle", android: "warning" }}
      titulo={t("estados.noSePudoCargar")}
      mensaje={t("common.loadError")}
    >
      <Boton texto={t("estados.reintentar")} alTocar={alReintentar} />
    </Mensaje>
  );
}

// ¿Qué? Silueta de una lista mientras carga por primera vez. Sin animación, para no molestar a quien la
//       desactiva en su teléfono.
export function EsqueletoLista({ filas = 4 }: { filas?: number }) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View
      accessible
      accessibilityLabel={t("common.loading")}
      accessibilityRole="progressbar"
      style={styles.lista}
    >
      {Array.from({ length: filas }, (_, i) => (
        <View key={i} style={[styles.fila, { backgroundColor: theme.inset }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 8 },
  titulo: { fontSize: 18, fontWeight: "600", textAlign: "center" },
  mensaje: { textAlign: "center" },
  boton: {
    marginTop: 16,
    minHeight: 48,
    minWidth: 160,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    paddingHorizontal: 16,
  },
  textoBoton: { fontSize: 16, fontWeight: "600" },
  lista: { padding: 16, gap: 12 },
  fila: { height: 72, borderRadius: 12 },
});
