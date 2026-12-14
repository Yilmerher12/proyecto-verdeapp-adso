import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { useTranslation } from "react-i18next";

import { cambiarHabilitado, pedirPerfil, type PerfilUsuario } from "@/admin-sistema/api";
import { avisarCambioDeUsuario } from "@/admin-sistema/estado";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { ConfirmarCuenta } from "@/components/ConfirmarCuenta";
import { EsqueletoLista, EstadoDeError } from "@/components/EstadosComunes";
import { FichaUsuario } from "@/components/FichaUsuario";
import { Pantalla } from "@/components/Pantalla";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Pantalla de UN usuario (`/admin-sistema/usuario?correo=...`), la que se abre al tocar su tarjeta en la lista del Inicio: su ficha
//       y un solo botón de ancho completo, «Desactivar» (rojo) o «Activar», siempre con confirmación y un motivo opcional al desactivar.
// ¿Para qué? Es la ficha y las acciones de `AdminDashboard.tsx` de la web (sección 4 del prototipo). La única acción sobre un usuario es
//           cambiar si puede entrar a la app.
// ¿Impacto? Si el cambio sale bien, la ficha se vuelve a pedir, aparece el aviso «Cuenta desactivada.» y se avisa a la lista del Inicio
//           (`avisarCambioDeUsuario`) para que se actualice. Si el servidor rechaza (por ejemplo: «No puedes desactivar tu propia
//           cuenta»), el motivo sale dentro de la ventana y no se pierde lo escrito.
export default function Usuario() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { correo } = useLocalSearchParams<{ correo?: string }>();
  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null);
  const [errorCarga, setErrorCarga] = useState<unknown>(null);
  const [cargando, setCargando] = useState(true);
  const [accion, setAccion] = useState<"desactivar" | "activar" | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [errorCambio, setErrorCambio] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    if (!correo) return;
    try {
      setPerfil(await pedirPerfil(correo));
      setErrorCarga(null);
    } catch (error) {
      setErrorCarga(error);
    } finally {
      setCargando(false);
    }
  }, [correo]);

  // ¿Qué? Pide la ficha al abrir la pantalla. Si la persona sale antes de que llegue la respuesta, se descarta (`vigente`).
  useEffect(() => {
    if (!correo) return;
    let vigente = true;
    pedirPerfil(correo)
      .then((datos) => {
        if (!vigente) return;
        setPerfil(datos);
        setErrorCarga(null);
      })
      .catch((error) => {
        if (vigente) setErrorCarga(error);
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, [correo]);

  async function confirmar(motivo: string) {
    if (!perfil || !accion) return;
    const activar = accion === "activar";
    setEnviando(true);
    setErrorCambio(null);
    try {
      await cambiarHabilitado(perfil.correo_electronico, activar, activar ? undefined : motivo);
    } catch (error) {
      setErrorCambio(mensajeDeError(error, t("adminSistema.ficha.errorCambio"), t));
      setEnviando(false);
      return;
    }
    setEnviando(false);
    setAccion(null);
    setAviso(t(`adminSistema.ficha.${activar ? "activada" : "desactivada"}`));
    avisarCambioDeUsuario(null);
    await cargar();
  }

  const activa = perfil?.habilitado ?? true;

  return (
    <Pantalla>
      <ScrollView contentContainerStyle={styles.contenido}>
        {cargando ? (
          <EsqueletoLista filas={3} />
        ) : !perfil ? (
          <EstadoDeError error={errorCarga} alReintentar={() => void cargar()} />
        ) : (
          <>
            {aviso ? (
              <Text
                accessibilityLiveRegion="polite"
                accessibilityRole="alert"
                style={[styles.aviso, { backgroundColor: theme.inset, color: theme.text }]}
              >
                {aviso}
              </Text>
            ) : null}
            <FichaUsuario perfil={perfil} />
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setErrorCambio(null);
                setAccion(activa ? "desactivar" : "activar");
              }}
              style={[
                styles.boton,
                activa
                  ? { borderColor: theme.error, borderWidth: 1 }
                  : { backgroundColor: theme.accent },
              ]}
            >
              <Text style={[styles.textoBoton, { color: activa ? theme.error : theme.onAccent }]}>
                {t(`adminSistema.ficha.${activa ? "desactivar" : "activar"}`)}
              </Text>
            </Pressable>
          </>
        )}
        {enviando && !accion ? <ActivityIndicator color={theme.accent} /> : null}
      </ScrollView>
      <ConfirmarCuenta
        accion={accion}
        alCancelar={() => setAccion(null)}
        alConfirmar={(motivo) => void confirmar(motivo)}
        correo={perfil?.correo_electronico ?? ""}
        enviando={enviando}
        error={errorCambio}
      />
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 16 },
  aviso: { borderRadius: 8, padding: 12, fontWeight: "600" },
  boton: {
    minHeight: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  textoBoton: { fontSize: 16, fontWeight: "700" },
});
