import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { ListaSoporte } from "@/components/ListaSoporte";
import { Pantalla } from "@/components/Pantalla";
import { Pestanas } from "@/components/Pestanas";
import { useTheme } from "@/hooks/use-theme";

type Pestana = "soporte" | "desvinculaciones";

// ¿Qué? «Solicitudes» del Administrador del Sistema: dos pestañas, «Soporte técnico» (las consultas que le escriben los usuarios) y
//       «Desvinculaciones» (los administradores que piden dejar un conjunto).
// ¿Para qué? Es `AdminSolicitudesPage.tsx` de la web (sección 5 del prototipo). Es el destino del aviso «Tienes N solicitudes
//           pendientes» del Inicio y del número sobre el botón de la barra.
// ¿Impacto? Las pestañas van dentro de la lista para desplazarse con ella. La pestaña «Desvinculaciones» se llena en su propio commit.
export default function Solicitudes() {
  const theme = useTheme();
  const { t } = useTranslation();
  const [pestana, setPestana] = useState<Pestana>("soporte");
  const pestanas = (
    <Pestanas<Pestana>
      activa={pestana}
      alElegir={setPestana}
      pestanas={[
        { id: "soporte", texto: t("solicitudes.pestanas.soporte") },
        { id: "desvinculaciones", texto: t("solicitudes.pestanas.desvinculaciones") },
      ]}
    />
  );

  return (
    <Pantalla>
      {pestana === "soporte" ? (
        <ListaSoporte arriba={pestanas} />
      ) : (
        <View>
          {pestanas}
          <Text style={[styles.relleno, { color: theme.textMuted }]}>
            {t("navegacion.enConstruccion")}
          </Text>
        </View>
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  relleno: { padding: 24, textAlign: "center" },
});
