import { useState } from "react";
import { AccessibilityInfo, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { ConjuntoAdministrado } from "@/admin-conjunto/cobertura";
import {
  NIT_MAX_LENGTH,
  TOTAL_APARTAMENTOS_MAX,
  totalDeApartamentos,
} from "@/admin-conjunto/validacion";
import { api } from "@/api/cliente";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { Boton } from "@/components/Boton";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { HojaInferior } from "@/components/HojaInferior";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { Tiempos } from "@/constants/animaciones";
import { useTheme } from "@/hooks/use-theme";
import { alBajarElTeclado } from "@/teclado/al-bajar-teclado";
import { soloDigitos } from "@/validacion/perfil";

// ¿Qué? La hoja inferior de «Editar datos del conjunto»: NIT y cantidad de apartamentos, los dos opcionales
//       (PATCH /api/v1/conjunto-panel/mis-conjuntos/{id}).
// ¿Para qué? Dos campos no justifican una pantalla entera, y así se ve detrás cómo cambia la cobertura (issue #946).
// ¿Impacto? Se mandan siempre los dos: uno vacío va como `null` y el backend lo borra. «Guardar» está apagado si la cantidad no es
//           un entero entre 1 y el máximo. Mientras se guarda no se puede cerrar; si falla, sigue abierta con el motivo. Los campos
//           empiezan con lo guardado: quien la usa le cambia la `key` en cada apertura. Cerrar con algo cambiado («Cancelar», el fondo o
//           el botón atrás) pregunta antes de descartarlo; la ventana va DENTRO de la hoja para que en iPhone no quede tapada.
export function HojaEditarConjunto({
  visible,
  conjunto,
  alCerrar,
  alGuardado,
}: {
  visible: boolean;
  conjunto: ConjuntoAdministrado;
  alCerrar: () => void;
  alGuardado: () => Promise<void> | void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "adminConjunto.editForm";
  const [nit, setNit] = useState(conjunto.nit ?? "");
  const [total, setTotal] = useState(
    conjunto.total_apartamentos ? String(conjunto.total_apartamentos) : "",
  );
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { pedirConfirmacion, ventana } = useConfirmar();

  const valorTotal = totalDeApartamentos(total);
  const cambiado =
    nit !== (conjunto.nit ?? "") || total !== String(conjunto.total_apartamentos || "");

  // ¿Qué? Tras «Descartar», la hoja baja cuando la ventana ya se fue: cerrar las dos a la vez se veía a tirones.
  function cerrar() {
    if (guardando) return;
    if (!cambiado) return alCerrar();
    alBajarElTeclado(() =>
      pedirConfirmacion({
        titulo: t("common.descartar.titulo"),
        mensaje: t("common.descartar.mensaje"),
        confirmar: t("common.descartar.si"),
        cancelar: t("common.descartar.no"),
        color: "rojo",
        alConfirmar: () => setTimeout(alCerrar, Tiempos.hoja + 50),
      }),
    );
  }

  async function guardar() {
    if (valorTotal === "invalido") return;
    setGuardando(true);
    setError(null);
    try {
      await api.patch(`/api/v1/conjunto-panel/mis-conjuntos/${conjunto.id_conjunto_residencial}`, {
        nit: nit.trim() || null,
        total_apartamentos: valorTotal,
      });
      AccessibilityInfo.announceForAccessibility(t(`${k}.successMessage`));
      await alGuardado();
      alCerrar();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t(`${k}.errorMessage`), t));
      setGuardando(false);
    }
  }

  return (
    <HojaInferior alCerrar={cerrar} estiloHoja={styles.hoja} visible={visible}>
      <ScrollView
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
        style={styles.scroll}
      >
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {t(`${k}.titulo`)}
        </Text>
        <Text style={{ color: theme.textMuted }}>{t(`${k}.optionalHint`)}</Text>
        <CampoDeTexto
          alCambiar={(texto) => {
            setNit(texto);
            setError(null);
          }}
          editable={!guardando}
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
          editable={!guardando}
          error={
            valorTotal === "invalido"
              ? t(`${k}.totalInvalid`, { max: TOTAL_APARTAMENTOS_MAX })
              : undefined
          }
          etiqueta={t(`${k}.totalApartments`)}
          keyboardType="number-pad"
          maxLength={String(TOTAL_APARTAMENTOS_MAX).length}
          valor={total}
        />
        {error ? (
          <Text accessibilityRole="alert" style={{ color: theme.error }}>
            {error}
          </Text>
        ) : null}
        <View style={styles.botones}>
          <Boton
            alPresionar={cerrar}
            deshabilitado={guardando}
            estilo={styles.boton}
            etiqueta={t("common.cancel")}
            variante="secundario"
          />
          <Boton
            alPresionar={() => void guardar()}
            cargando={guardando}
            deshabilitado={valorTotal === "invalido"}
            estilo={styles.boton}
            etiqueta={t("common.save")}
          />
        </View>
      </ScrollView>
      {ventana}
    </HojaInferior>
  );
}

const styles = StyleSheet.create({
  hoja: { paddingHorizontal: 16, paddingBottom: 32 },
  scroll: { flexShrink: 1 },
  contenido: { gap: 14 },
  titulo: { fontSize: 18, fontWeight: "700" },
  botones: { flexDirection: "row", gap: 12 },
  boton: { flex: 1 },
});
