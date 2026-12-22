import { useRouter } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import type { ReactNode } from "react";
import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useTranslation } from "react-i18next";

import { tipoDeError } from "@/api/tipo-de-error";
import { Ciclos, Opacidades } from "@/constants/animaciones";
import { Espacios, Medidas, Radios } from "@/constants/theme";
import { useReducirMovimiento } from "@/hooks/use-reducir-movimiento";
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

// ¿Qué? Lista o pantalla sin datos: el ícono dentro de un círculo suave del verde de la app, el título y el mensaje. Sin botón.
//       Ejemplo: titulo «Aún no hay avisos», mensaje «Cuando tu conjunto publique uno, lo verás aquí.»
// ¿Para qué? Antes era un ícono y dos textos en gris que se veían apagados, como deshabilitados (rediseño #847, sección 9.8, issue #863).
//           No lleva botón porque repetiría el «+ Nuevo» de la barra de arriba: una sola acción principal por pantalla.
// ¿Impacto? El círculo es el color de acento con poca opacidad (`#RRGGBB` más `24` = 14 %), igual que el prototipo. Si la lista deja
//           crear algo, el mensaje de esa pantalla lo dice; si solo se puede leer, no habla de crear.
export function EstadoVacio({ titulo, mensaje }: { titulo: string; mensaje: string }) {
  const theme = useTheme();
  return (
    <View style={styles.centro}>
      <View style={[styles.circulo, { backgroundColor: `${theme.accent}24` }]}>
        <SymbolView name={{ ios: "tray", android: "inbox" }} tintColor={theme.accent} size={32} />
      </View>
      <Text style={[styles.titulo, { color: theme.text }]}>{titulo}</Text>
      <Text style={[styles.mensaje, { color: theme.textMuted }]}>{mensaje}</Text>
    </View>
  );
}

// ¿Qué? Franja corta que avisa que actualizar falló aunque la lista ya tenía datos, y que lo que se ve puede estar desactualizado.
// ¿Para qué? Al deslizar hacia abajo sin conexión, la lista conservaba lo anterior y no decía nada: parecía actualizada y no lo estaba
//           (issue #873). La pantalla de error de pantalla completa solo sirve cuando no hay nada que mostrar.
// ¿Impacto? No quita la lista ni pide reintentar: deslizar de nuevo ya es el reintento. Se va sola cuando una actualización sale bien.
//           El lector de pantalla la anuncia sin interrumpir (`accessibilityLiveRegion="polite"`).
export function AvisoDeActualizacion() {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      style={[styles.avisoActualizar, { backgroundColor: theme.errorSoft }]}
    >
      <Text style={{ color: theme.error }}>{t("estados.noSePudoActualizar")}</Text>
    </View>
  );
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

// ¿Qué? Silueta de lo que va a aparecer mientras carga por primera vez, con tres formas: `tarjeta` (por defecto: una tarjeta con un título y dos
//       líneas), `fila` (una barra de 44 px, como una fila de auditoría) y `grafica` (una tarjeta con barras de distinta altura). Late despacio
//       (un ciclo cada 1,2 s) y, con «Reducir movimiento» activado, se queda quieta.
// ¿Para qué? Antes eran siempre cuatro barras lisas de 72 px, sin movimiento: al terminar de cargar, las tarjetas reales medían otra cosa y el contenido
//           «saltaba», y quietas parecían una pantalla congelada (rediseño #847, sección 9.8, issue #863).
// ¿Impacto? Con `fila` cada barra mide 44 px más 12 de espacio (56 px por fila, lo mismo que una fila de auditoría) y no lleva margen propio, para usarla
//           dentro de una pantalla que ya tiene el suyo (issue #843). `tarjeta` y `grafica` llevan 16 de margen. El latido es uno solo para todo el bloque,
//           así que todas las piezas se encienden y se apagan juntas. `filas` no cuenta en `grafica` (es una sola tarjeta).
const ALTURAS_BARRAS = [0.5, 0.8, 0.65, 0.95, 0.7, 0.55, 0.85, 0.75];

export function EsqueletoLista({
  filas = 4,
  forma = "tarjeta",
}: {
  filas?: number;
  forma?: "tarjeta" | "fila" | "grafica";
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const quieto = useReducirMovimiento();
  const opacidad = useSharedValue(1);
  const estiloLatido = useAnimatedStyle(() => ({ opacity: opacidad.get() }));

  useEffect(() => {
    if (quieto) {
      opacidad.set(1);
      return;
    }
    const medio = Ciclos.pulso / 2;
    opacidad.set(
      withRepeat(
        withSequence(
          withTiming(Opacidades.esqueleto, { duration: medio }),
          withTiming(1, { duration: medio }),
        ),
        -1,
      ),
    );
  }, [quieto, opacidad]);

  const linea = (ancho: `${number}%`, alto: number) => (
    <View style={{ width: ancho, height: alto, borderRadius: 6, backgroundColor: theme.inset }} />
  );

  return (
    <Animated.View
      accessible
      accessibilityLabel={t("common.loading")}
      accessibilityRole="progressbar"
      style={[styles.lista, forma === "fila" && styles.listaCompacta, estiloLatido]}
    >
      {forma === "grafica" ? (
        <View style={[styles.tarjeta, { backgroundColor: theme.card }]}>
          {linea("45%", 14)}
          <View style={styles.barras}>
            {ALTURAS_BARRAS.map((altura, i) => (
              <View
                key={i}
                style={[styles.barra, { height: `${altura * 100}%`, backgroundColor: theme.inset }]}
              />
            ))}
          </View>
        </View>
      ) : (
        Array.from({ length: filas }, (_, i) =>
          forma === "fila" ? (
            <View
              key={i}
              style={[styles.fila, styles.filaCompacta, { backgroundColor: theme.inset }]}
            />
          ) : (
            <View key={i} style={[styles.tarjeta, { backgroundColor: theme.card }]}>
              {linea("60%", 14)}
              {linea("90%", 10)}
              {linea("35%", 10)}
            </View>
          ),
        )
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 8 },
  circulo: {
    width: Medidas.circuloVacio,
    height: Medidas.circuloVacio,
    borderRadius: Radios.pildora,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Espacios.xs,
  },
  avisoActualizar: {
    borderRadius: Radios.campo,
    padding: Espacios.m,
    marginHorizontal: Espacios.l,
    marginVertical: Espacios.s,
  },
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
  fila: { borderRadius: 12 },
  listaCompacta: { padding: 0 },
  filaCompacta: { height: 44 },
  tarjeta: { borderRadius: Radios.tarjeta, padding: Espacios.l, gap: Espacios.s },
  barras: { height: 120, flexDirection: "row", alignItems: "flex-end", gap: Espacios.s },
  barra: { flex: 1, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
});
