import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { Boton } from "@/components/Boton";
import { Tarjeta } from "@/components/Tarjeta";
import { useTheme } from "@/hooks/use-theme";
import { Info, Lightbulb } from "lucide-react-native";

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

// ¿Qué? El segundo paso de «Escribir»: los pasos del motivo y «¿Esto resolvió tu duda?», o el aviso de que lo revisa una
//       persona cuando no hay pasos (incluido «Otros»).
// ¿Impacto? «Sí» es el botón principal porque evita una consulta. La tarjeta se anuncia a los lectores de pantalla.
export function AyudaMotivo({
  motivo,
  alResolver,
  alContactar,
}: {
  motivo: string;
  alResolver: () => void;
  alContactar: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const cantidad = PASOS_POR_MOTIVO[motivo] ?? 0;
  const conPasos = cantidad > 0;
  const pasos = Array.from({ length: cantidad }, (_, i) =>
    t(`soporte.ayuda.${motivo}.paso${i + 1}`),
  );
  const Icono = conPasos ? Lightbulb : Info;

  return (
    <>
      <Tarjeta estilo={styles.tarjeta}>
        <View style={styles.titulo}>
          <Icono size={20} color={theme.accent} />
          <Text accessibilityRole="header" style={[styles.textoTitulo, { color: theme.text }]}>
            {t(conPasos ? "soporte.ayuda.titulo" : "soporte.ayuda.personaTitulo")}
          </Text>
        </View>
        {conPasos ? (
          pasos.map((paso, i) => (
            <Text key={paso} style={{ color: theme.text, fontSize: 15 }}>
              {i + 1}. {paso}
            </Text>
          ))
        ) : (
          <Text style={{ color: theme.text, fontSize: 15 }}>{t("soporte.ayuda.persona")}</Text>
        )}
      </Tarjeta>

      {conPasos ? (
        <>
          <Text style={{ color: theme.text, fontWeight: "700" }}>
            {t("soporte.ayuda.pregunta")}
          </Text>
          <Boton etiqueta={t("soporte.ayuda.si")} alPresionar={alResolver} />
          <Boton etiqueta={t("soporte.ayuda.no")} alPresionar={alContactar} variante="secundario" />
        </>
      ) : (
        <Boton etiqueta={t("soporte.ayuda.contactar")} alPresionar={alContactar} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  tarjeta: { padding: 14, gap: 8 },
  titulo: { flexDirection: "row", alignItems: "center", gap: 8 },
  textoTitulo: { fontSize: 16, fontWeight: "700", flex: 1 },
});
