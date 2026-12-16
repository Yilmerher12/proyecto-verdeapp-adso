import { useRouter } from "expo-router";
import { AccessibilityInfo, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";

import { avisarCambioDeUsuario } from "@/admin-sistema/estado";
import { FormularioInvitarAdministrador } from "@/components/FormularioInvitarAdministrador";
import { Pantalla } from "@/components/Pantalla";
import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";

// ¿Qué? Pantalla «Invitar administrador» (`/admin-sistema/invitar-administrador`): el correo y los conjuntos de la persona a invitar.
// ¿Para qué? Es el formulario de la sección 4 del prototipo del Administrador del Sistema, con el mismo patrón de los otros formularios.
// ¿Impacto? Al invitar vuelve a la lista del Inicio, abre la pestaña Administradores y avisa «Invitación enviada a …»; al cancelar vuelve
//           sin cambios. El aviso también se anuncia a los lectores de pantalla.
export default function InvitarAdministrador() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Pantalla>
      <ScrollDeFormulario
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
      >
        <FormularioInvitarAdministrador
          alCancelar={() => router.back()}
          alInvitado={(correo) => {
            const mensaje = t("adminSistema.invitar.exito", { correo });
            AccessibilityInfo.announceForAccessibility(mensaje);
            router.back();
            avisarCambioDeUsuario(mensaje, "administradores");
          }}
        />
      </ScrollDeFormulario>
    </Pantalla>
  );
}

const styles = StyleSheet.create({ contenido: { padding: 16 } });
