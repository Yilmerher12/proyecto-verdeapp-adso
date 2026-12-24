import { Check, Circle } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { Tarjeta } from "@/components/Tarjeta";
import { Espacios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La lista de requisitos de una contraseña nueva (8 caracteres, mayúscula, minúscula y número), con una marca de visto en los
//       que ya se cumplen y un círculo vacío en los que faltan.
// ¿Para qué? Una sola lista para las pantallas donde se escribe una contraseña nueva: «Cambiar contraseña» y el paso «Tu cuenta» del
//           registro. Antes estaba escrita dentro de «Cambiar contraseña» (issue #878).
// ¿Impacto? Las reglas son las de `errorDeContrasena` (`validacion/contrasena.ts`), las mismas del backend y de la web: si cambian,
//           se cambian en los dos sitios. No es un medidor de fuerte o débil: dice qué falta. Lo cumplido no se dice solo con el
//           color: cambia el ícono (visto en vez de círculo).
// `sinTarjeta`: solo la lista, sin caja ni título, para ir dentro de la tarjeta de un formulario (issue #925).
export function RequisitosDeContrasena({
  password,
  sinTarjeta = false,
}: {
  password: string;
  sinTarjeta?: boolean;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const requisitos = [
    { texto: t("auth.changePassword.requirements.minLength"), cumple: password.length >= 8 },
    { texto: t("auth.changePassword.requirements.uppercase"), cumple: /[A-Z]/.test(password) },
    { texto: t("auth.changePassword.requirements.lowercase"), cumple: /[a-z]/.test(password) },
    { texto: t("auth.changePassword.requirements.number"), cumple: /\d/.test(password) },
  ];

  const titulo = t("auth.changePassword.requirements.title");
  const lista = requisitos.map((r) => (
    <View key={r.texto} style={styles.fila}>
      {r.cumple ? (
        <Check size={16} color={theme.link} />
      ) : (
        <Circle size={16} color={theme.textMuted} />
      )}
      <Text style={{ color: r.cumple ? theme.link : theme.textMuted }}>{r.texto}</Text>
    </View>
  ));

  if (sinTarjeta) {
    return (
      <View accessibilityLabel={titulo} style={styles.tarjeta}>
        {lista}
      </View>
    );
  }
  return (
    <Tarjeta accesibilidad={titulo} estilo={styles.tarjeta}>
      <Text style={[styles.titulo, { color: theme.text }]}>{titulo}</Text>
      {lista}
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  tarjeta: { gap: Espacios.xs },
  titulo: { fontWeight: "600", marginBottom: 2 },
  fila: { flexDirection: "row", alignItems: "center", gap: Espacios.s },
});
