import { ScrollView, StyleSheet } from "react-native";

import { Pantalla } from "@/components/Pantalla";
import { SolicitudOtroConjunto } from "@/components/SolicitudOtroConjunto";

// ¿Qué? Pantalla «Solicitar otro conjunto» (`/admin-conjunto/solicitar-otro-conjunto`): los pasos para pedir que se asigne otro
//       conjunto a la cuenta y el botón que abre el correo.
// ¿Para qué? Sección 3.2 del prototipo del Administrador de Conjunto. Se abre con «+ Solicitar otro conjunto» del Inicio.
// ¿Impacto? Es solo texto: no pide ningún dato ni hace ninguna petición al backend.
export default function SolicitarOtroConjunto() {
  return (
    <Pantalla>
      <ScrollView contentContainerStyle={styles.contenido}>
        <SolicitudOtroConjunto />
      </ScrollView>
    </Pantalla>
  );
}

const styles = StyleSheet.create({ contenido: { padding: 16 } });
