import DateTimePicker from "@react-native-community/datetimepicker";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { fechaASelector, fechaDeSelector } from "@/comunicados/reglas";
import { formatearDiaMes } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Un campo de fecha: un botón que muestra la fecha elegida («6 dic») o «Elegir fecha» y, al tocarlo, abre el calendario del teléfono.
//       El valor es el texto «AAAA-MM-DD». Con `limpiable` aparece «Quitar fecha» cuando hay una.
// ¿Para qué? El formulario de comunicados tiene dos fechas (evento y expiración) y escribirlas a mano («2026-12-06») se presta a errores.
//           El campo lleva un ícono de calendario para que no parezca un campo de texto, y usa los eventos nuevos de la librería (`onValueChange`
//           y `onDismiss`; `onChange` está marcado como obsoleto). El calendario del sistema solo deja elegir entre `minimo` y `maximo`, las mismas fechas que acepta el backend.
// ¿Impacto? La fecha se arma con día, mes y año locales (`fechaDeSelector`), sin pasar por UTC: elegir «6 dic» a las 9 de la noche
//           no se corre a «7 dic». En Android el calendario es una ventana que se cierra sola; en iPhone queda abierto hasta tocar «Listo».
export function CampoDeFecha({
  etiqueta,
  valor,
  alCambiar,
  minimo,
  maximo,
  error,
  ayuda,
  limpiable = false,
}: {
  etiqueta: string;
  valor: string;
  alCambiar: (fecha: string) => void;
  minimo: string;
  maximo: string;
  error?: string;
  ayuda?: string;
  limpiable?: boolean;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [abierto, setAbierto] = useState(false);
  const ios = Platform.OS === "ios";

  return (
    <View style={styles.grupo}>
      <Text style={[styles.etiqueta, { color: theme.text }]}>{etiqueta}</Text>
      <Pressable
        accessibilityLabel={`${etiqueta}, ${valor ? formatearDiaMes(valor) : t("comunicados.admin.fecha.elegir")}`}
        accessibilityRole="button"
        onPress={() => setAbierto((a) => !a)}
        style={[
          styles.boton,
          { backgroundColor: theme.field, borderColor: error ? theme.error : theme.borderControl },
        ]}
      >
        <Text style={{ color: valor ? theme.text : theme.textMuted, fontSize: 16 }}>
          {valor ? formatearDiaMes(valor) : t("comunicados.admin.fecha.elegir")}
        </Text>
        <SymbolView
          name={{ ios: "calendar", android: "calendar_today" }}
          size={20}
          tintColor={theme.textMuted}
        />
      </Pressable>

      {abierto ? (
        <>
          <DateTimePicker
            display={ios ? "inline" : "default"}
            maximumDate={fechaASelector(maximo)}
            minimumDate={fechaASelector(minimo)}
            mode="date"
            onDismiss={() => setAbierto(false)}
            onValueChange={(_evento, fecha) => {
              if (!ios) setAbierto(false);
              alCambiar(fechaDeSelector(fecha));
            }}
            value={fechaASelector(valor || minimo)}
          />
          {ios ? (
            <Pressable onPress={() => setAbierto(false)} style={styles.accion}>
              <Text style={{ color: theme.link, fontWeight: "600" }}>
                {t("comunicados.admin.fecha.listo")}
              </Text>
            </Pressable>
          ) : null}
        </>
      ) : null}

      {limpiable && valor ? (
        <Pressable onPress={() => alCambiar("")} style={styles.accion}>
          <Text style={{ color: theme.error, fontWeight: "600" }}>
            {t("comunicados.admin.fecha.quitar")}
          </Text>
        </Pressable>
      ) : null}
      {ayuda ? <Text style={{ color: theme.textMuted, fontSize: 13 }}>{ayuda}</Text> : null}
      {error ? (
        <Text accessibilityRole="alert" style={{ color: theme.error, fontSize: 13 }}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 6 },
  etiqueta: { fontSize: 14, fontWeight: "700" },
  boton: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
  },
  accion: { minHeight: 44, justifyContent: "center", paddingHorizontal: 4 },
});
