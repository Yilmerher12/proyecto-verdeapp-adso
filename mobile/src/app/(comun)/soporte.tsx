import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";

import { AvisoExito } from "@/components/AvisoExito";
import { FormularioSoporte, type PasoSoporte } from "@/components/FormularioSoporte";
import { MisNovedades } from "@/components/MisNovedades";
import { Pantalla } from "@/components/Pantalla";
import { ContenidoDePestana, Pestanas } from "@/components/Pestanas";
import { Espacios } from "@/constants/theme";

type Vista = "escribir" | "mias";

// ¿Qué? Pantalla «Soporte técnico» (se abre desde «Cuenta»): dos pestañas, «Escribir» para enviarle una consulta al
//       equipo de VerdeApp y «Mis novedades» para ver lo enviado y lo que respondieron.
// ¿Para qué? Es el soporte de la web (NovedadesEnviadas.tsx) para Residente, Reciclador y Administrador de Conjunto.
//           El Administrador del Sistema atiende estas consultas en «Solicitudes», no las escribe.
// ¿Impacto? Escribir va por pasos (issue #923): las pestañas solo se ven en la lista de problemas; la solución y el
//           formulario usan toda la pantalla. Al enviar se pasa a «Mis novedades», que se pide de nuevo al montarse.
export default function Soporte() {
  const { t } = useTranslation();
  // ¿Qué? Tocar el aviso de una respuesta abre directo «Mis novedades» (`/soporte?vista=mias`); sin parámetro abre «Escribir».
  const { vista: inicial } = useLocalSearchParams<{ vista?: string }>();
  const [vista, setVista] = useState<Vista>(inicial === "mias" ? "mias" : "escribir");
  const [paso, setPaso] = useState<PasoSoporte>("problema");
  const [enviada, setEnviada] = useState(false);
  const conPestanas = vista === "mias" || paso === "problema" || paso === "resuelta";

  function cambiarVista(nueva: Vista) {
    setVista(nueva);
    setPaso("problema");
    setEnviada(false);
  }

  return (
    <Pantalla sinTeclado>
      {conPestanas ? (
        <Pestanas
          bajoElTitulo
          activa={vista}
          alElegir={cambiarVista}
          pestanas={[
            { id: "escribir", texto: t("soporte.tabEscribir") },
            { id: "mias", texto: t("soporte.tabMias") },
          ]}
        />
      ) : null}
      <ContenidoDePestana clave={vista}>
        {vista === "mias" ? (
          <>
            {enviada ? (
              <View style={styles.aviso}>
                <AvisoExito texto={t("soporte.enviada")} />
              </View>
            ) : null}
            <MisNovedades />
          </>
        ) : (
          <FormularioSoporte
            alCambiarPaso={setPaso}
            alEnviar={() => {
              cambiarVista("mias");
              setEnviada(true);
            }}
            paso={paso}
          />
        )}
      </ContenidoDePestana>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  aviso: { paddingHorizontal: Espacios.l, paddingTop: Espacios.m },
});
