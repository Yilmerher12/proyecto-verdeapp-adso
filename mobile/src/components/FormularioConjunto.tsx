import { useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTranslation } from "react-i18next";

import { api } from "@/api/cliente";
import { mensajeDeError } from "@/api/mensaje-de-error";
import type { ConjuntoAdministrado } from "@/admin-conjunto/cobertura";
import {
  NIT_MAX_LENGTH,
  TOTAL_APARTAMENTOS_MAX,
  totalDeApartamentos,
} from "@/admin-conjunto/validacion";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { useTheme } from "@/hooks/use-theme";
import { soloDigitos } from "@/validacion/perfil";

// ¿Qué? El formulario de «Editar datos del conjunto»: NIT y cantidad de apartamentos, los dos opcionales.
// ¿Para qué? Es `EditarConjuntoModal.tsx` de la web, en pantalla completa. Se guarda con `PATCH …/mis-conjuntos/{id}`.
// ¿Impacto? Se mandan siempre los dos datos: uno vacío se manda como `null` y el backend lo borra («sin definir»). «Apartamentos» solo
//           acepta dígitos y debe ser un entero entre 1 y el máximo; se valida al salir del campo y al guardar. Si guardar falla, no se
//           pierde lo escrito y se dice el motivo. Al guardar bien se avisa a los lectores de pantalla y se llama a `alGuardado`.
export function FormularioConjunto({
  conjunto,
  alCancelar,
  alGuardado,
}: {
  conjunto: ConjuntoAdministrado;
  alCancelar: () => void;
  alGuardado: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "adminConjunto.editForm";
  const [nit, setNit] = useState(conjunto.nit ?? "");
  const [total, setTotal] = useState(
    conjunto.total_apartamentos ? String(conjunto.total_apartamentos) : "",
  );
  const [tocado, setTocado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const valorTotal = totalDeApartamentos(total);
  const errorTotal =
    valorTotal === "invalido" ? t(`${k}.totalInvalid`, { max: TOTAL_APARTAMENTOS_MAX }) : undefined;

  async function guardar() {
    setTocado(true);
    if (valorTotal === "invalido") return;
    setGuardando(true);
    setError(null);
    try {
      await api.patch(`/api/v1/conjunto-panel/mis-conjuntos/${conjunto.id_conjunto_residencial}`, {
        nit: nit.trim() || null,
        total_apartamentos: valorTotal,
      });
      AccessibilityInfo.announceForAccessibility(t(`${k}.successMessage`));
      alGuardado();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t(`${k}.errorMessage`), t));
      setGuardando(false);
    }
  }

  return (
    <View style={styles.formulario}>
      <Text style={{ color: theme.textMuted, fontSize: 13 }}>{t(`${k}.optionalHint`)}</Text>
      <CampoDeTexto
        alCambiar={(texto) => {
          setNit(texto);
          setError(null);
        }}
        etiqueta={t(`${k}.nit`)}
        maxLength={NIT_MAX_LENGTH}
        valor={nit}
      />
      <CampoDeTexto
        alCambiar={(texto) => {
          setTotal(soloDigitos(texto));
          setError(null);
        }}
        ayuda={t(`${k}.totalHelp`)}
        error={tocado ? errorTotal : undefined}
        etiqueta={t(`${k}.totalApartments`)}
        keyboardType="number-pad"
        maxLength={String(TOTAL_APARTAMENTOS_MAX).length}
        onBlur={() => setTocado(true)}
        valor={total}
      />

      {error ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {error}
        </Text>
      ) : null}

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
          accessibilityState={{ disabled: guardando, busy: guardando }}
          disabled={guardando}
          onPress={() => void guardar()}
          style={[styles.boton, { backgroundColor: theme.accent, opacity: guardando ? 0.5 : 1 }]}
        >
          {guardando ? (
            <ActivityIndicator color={theme.onAccent} />
          ) : (
            <Text style={[styles.textoBoton, { color: theme.onAccent }]}>{t("common.save")}</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  formulario: { gap: 16 },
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
