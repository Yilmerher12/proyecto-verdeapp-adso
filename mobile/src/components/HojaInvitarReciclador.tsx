import { useState } from "react";
import { AccessibilityInfo, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { CORREO_MAX_LENGTH, correoValido } from "@/admin-conjunto/correo";
import { api } from "@/api/cliente";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { Boton } from "@/components/Boton";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { HojaInferior } from "@/components/HojaInferior";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La hoja inferior de «Invitar reciclador»: un solo campo, el correo, que deja la invitación como pendiente hasta que se acepte
//       (POST /api/v1/reciclador-conjunto/invitar con `correo_reciclador` e `id_conjunto_residencial`).
// ¿Para qué? Un solo campo no justifica una pantalla entera (issue #945).
// ¿Impacto? «Invitar» está apagado hasta que el correo sea válido. Mientras se envía no se puede cerrar. Si el servidor rechaza, el
//           motivo sale bajo el campo y no se pierde lo escrito. Cerrar no pregunta si se descarta: es un correo, se reescribe.
export function HojaInvitarReciclador({
  visible,
  idConjunto,
  alCerrar,
  alInvitado,
}: {
  visible: boolean;
  idConjunto: string;
  alCerrar: () => void;
  alInvitado: () => Promise<void>;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "adminConjunto.invitar";
  const [correo, setCorreo] = useState("");
  const [tocado, setTocado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const valido = correoValido(correo);
  const errorCorreo = !correo.trim()
    ? t(`${k}.correoRequerido`)
    : !valido
      ? t("auth.register.validation.emailInvalid")
      : undefined;

  function cerrar() {
    setCorreo("");
    setTocado(false);
    setEnviando(false);
    setError(null);
    alCerrar();
  }

  async function invitar() {
    setEnviando(true);
    setError(null);
    try {
      await api.post("/api/v1/reciclador-conjunto/invitar", {
        correo_reciclador: correo.trim(),
        id_conjunto_residencial: idConjunto,
      });
      AccessibilityInfo.announceForAccessibility(t(`${k}.exito`));
      await alInvitado();
      cerrar();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t(`${k}.errorPorDefecto`), t));
      setEnviando(false);
    }
  }

  return (
    <HojaInferior
      alCerrar={enviando ? () => {} : cerrar}
      estiloHoja={styles.hoja}
      visible={visible}
    >
      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
        {t(`${k}.titulo`)}
      </Text>
      <Text style={{ color: theme.textMuted }}>{t(`${k}.pista`)}</Text>
      <CampoDeTexto
        alCambiar={(texto) => {
          setCorreo(texto);
          setError(null);
        }}
        autoComplete="email"
        editable={!enviando}
        error={error ?? (tocado ? errorCorreo : undefined)}
        etiqueta={t("common.email")}
        keyboardType="email-address"
        maxLength={CORREO_MAX_LENGTH}
        onBlur={() => setTocado(true)}
        placeholder={t(`${k}.ejemplo`)}
        valor={correo}
      />
      <View style={styles.botones}>
        <Boton
          alPresionar={cerrar}
          deshabilitado={enviando}
          estilo={styles.boton}
          etiqueta={t("common.cancel")}
          variante="secundario"
        />
        <Boton
          alPresionar={() => void invitar()}
          cargando={enviando}
          deshabilitado={!valido}
          estilo={styles.boton}
          etiqueta={t(`${k}.boton`)}
        />
      </View>
    </HojaInferior>
  );
}

const styles = StyleSheet.create({
  hoja: { paddingHorizontal: 16, paddingBottom: 32, gap: 14 },
  titulo: { fontSize: 18, fontWeight: "700" },
  botones: { flexDirection: "row", gap: 12 },
  boton: { flex: 1 },
});
