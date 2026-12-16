import { useRouter } from "expo-router";
import { AccessibilityInfo, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";

import { avisarCambioDeUsuario } from "@/admin-sistema/estado";
import { FormularioAsignarConjunto } from "@/components/FormularioAsignarConjunto";
import { Pantalla } from "@/components/Pantalla";
import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";

// ¿Qué? Pantalla «Asignar conjunto» (`/admin-sistema/asignar-conjunto`): busca a un administrador y le da un conjunto que no tiene dueño.
// ¿Para qué? Es el formulario de la sección 4 del prototipo del Administrador del Sistema, igual que «Invitar administrador».
// ¿Impacto? Al asignar vuelve a la lista del Inicio, abre la pestaña Administradores (que se pide de nuevo, para que se vea el conjunto
//           nuevo) y avisa «Conjunto asignado correctamente.»; al cancelar vuelve sin cambios.
export default function AsignarConjunto() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Pantalla>
      <ScrollDeFormulario
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
      >
        <FormularioAsignarConjunto
          alAsignado={() => {
            const mensaje = t("adminSistema.asignar.exito");
            AccessibilityInfo.announceForAccessibility(mensaje);
            router.back();
            avisarCambioDeUsuario(mensaje, "administradores");
          }}
          alCancelar={() => router.back()}
        />
      </ScrollDeFormulario>
    </Pantalla>
  );
}

const styles = StyleSheet.create({ contenido: { padding: 16 } });
