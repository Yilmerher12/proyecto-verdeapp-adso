import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { MisNovedades } from "@/components/MisNovedades";
import { Pantalla } from "@/components/Pantalla";
import { Pestanas } from "@/components/Pestanas";
import { useTheme } from "@/hooks/use-theme";

type Vista = "escribir" | "mias";

// ¿Qué? Pantalla «Soporte técnico» (se abre desde «Cuenta»): dos pestañas, «Escribir» para enviarle una consulta al
//       equipo de VerdeApp y «Mis novedades» para ver lo enviado y lo que respondieron.
// ¿Para qué? Es el soporte de la web (NovedadesEnviadas.tsx) para Residente, Reciclador y Administrador de Conjunto.
//           El Administrador del Sistema atiende estas consultas en «Solicitudes», no las escribe.
// ¿Impacto? `version` sube cuando se envía una consulta y hace que «Mis novedades» se pida de nuevo. La pestaña
//           «Escribir» se construye en los siguientes pasos del issue.
export default function Soporte() {
  const theme = useTheme();
  const { t } = useTranslation();
  const [vista, setVista] = useState<Vista>("escribir");
  const [version] = useState(0);

  return (
    <Pantalla>
      <Pestanas
        activa={vista}
        alElegir={setVista}
        pestanas={[
          { id: "escribir", texto: t("soporte.tabEscribir") },
          { id: "mias", texto: t("soporte.tabMias") },
        ]}
      />
      {vista === "mias" ? (
        <MisNovedades version={version} />
      ) : (
        <View style={styles.pendiente}>
          <Text style={{ color: theme.textMuted }}>{t("navegacion.enConstruccion")}</Text>
        </View>
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  pendiente: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
});
