import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { mensajeDeError } from "@/api/mensaje-de-error";
import { ConfirmarSolicitud } from "@/components/ConfirmarSolicitud";
import { FichaPuntoAcopio } from "@/components/FichaPuntoAcopio";
import { useTheme } from "@/hooks/use-theme";
import {
  avisarCambioDePuntos,
  darDeBajaPunto,
  eliminarPuntoParaSiempre,
  reactivarPunto,
} from "@/puntos/admin";
import type { PuntoAdmin } from "@/puntos/reglas";

type Accion = "baja" | "reactivar" | "eliminar";

// ¿Qué? El punto de acopio completo, en su propia pantalla: la ficha del Directorio (foto, dirección con «Cómo llegar», contacto), su estado
//       y las acciones apiladas de ancho completo: «Editar» (la principal), «Dar de baja» (o «Reactivar» si ya está de baja) y «Eliminar definitivamente», en rojo
//       y separado de las demás.
// ¿Para qué? Es la fila abierta de `AdminPuntosAcopioPage.tsx` de la web, en pantalla aparte (sección 8.2 del prototipo). Las tres acciones
//           cambian lo que ven los demás roles, así que SIEMPRE piden confirmación. Eliminar avisa que no se puede deshacer y sugiere dar
//           de baja.
// ¿Impacto? Al salir bien, se avisa a la lista (`avisarCambioDePuntos`) y se vuelve a ella. Si el servidor rechaza, el motivo sale dentro de
//           la ventana, que no se cierra, para poder reintentar.
export function DetallePuntoAdmin({ punto: p }: { punto: PuntoAdmin }) {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const [accion, setAccion] = useState<Accion | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const k = "puntosAdmin";

  async function confirmar() {
    if (!accion) return;
    setEnviando(true);
    setError(null);
    try {
      if (accion === "baja") await darDeBajaPunto(p.id_punto_acopio);
      else if (accion === "reactivar") await reactivarPunto(p.id_punto_acopio);
      else await eliminarPuntoParaSiempre(p.id_punto_acopio);
      avisarCambioDePuntos(
        t(
          `${k}.avisos.${accion === "baja" ? "baja" : accion === "reactivar" ? "reactivado" : "eliminado"}`,
        ),
      );
      router.back();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t(`${k}.errores.${accion}`), t));
      setEnviando(false);
    }
  }

  const titulos = {
    baja: t(`${k}.confirmar.bajaTitulo`, { nombre: p.nombre }),
    reactivar: t(`${k}.confirmar.reactivarTitulo`, { nombre: p.nombre }),
    eliminar: t(`${k}.confirmar.eliminarTitulo`, { nombre: p.nombre }),
  };
  const cuerpos = {
    baja: t(`${k}.confirmar.bajaCuerpo`),
    reactivar: t(`${k}.confirmar.reactivarCuerpo`),
    eliminar: t(`${k}.confirmar.eliminarCuerpo`),
  };
  const textos = {
    baja: t(`${k}.confirmar.bajaSi`),
    reactivar: t(`${k}.confirmar.reactivarSi`),
    eliminar: t(`${k}.confirmar.eliminarSi`),
  };

  function pedir(a: Accion) {
    setError(null);
    setAccion(a);
  }

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <View style={[styles.chip, styles.conIcono, { backgroundColor: theme.inset }]}>
        <SymbolView
          name={
            p.activo
              ? { ios: "checkmark.circle", android: "check_circle" }
              : { ios: "archivebox", android: "archive" }
          }
          size={14}
          tintColor={p.activo ? theme.link : theme.textMuted}
        />
        <Text style={{ color: p.activo ? theme.text : theme.textMuted, fontWeight: "600" }}>
          {t(p.activo ? `${k}.activo` : `${k}.deBaja`)}
        </Text>
      </View>

      <FichaPuntoAcopio gestion punto={p} />

      <Pressable
        accessibilityRole="button"
        onPress={() =>
          router.push({
            pathname: "/admin-sistema/comentarios-punto",
            params: { id: p.id_punto_acopio },
          })
        }
        style={[styles.comentarios, { borderColor: theme.borderControl }]}
      >
        <Text style={{ color: theme.link, fontSize: 16, fontWeight: "600" }}>
          {t(`${k}.comentarios.ver`)}
        </Text>
        <SymbolView
          name={{ ios: "chevron.right", android: "chevron_right" }}
          size={16}
          tintColor={theme.link}
        />
      </Pressable>

      <View style={styles.acciones}>
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            router.push({
              pathname: "/admin-sistema/editar-punto",
              params: { id: p.id_punto_acopio },
            })
          }
          style={[styles.boton, { backgroundColor: theme.accent, borderColor: theme.accent }]}
        >
          <Text style={[styles.textoBoton, { color: theme.onAccent }]}>
            {t(`${k}.acciones.editar`)}
          </Text>
        </Pressable>
        {p.activo ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => pedir("baja")}
            style={[
              styles.boton,
              { backgroundColor: theme.inset, borderColor: theme.borderControl },
            ]}
          >
            <Text style={[styles.textoBoton, { color: theme.text }]}>
              {t(`${k}.acciones.darDeBaja`)}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => pedir("reactivar")}
            style={[styles.boton, { backgroundColor: theme.accent, borderColor: theme.accent }]}
          >
            <Text style={[styles.textoBoton, { color: theme.onAccent }]}>
              {t(`${k}.acciones.reactivar`)}
            </Text>
          </Pressable>
        )}
        <View style={[styles.separador, { borderColor: theme.border }]} />
        <Pressable
          accessibilityRole="button"
          onPress={() => pedir("eliminar")}
          style={[styles.boton, { backgroundColor: theme.errorSoft, borderColor: theme.error }]}
        >
          <Text style={[styles.textoBoton, { color: theme.error }]}>
            {t(`${k}.acciones.eliminar`)}
          </Text>
        </Pressable>
      </View>

      <ConfirmarSolicitud
        alCancelar={() => setAccion(null)}
        alConfirmar={() => void confirmar()}
        enviando={enviando}
        error={error}
        mensaje={accion ? cuerpos[accion] : undefined}
        peligro={accion !== "reactivar"}
        textoConfirmar={accion ? textos[accion] : ""}
        titulo={accion ? titulos[accion] : ""}
        visible={accion !== null}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 16 },
  chip: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  conIcono: { flexDirection: "row", alignItems: "center", gap: 6 },
  comentarios: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
  },
  acciones: { gap: 10, marginTop: 4 },
  separador: { borderTopWidth: 1, marginVertical: 6 },
  boton: {
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  textoBoton: { fontSize: 16, fontWeight: "600" },
});
