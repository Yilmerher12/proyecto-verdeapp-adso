import { StyleSheet, Switch, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { Perfil } from "@/auth/SesionProvider";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { DatoDeLectura } from "@/components/DatoDeLectura";
import { Tarjeta } from "@/components/Tarjeta";
import { Espacios } from "@/constants/theme";
import type { FormularioPerfil } from "@/hooks/use-formulario-perfil";
import { useTheme } from "@/hooks/use-theme";
import {
  APELLIDOS_MAX_LENGTH,
  ASOCIACION_MAX_LENGTH,
  NOMBRE_MAX_LENGTH,
  soloDigitos,
  TELEFONO_MAX_LENGTH,
} from "@/validacion/perfil";

// ¿Qué? Los campos de editar el perfil: nombre, apellidos y teléfono; el Reciclador además su asociación y si su teléfono aparece en el
//       Directorio. El correo se muestra pero no se puede cambiar.
// ¿Para qué? Es el modo edición de ProfilePage en la web. Solo dibuja: lo escrito, los errores y `guardar` vienen de
//           `useFormularioPerfil`, porque «Cancelar» y «Guardar» están en la barra de la pantalla (issue #880).
// ¿Impacto? Si guardar falla, muestra el motivo debajo de los campos y conserva lo escrito.
export function FormularioDePerfil({ perfil, f }: { perfil: Perfil; f: FormularioPerfil }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const esReciclador = perfil.role_id === 3;

  return (
    <View style={styles.formulario}>
      <CampoDeTexto
        alCambiar={f.nombre.alCambiar}
        error={f.nombre.error}
        etiqueta={t("profile.fields.firstName")}
        maxLength={NOMBRE_MAX_LENGTH}
        onBlur={f.nombre.alSalir}
        valor={f.nombre.valor}
      />
      <CampoDeTexto
        alCambiar={f.apellidos.alCambiar}
        error={f.apellidos.error}
        etiqueta={t("profile.fields.lastName")}
        maxLength={APELLIDOS_MAX_LENGTH}
        onBlur={f.apellidos.alSalir}
        valor={f.apellidos.valor}
      />
      <CampoDeTexto
        alCambiar={(texto) => f.telefono.alCambiar(soloDigitos(texto))}
        error={f.telefono.error}
        etiqueta={t("common.phone")}
        keyboardType="number-pad"
        maxLength={TELEFONO_MAX_LENGTH}
        onBlur={f.telefono.alSalir}
        placeholder={t("profile.phonePlaceholder")}
        valor={f.telefono.valor}
      />

      {esReciclador && (
        <>
          <CampoDeTexto
            alCambiar={f.asociacion.alCambiar}
            etiqueta={t("profile.fields.association")}
            maxLength={ASOCIACION_MAX_LENGTH}
            placeholder={t("profile.associationPlaceholder")}
            valor={f.asociacion.valor}
          />
          <Tarjeta estilo={styles.consentimiento}>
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
              onValueChange={f.cambiarMostrarContacto}
              value={f.mostrarContacto}
            />
          </Tarjeta>
        </>
      )}

      <View>
        <DatoDeLectura etiqueta={t("common.email")} valor={perfil.email} />
        <Text style={{ color: theme.textMuted, fontSize: 13 }}>{t("profile.emailNote")}</Text>
      </View>

      {!!f.error && (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {f.error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  formulario: { gap: Espacios.l },
  consentimiento: {
    flexDirection: "row",
    alignItems: "center",
    gap: Espacios.m,
    padding: Espacios.m,
  },
  textoConsentimiento: { flex: 1, gap: 2 },
  tituloConsentimiento: { fontSize: 15, fontWeight: "600" },
});
