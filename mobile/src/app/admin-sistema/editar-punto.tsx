import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";

import { EstadoVacio } from "@/components/EstadosComunes";
import { FormularioPunto } from "@/components/FormularioPunto";
import { Pantalla } from "@/components/Pantalla";
import { avisarCambioDePuntos, elegirPunto, puntoElegido } from "@/puntos/admin";
import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";

// ¿Qué? Pantalla «Editar punto de acopio» (`/admin-sistema/editar-punto?id=...`): el mismo formulario de crear, con los datos puestos.
// ¿Para qué? Corregir un punto ya registrado (sección 8.3 del prototipo). El «motivo del cambio» opcional queda como un comentario.
// ¿Impacto? Toma el punto de lo que se tocó en la lista. Al guardar avisa a la lista y vuelve a ella (no al detalle, que mostraría los
//           datos viejos).
export default function EditarPunto() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const punto = id ? puntoElegido(id) : undefined;

  return (
    <Pantalla>
      {punto ? (
        <ScrollDeFormulario
          contentContainerStyle={styles.contenido}
          keyboardShouldPersistTaps="handled"
        >
          <FormularioPunto
            alCancelar={() => router.back()}
            alGuardado={(guardado) => {
              elegirPunto(guardado);
              avisarCambioDePuntos(t("puntosAdmin.form.actualizado"));
              router.navigate("/admin-sistema/puntos");
            }}
            punto={punto}
          />
        </ScrollDeFormulario>
      ) : (
        <EstadoVacio
          titulo={t("puntosAdmin.noDisponibleTitulo")}
          mensaje={t("puntosAdmin.noDisponibleMensaje")}
        />
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({ contenido: { padding: 16 } });
