import { Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { useTheme } from "@/hooks/use-theme";
import { MOTIVO_OTROS } from "@/soporte/motivos";

// ¿Qué? Cuántos pasos de ayuda tiene cada motivo. Los que no están aquí los revisa una persona.
// ¿Para qué? Es el `AyudaMotivo` de la web: antes de enviar, la persona prueba una solución sencilla y puede evitar la
//           consulta. Los textos están adaptados al celular (por ejemplo, «desliza hacia abajo» en vez de «tecla F5»).
// ¿Impacto? Si agregas un motivo con pasos, súmalo aquí y crea `soporte.ayuda.<motivo>.paso1…` en es.json y en.json.
const PASOS_POR_MOTIVO: Record<string, number> = {
  login: 3,
  notificaciones: 3,
  cuenta: 2,
  falla: 3,
  recicladorAuditoria: 3,
};

// ¿Qué? Tarjeta «Prueba esto primero» con los pasos del motivo elegido y la pregunta «¿Esto resolvió tu duda?».
//       Los motivos sin pasos muestran «Esta consulta la revisa una persona». Con «Otros» no se muestra nada.
// ¿Impacto? «Sí» cierra la consulta (el formulario borra el motivo y agradece). «No» lleva a «Enviar consulta».
//           La tarjeta se anuncia a los lectores de pantalla como un aviso (`accessibilityRole="summary"`).
export function AyudaMotivo({
  motivo,
  alResolver,
  alNoResolver,
}: {
  motivo: string;
  alResolver: () => void;
  alNoResolver: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  if (!motivo || motivo === MOTIVO_OTROS) return null;

  const cantidad = PASOS_POR_MOTIVO[motivo] ?? 0;
  const conPasos = cantidad > 0;
  const pasos = Array.from({ length: cantidad }, (_, i) =>
    t(`soporte.ayuda.${motivo}.paso${i + 1}`),
  );

  return (
    <View
      accessibilityRole="summary"
      style={[styles.tarjeta, { backgroundColor: theme.inset, borderColor: theme.accent }]}
    >
      <View style={styles.titulo}>
        <SymbolView
          name={
            conPasos
              ? { ios: "lightbulb", android: "lightbulb" }
              : { ios: "info.circle", android: "info" }
          }
          size={20}
          tintColor={theme.accent}
        />
        <Text accessibilityRole="header" style={[styles.textoTitulo, { color: theme.text }]}>
          {t(conPasos ? "soporte.ayuda.titulo" : "soporte.ayuda.personaTitulo")}
        </Text>
      </View>

      {conPasos ? (
        <>
          {pasos.map((paso, i) => (
            <Text key={paso} style={{ color: theme.text, fontSize: 15 }}>
              {i + 1}. {paso}
            </Text>
          ))}
          <Text style={{ color: theme.text, fontWeight: "700" }}>
            {t("soporte.ayuda.pregunta")}
          </Text>
          <Boton texto={t("soporte.ayuda.si")} alTocar={alResolver} />
          <Boton texto={t("soporte.ayuda.no")} alTocar={alNoResolver} />
        </>
      ) : (
        <Text style={{ color: theme.text, fontSize: 15 }}>{t("soporte.ayuda.persona")}</Text>
      )}
    </View>
  );
}

function Boton({ texto, alTocar }: { texto: string; alTocar: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={alTocar}
      style={[styles.boton, { backgroundColor: theme.card, borderColor: theme.borderControl }]}
    >
      <Text style={{ color: theme.text, fontWeight: "600" }}>{texto}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tarjeta: { borderWidth: 2, borderRadius: 12, padding: 14, gap: 8 },
  titulo: { flexDirection: "row", alignItems: "center", gap: 8 },
  textoTitulo: { fontSize: 16, fontWeight: "700", flex: 1 },
  boton: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
});
