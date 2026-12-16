import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";

import { avisarCambioDeComunicados, comunicadoElegido } from "@/comunicados/admin";
import { estaVencido } from "@/comunicados/reglas";
import { EstadoVacio } from "@/components/EstadosComunes";
import { FormularioComunicado } from "@/components/FormularioComunicado";
import { Pantalla } from "@/components/Pantalla";
import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";

// ¿Qué? Pantalla «Editar comunicado» (`/admin-conjunto/editar-comunicado?id=...`): el mismo formulario de publicar, con los datos puestos.
// ¿Para qué? Corregir un comunicado ya publicado (sección 4 del prototipo). El conjunto y los destinatarios no se pueden cambiar.
// ¿Impacto? Toma el comunicado de lo que se tocó en la lista. Al guardar avisa a la lista y vuelve a ella (no al detalle, que mostraría
//           los datos viejos); si estaba vencido y se le puso una fecha nueva, la lista cambia a «Vigentes».
export default function EditarComunicado() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const comunicado = id ? comunicadoElegido(id) : undefined;

  return (
    <Pantalla>
      {comunicado ? (
        <ScrollDeFormulario
          contentContainerStyle={styles.contenido}
          keyboardShouldPersistTaps="handled"
        >
          <FormularioComunicado
            alCancelar={() => router.back()}
            alPublicado={() => {
              avisarCambioDeComunicados(
                t("comunicados.admin.actualizado"),
                estaVencido(comunicado.fecha_expiracion),
              );
              router.navigate("/admin-conjunto/comunicados");
            }}
            comunicado={comunicado}
            conjuntos={[]}
          />
        </ScrollDeFormulario>
      ) : (
        <EstadoVacio
          titulo={t("comunicados.admin.noDisponibleTitulo")}
          mensaje={t("comunicados.admin.noDisponibleMensaje")}
        />
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({ contenido: { padding: 16 } });
