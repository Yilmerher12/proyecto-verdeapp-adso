import { isAxiosError } from "axios";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import type { Perfil } from "@/auth/SesionProvider";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { DatoDeLectura } from "@/components/DatoDeLectura";
import { useTheme } from "@/hooks/use-theme";
import {
  APELLIDOS_MAX_LENGTH,
  ASOCIACION_MAX_LENGTH,
  motivoDeNombre,
  NOMBRE_MAX_LENGTH,
  soloDigitos,
  telefonoValido,
  TELEFONO_MAX_LENGTH,
} from "@/validacion/perfil";

type Cuerpo = components["schemas"]["UpdateProfileBody"];

// ¿Qué? Convierte el error de guardar en el texto que ve la persona.
function mensajeDeGuardado(error: unknown, t: ReturnType<typeof useTranslation>["t"]): string {
  if (!isAxiosError(error)) return t("common.saveError");
  if (!error.response) return t("serverError.message");
  if (error.response.status === 429) return t("common.tooManyRequests");
  const detalle = error.response.data?.detail;
  return typeof detalle === "string" ? detalle : t("common.saveError");
}

// ¿Qué? El formulario de editar el perfil: nombre, apellidos y teléfono; el Reciclador además su asociación y
//       si su teléfono aparece en el Directorio. El correo se muestra pero no se puede cambiar.
// ¿Para qué? Es el modo edición de ProfilePage en la web. Cada campo se valida al salir de él y todos juntos
//           al guardar.
// ¿Impacto? Al guardar bien llama a `alGuardar` (la pantalla recarga el perfil y sale del modo edición). Si falla,
//           el formulario conserva lo escrito y muestra el motivo.
export function FormularioDePerfil({
  perfil,
  alCancelar,
  alGuardar,
}: {
  perfil: Perfil;
  alCancelar: () => void;
  alGuardar: () => Promise<void>;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const esReciclador = perfil.role_id === 3;
  const telefonoInicial =
    perfil.numero_telefonico === "No registrado" || perfil.numero_telefonico === "N/A"
      ? ""
      : perfil.numero_telefonico;

  const [nombre, setNombre] = useState(perfil.first_name);
  const [apellidos, setApellidos] = useState(perfil.last_name);
  const [telefono, setTelefono] = useState(telefonoInicial);
  const [asociacion, setAsociacion] = useState(perfil.asociacion ?? "");
  const [mostrarContacto, setMostrarContacto] = useState(perfil.mostrar_contacto_directorio);
  const [tocados, setTocados] = useState({ nombre: false, apellidos: false, telefono: false });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const textoDeNombre = (valor: string, esNombre: boolean): string | undefined => {
    const motivo = motivoDeNombre(valor, esNombre ? NOMBRE_MAX_LENGTH : APELLIDOS_MAX_LENGTH);
    if (!motivo) return undefined;
    if (motivo === "requerido")
      return t(
        esNombre ? "profile.validation.firstNameRequired" : "profile.validation.lastNameRequired",
      );
    if (motivo === "formato") return t("auth.register.validation.nameFormat");
    if (motivo === "largo")
      return t(
        esNombre ? "auth.register.validation.firstNameMax" : "auth.register.validation.lastNameMax",
        {
          max: esNombre ? NOMBRE_MAX_LENGTH : APELLIDOS_MAX_LENGTH,
        },
      );
    return t(
      esNombre ? "auth.register.validation.firstNameMin" : "auth.register.validation.lastNameMin",
    );
  };

  const errorNombre = textoDeNombre(nombre, true);
  const errorApellidos = textoDeNombre(apellidos, false);
  const errorTelefono = telefonoValido(telefono) ? undefined : t("profile.validation.phoneInvalid");
  const hayErrores = !!(errorNombre || errorApellidos || errorTelefono);

  const tocar = (campo: keyof typeof tocados) => setTocados((p) => ({ ...p, [campo]: true }));
  const cambiar = (poner: (texto: string) => void) => (texto: string) => {
    poner(texto);
    setError(null);
  };

  async function guardar() {
    // Al intentar guardar se muestran los errores de todos los campos, aunque no se hayan tocado.
    setTocados({ nombre: true, apellidos: true, telefono: true });
    if (hayErrores) return;
    setGuardando(true);
    setError(null);
    const cuerpo: Cuerpo = {
      nombre: nombre.trim(),
      apellidos: apellidos.trim(),
      numero_telefonico: telefono.trim() || null,
      asociacion: esReciclador ? asociacion.trim() || null : null,
      mostrar_contacto_directorio: esReciclador ? mostrarContacto : false,
    };
    try {
      await api.put("/api/v1/users/me", cuerpo);
      await alGuardar();
    } catch (e) {
      setError(mensajeDeGuardado(e, t));
      setGuardando(false);
    }
  }

  return (
    <View style={styles.formulario}>
      <CampoDeTexto
        alCambiar={cambiar(setNombre)}
        error={tocados.nombre ? errorNombre : undefined}
        etiqueta={t("profile.fields.firstName")}
        maxLength={NOMBRE_MAX_LENGTH}
        onBlur={() => tocar("nombre")}
        valor={nombre}
      />
      <CampoDeTexto
        alCambiar={cambiar(setApellidos)}
        error={tocados.apellidos ? errorApellidos : undefined}
        etiqueta={t("profile.fields.lastName")}
        maxLength={APELLIDOS_MAX_LENGTH}
        onBlur={() => tocar("apellidos")}
        valor={apellidos}
      />
      <CampoDeTexto
        alCambiar={cambiar((texto) => setTelefono(soloDigitos(texto)))}
        error={tocados.telefono ? errorTelefono : undefined}
        etiqueta={t("common.phone")}
        keyboardType="number-pad"
        maxLength={TELEFONO_MAX_LENGTH}
        onBlur={() => tocar("telefono")}
        placeholder={t("profile.phonePlaceholder")}
        valor={telefono}
      />

      {esReciclador && (
        <>
          <CampoDeTexto
            alCambiar={cambiar(setAsociacion)}
            etiqueta={t("profile.fields.association")}
            maxLength={ASOCIACION_MAX_LENGTH}
            placeholder={t("profile.associationPlaceholder")}
            valor={asociacion}
          />
          <View
            style={[
              styles.consentimiento,
              { borderColor: theme.border, backgroundColor: theme.card },
            ]}
          >
            <View style={styles.textoConsentimiento}>
              <Text style={[styles.tituloConsentimiento, { color: theme.text }]}>
                {t("profile.fields.directoryConsent")}
              </Text>
              <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                {t("profile.fields.directoryConsentHint")}
              </Text>
            </View>
            <Switch
              accessibilityLabel={t("profile.fields.directoryConsent")}
              onValueChange={(valor) => {
                setMostrarContacto(valor);
                setError(null);
              }}
              value={mostrarContacto}
            />
          </View>
        </>
      )}

      <View>
        <DatoDeLectura etiqueta={t("common.email")} valor={perfil.email} />
        <Text style={{ color: theme.textMuted, fontSize: 13 }}>{t("profile.emailNote")}</Text>
      </View>

      {!!error && (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {error}
        </Text>
      )}

      <View style={styles.botones}>
        <Pressable
          accessibilityRole="button"
          disabled={guardando}
          onPress={alCancelar}
          style={[
            styles.boton,
            { backgroundColor: theme.inset, borderColor: theme.borderControl, borderWidth: 1 },
          ]}
        >
          <Text style={[styles.textoBoton, { color: theme.text }]}>{t("common.cancel")}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: guardando }}
          disabled={guardando}
          onPress={guardar}
          style={[styles.boton, { backgroundColor: theme.accent, opacity: guardando ? 0.5 : 1 }]}
        >
          {guardando ? (
            <ActivityIndicator color={theme.onAccent} />
          ) : (
            <Text style={[styles.textoBoton, { color: theme.onAccent }]}>
              {t("profile.saveChanges")}
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  formulario: { gap: 16 },
  consentimiento: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  textoConsentimiento: { flex: 1, gap: 2 },
  tituloConsentimiento: { fontSize: 15, fontWeight: "600" },
  botones: { flexDirection: "row", gap: 12 },
  boton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    minHeight: 48,
  },
  textoBoton: { fontSize: 16, fontWeight: "600" },
});
