import { Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import type { ConjuntoAdministrado } from "@/admin-conjunto/cobertura";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? «Datos del conjunto»: el NIT y la cantidad de apartamentos, con el botón «Editar datos del conjunto».
// ¿Para qué? Son los dos datos que el administrador sí puede cambiar (el nombre y la dirección vienen del dataset oficial de Bogotá). La
//           cantidad de apartamentos sirve para calcular cuántos faltan por registrarse en la cobertura.
// ¿Impacto? El formulario es una pantalla aparte (`/admin-conjunto/editar-conjunto`), no una ventana encima. Un dato sin definir
//           se muestra como «sin definir», no vacío.
export function DatosConjuntoAdmin({ conjunto }: { conjunto: ConjuntoAdministrado }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const k = "adminConjunto.datos";
  const sinDefinir = t(`${k}.sinDefinir`);

  return (
    <View style={[styles.tarjeta, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
        {t(`${k}.title`)}
      </Text>
      <Text style={{ color: theme.text }}>
        {t(`${k}.nit`, { valor: conjunto.nit || sinDefinir })}
      </Text>
      <Text style={{ color: theme.text }}>
        {t(`${k}.apartamentos`, { valor: conjunto.total_apartamentos || sinDefinir })}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() =>
          router.push({
            pathname: "/admin-conjunto/editar-conjunto",
            params: { id: conjunto.id_conjunto_residencial },
          })
        }
        style={[styles.boton, { borderColor: theme.borderControl, borderWidth: 1 }]}
      >
        <SymbolView name={{ ios: "pencil", android: "edit" }} size={18} tintColor={theme.link} />
        <Text style={[styles.textoBoton, { color: theme.link }]}>{t(`${k}.editButton`)}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 8 },
  titulo: { fontSize: 15, fontWeight: "700" },
  boton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 8,
    marginTop: 4,
  },
  textoBoton: { fontSize: 15, fontWeight: "600" },
});
