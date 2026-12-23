import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { mensajeDeError } from "@/api/mensaje-de-error";
import { Fila } from "@/components/Fila";
import { FichaPuntoAcopio } from "@/components/FichaPuntoAcopio";
import { HojaInferior } from "@/components/HojaInferior";
import { Tarjeta } from "@/components/Tarjeta";
import { VentanaConfirmacion } from "@/components/VentanaConfirmacion";
import { Tiempos } from "@/constants/animaciones";
import { Espacios, Medidas } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import {
  avisarCambioDePuntos,
  darDeBajaPunto,
  eliminarPuntoParaSiempre,
  reactivarPunto,
} from "@/puntos/admin";
import type { PuntoAdmin } from "@/puntos/reglas";
import {
  Archive,
  ArchiveRestore,
  ChevronRight,
  CircleCheck,
  EllipsisVertical,
  Trash2,
} from "lucide-react-native";

type Accion = "baja" | "reactivar" | "eliminar";

// ¿Qué? El punto de acopio completo, en su propia pantalla: la ficha del Directorio en tarjetas con su estado, sin «Cómo llegar», y la
//       gestión en la barra de arriba: «Editar» como enlace y un menú «⋯» que abre una hoja con «Dar de baja» (o «Reactivar») y
//       «Eliminar definitivamente» (issue #898).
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
  const [menu, setMenu] = useState(false);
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

  // ¿Qué? La ventana se abre cuando la hoja ya bajó: iPhone no muestra dos ventanas a la vez.
  function pedir(a: Accion) {
    setMenu(false);
    setError(null);
    setTimeout(() => setAccion(a), Tiempos.hoja + 50);
  }

  const opciones = [
    p.activo
      ? { id: "baja" as const, Icono: Archive, texto: t(`${k}.acciones.darDeBaja`) }
      : { id: "reactivar" as const, Icono: ArchiveRestore, texto: t(`${k}.acciones.reactivar`) },
    { id: "eliminar" as const, Icono: Trash2, texto: t(`${k}.acciones.eliminar`) },
  ];

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={styles.barra}>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push({
                    pathname: "/admin-sistema/editar-punto",
                    params: { id: p.id_punto_acopio },
                  })
                }
                style={styles.botonBarra}
              >
                <Text style={[styles.editar, { color: theme.link }]}>
                  {t(`${k}.acciones.editar`)}
                </Text>
              </Pressable>
              <Pressable
                accessibilityLabel={t(`${k}.acciones.mas`)}
                accessibilityRole="button"
                onPress={() => setMenu(true)}
                style={styles.botonBarra}
              >
                <EllipsisVertical color={theme.text} size={22} />
              </Pressable>
            </View>
          ),
        }}
      />

      <FichaPuntoAcopio
        estado={
          <View style={[styles.chip, styles.conIcono, { backgroundColor: theme.inset }]}>
            {p.activo ? (
              <CircleCheck size={14} color={theme.link} />
            ) : (
              <Archive size={14} color={theme.textMuted} />
            )}
            <Text style={{ color: p.activo ? theme.text : theme.textMuted, fontWeight: "600" }}>
              {t(p.activo ? `${k}.activo` : `${k}.deBaja`)}
            </Text>
          </View>
        }
        gestion
        punto={p}
      />

      <Tarjeta
        accesibilidad={t(`${k}.comentarios.ver`)}
        alPresionar={() =>
          router.push({
            pathname: "/admin-sistema/comentarios-punto",
            params: { id: p.id_punto_acopio },
          })
        }
        estilo={styles.comentarios}
      >
        <Text style={[styles.tituloFila, { color: theme.text }]}>{t(`${k}.comentarios.ver`)}</Text>
        <ChevronRight size={18} color={theme.textMuted} />
      </Tarjeta>

      <HojaInferior alCerrar={() => setMenu(false)} estiloHoja={styles.hoja} visible={menu}>
        <Text accessibilityRole="header" style={[styles.tituloHoja, { color: theme.text }]}>
          {p.nombre}
        </Text>
        {opciones.map(({ id, Icono, texto }, i) => (
          <Fila key={id} primera={i === 0}>
            <Pressable
              accessibilityHint={t(`${k}.acciones.${id}Detalle`)}
              accessibilityLabel={texto}
              accessibilityRole="button"
              onPress={() => pedir(id)}
              style={styles.opcion}
            >
              <View style={[styles.icono, { backgroundColor: theme.inset }]}>
                <Icono size={18} color={theme.link} />
              </View>
              <View style={styles.textos}>
                <Text style={[styles.tituloFila, { color: theme.text }]}>{texto}</Text>
                <Text style={[styles.detalle, { color: theme.textMuted }]}>
                  {t(`${k}.acciones.${id}Detalle`)}
                </Text>
              </View>
              <ChevronRight size={18} color={theme.textMuted} />
            </Pressable>
          </Fila>
        ))}
      </HojaInferior>

      <VentanaConfirmacion
        alCancelar={() => setAccion(null)}
        alConfirmar={() => void confirmar()}
        color={accion === "reactivar" ? "verde" : "rojo"}
        confirmar={accion ? textos[accion] : ""}
        enviando={enviando}
        error={error}
        mensaje={accion ? cuerpos[accion] : undefined}
        titulo={accion ? titulos[accion] : ""}
        visible={accion !== null}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 12 },
  chip: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  conIcono: { flexDirection: "row", alignItems: "center", gap: 6 },
  comentarios: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  barra: { flexDirection: "row", alignItems: "center", paddingRight: Espacios.s },
  botonBarra: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: Espacios.s,
    alignItems: "center",
    justifyContent: "center",
  },
  editar: { fontSize: 16, fontWeight: "600" },
  hoja: { paddingHorizontal: Espacios.l, paddingBottom: Espacios.xl },
  tituloHoja: { fontSize: 17, fontWeight: "700", paddingBottom: Espacios.s },
  opcion: {
    flexDirection: "row",
    alignItems: "center",
    gap: Espacios.m,
    minHeight: Medidas.alturaTactil,
    paddingVertical: Espacios.s,
  },
  icono: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  textos: { flex: 1 },
  tituloFila: { fontSize: 15, fontWeight: "600" },
  detalle: { fontSize: 12 },
});
