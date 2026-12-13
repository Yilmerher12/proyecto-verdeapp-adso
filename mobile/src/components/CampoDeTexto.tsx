import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { useTranslation } from "react-i18next";

import { useTheme } from "@/hooks/use-theme";

type Props = Pick<
  TextInputProps,
  "autoComplete" | "keyboardType" | "maxLength" | "onBlur" | "placeholder" | "editable"
> & {
  etiqueta: string;
  valor: string;
  alCambiar: (texto: string) => void;
  error?: string;
  // true: es una contraseña, el texto va oculto y aparece el botón «Mostrar» / «Ocultar».
  secreto?: boolean;
};

// ¿Qué? Campo de formulario con su etiqueta arriba y su error debajo, para todo formulario de la app.
// ¿Para qué? La web valida al salir de cada campo y ancla el mensaje al campo (InputField); esto es lo mismo.
//           La etiqueta va visible y también como `accessibilityLabel`, no solo como texto de relleno.
// ¿Impacto? El error se anuncia a los lectores de pantalla (`accessibilityRole="alert"`) y el borde cambia
//           de color además del texto, para que el error no dependa solo del color.
export function CampoDeTexto({ etiqueta, valor, alCambiar, error, secreto, ...resto }: Props) {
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
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={alCambiar}
          placeholderTextColor={theme.textMuted}
          secureTextEntry={secreto && !visible}
          style={[
            styles.campo,
            {
              backgroundColor: theme.field,
              borderColor: error ? theme.error : theme.borderControl,
              borderWidth: error ? 2 : 1,
              color: theme.text,
              paddingRight: secreto ? 96 : 12,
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
            <Text style={{ color: theme.link, fontWeight: "600" }}>
              {visible ? t("common.hide") : t("common.show")}
            </Text>
          </Pressable>
        )}
      </View>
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
  ojo: { position: "absolute", right: 12, minHeight: 44, justifyContent: "center" },
  error: { fontSize: 13 },
});
