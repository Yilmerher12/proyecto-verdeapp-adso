import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { TriangleAlert } from "lucide-react-native";

import { api } from "@/api/cliente";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { Boton } from "@/components/Boton";
import { HojaInferior } from "@/components/HojaInferior";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { Radios } from "@/constants/theme";
import type { RecicladorAutorizado } from "@/hooks/use-recicladores-conjunto";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La hoja inferior de un reciclador autorizado: sus datos, el aviso de lo que pasa al revocar y «Revocar acceso».
// ¿Para qué? Antes se revocaba con un botón de solo ícono que no decía qué hacía (issue #945).
// ¿Impacto? Se abre cuando `reciclador` no es null. Revocar pide confirmación; mientras se guarda no se puede cerrar y, si falla,
//           sigue abierta con el motivo. La confirmación va DENTRO de la hoja: en iPhone una ventana abierta por fuera quedaría tapada.
export function HojaReciclador({
  reciclador,
  idConjunto,
  alCerrar,
  alRevocado,
}: {
  reciclador: RecicladorAutorizado | null;
  idConjunto: string;
  alCerrar: () => void;
  alRevocado: () => Promise<void>;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "adminConjunto.recicladores";
  const [revocando, setRevocando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { pedirConfirmacion, ventana } = useConfirmar();

  function cerrar() {
    setRevocando(false);
    setError(null);
    alCerrar();
  }

  async function revocar(r: RecicladorAutorizado) {
    setError(null);
    setRevocando(true);
    try {
      await api.delete(
        `/api/v1/reciclador-conjunto/mi-conjunto/${idConjunto}/autorizados/${r.id_reciclador}`,
      );
      await alRevocado();
      cerrar();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t(`${k}.revocarError`), t));
      setRevocando(false);
    }
  }

  function confirmar(r: RecicladorAutorizado) {
    pedirConfirmacion({
      titulo: t(`${k}.revocarTitulo`, { nombre: `${r.nombre} ${r.apellidos}` }),
      mensaje: t(`${k}.revocarAviso`),
      confirmar: t(`${k}.revocarConfirmar`),
      alConfirmar: () => void revocar(r),
    });
  }

  return (
    <HojaInferior
      alCerrar={revocando ? () => {} : cerrar}
      estiloHoja={styles.hoja}
      visible={reciclador !== null}
    >
      {reciclador ? (
        <>
          <View style={styles.datos}>
            <Text accessibilityRole="header" style={[styles.nombre, { color: theme.text }]}>
              {`${reciclador.nombre} ${reciclador.apellidos}`}
            </Text>
            <Text selectable style={{ color: theme.textMuted }}>
              {reciclador.correo_electronico}
            </Text>
            {reciclador.asociacion ? (
              <Text style={{ color: theme.textMuted }}>{reciclador.asociacion}</Text>
            ) : null}
          </View>
          <View style={[styles.aviso, { backgroundColor: theme.warningSoft }]}>
            <TriangleAlert size={20} color={theme.onWarningSoft} />
            <Text style={[styles.textoAviso, { color: theme.onWarningSoft }]}>
              {t(`${k}.revocarEfecto`)}
            </Text>
          </View>
          {error ? (
            <Text accessibilityRole="alert" style={{ color: theme.error }}>
              {error}
            </Text>
          ) : null}
          <Boton
            alPresionar={() => confirmar(reciclador)}
            cargando={revocando}
            etiqueta={t(`${k}.revocar`)}
            variante="peligro"
          />
          {ventana}
        </>
      ) : null}
    </HojaInferior>
  );
}

const styles = StyleSheet.create({
  hoja: { paddingHorizontal: 16, paddingBottom: 32, gap: 14 },
  datos: { gap: 2 },
  nombre: { fontSize: 18, fontWeight: "700" },
  aviso: { flexDirection: "row", gap: 10, padding: 12, borderRadius: Radios.tarjeta },
  textoAviso: { flex: 1 },
});
