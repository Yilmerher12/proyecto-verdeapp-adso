import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";

import { EstadoVacio } from "@/components/EstadosComunes";
import { FormularioNovedad } from "@/components/FormularioNovedad";
import { Pantalla } from "@/components/Pantalla";
import { avisarCambioDeNovedades, elegirNovedad, novedadElegida } from "@/novedades/admin";
import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";

// ¿Qué? Pantalla «Editar novedad» (`/admin-sistema/editar-novedad?id=...`): el mismo formulario de publicar, con los datos puestos.
// ¿Para qué? Corregir una novedad ya publicada (sección 6 del prototipo). El rol y los conjuntos no se pueden cambiar.
// ¿Impacto? Toma la novedad de lo que se tocó en la lista. Al guardar avisa a la lista y vuelve a ella (no al detalle, que mostraría los
//           datos viejos). Una novedad archivada no se edita: si se llega a ella, se dice que ya no está disponible.
export default function EditarNovedad() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const novedad = id ? novedadElegida(id) : undefined;

  return (
    <Pantalla>
      {novedad && !novedad.archivada ? (
        <ScrollDeFormulario
          contentContainerStyle={styles.contenido}
          keyboardShouldPersistTaps="handled"
        >
          <FormularioNovedad
            alCancelar={() => router.back()}
            alGuardado={(guardada) => {
              elegirNovedad(guardada);
              avisarCambioDeNovedades(t("novedades.admin.form.actualizada"));
              router.navigate("/admin-sistema/novedades");
            }}
            novedad={novedad}
          />
        </ScrollDeFormulario>
      ) : (
        <EstadoVacio
          titulo={t("novedades.admin.noDisponibleTitulo")}
          mensaje={t("novedades.admin.noDisponibleMensaje")}
        />
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({ contenido: { padding: 16 } });
