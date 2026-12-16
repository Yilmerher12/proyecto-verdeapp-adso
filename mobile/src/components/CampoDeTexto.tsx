import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { useTranslation } from "react-i18next";

import { avisarFocoDeCampo } from "@/components/foco-de-campo";
import { useTheme } from "@/hooks/use-theme";

type Props = Pick<
  TextInputProps,
  | "autoComplete"
  | "keyboardType"
  | "maxLength"
  | "onBlur"
  | "placeholder"
  | "editable"
  | "multiline"
  | "numberOfLines"
> & {
  etiqueta: string;
  valor: string;
  alCambiar: (texto: string) => void;
  error?: string;
  // true: es una contraseña, el texto va oculto y aparece el ojito para mostrarla u ocultarla. El ícono muestra el ESTADO
  // (ojo abierto = se ve la contraseña, ojo tachado = está oculta); lo que hace el toque lo dice la etiqueta («Mostrar contraseña»).
  secreto?: boolean;
  // Texto de ayuda debajo del campo (por ejemplo el contador de caracteres).
  ayuda?: string;
};

// ¿Qué? Campo de formulario con su etiqueta arriba y su error debajo, para todo formulario de la app.
// ¿Para qué? La web valida al salir de cada campo y ancla el mensaje al campo (InputField); esto es lo mismo.
//           La etiqueta va visible y también como `accessibilityLabel`, no solo como texto de relleno.
// ¿Impacto? El error se anuncia a los lectores de pantalla (`accessibilityRole="alert"`) y el borde cambia
//           de color además del texto, para que el error no dependa solo del color.
export function CampoDeTexto({
  etiqueta,
  valor,
  alCambiar,
  error,
  secreto,
  ayuda,
  ...resto
}: Props) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.contenedor}>
      <Text style={[styles.etiqueta, { color: theme.text }]}>{etiqueta}</Text>
      <View style={styles.fila}>
        <TextInput
          {...resto}
          accessibilityLabel={etiqueta}
          autoCapitalize={resto.multiline ? "sentences" : "none"}
          autoCorrect={!!resto.multiline}
          onChangeText={alCambiar}
          onFocus={avisarFocoDeCampo}
          placeholderTextColor={theme.textMuted}
          secureTextEntry={secreto && !visible}
          style={[
            styles.campo,
            resto.multiline && styles.variasLineas,
            {
              backgroundColor: theme.field,
              borderColor: error ? theme.error : theme.borderControl,
              borderWidth: error ? 2 : 1,
              color: theme.text,
              paddingRight: secreto ? 52 : 12,
            },
          ]}
          value={valor}
        />
        {secreto && (
          <Pressable
            accessibilityLabel={visible ? t("common.hidePassword") : t("common.showPassword")}
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setVisible((v) => !v)}
            style={styles.ojo}
          >
            <SymbolView
              name={
                visible
                  ? { ios: "eye", android: "visibility" }
                  : { ios: "eye.slash", android: "visibility_off" }
              }
              size={22}
              tintColor={theme.link}
            />
          </Pressable>
        )}
      </View>
      {!!ayuda && !error && <Text style={[styles.ayuda, { color: theme.textMuted }]}>{ayuda}</Text>}
      {!!error && (
        <Text accessibilityRole="alert" style={[styles.error, { color: theme.error }]}>
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: 6 },
  etiqueta: { fontSize: 14, fontWeight: "600" },
  fila: { justifyContent: "center" },
  campo: { borderRadius: 8, paddingLeft: 12, minHeight: 48, fontSize: 16 },
  ojo: {
    position: "absolute",
    right: 4,
    minHeight: 44,
    minWidth: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  variasLineas: { minHeight: 110, paddingTop: 12, paddingRight: 12, textAlignVertical: "top" },
  ayuda: { fontSize: 13 },
  error: { fontSize: 13 },
});
