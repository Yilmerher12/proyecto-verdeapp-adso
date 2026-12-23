import { useLocalSearchParams } from "expo-router";
import { StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";

import { ComentariosPunto } from "@/components/ComentariosPunto";
import { EstadoVacio } from "@/components/EstadosComunes";
import { Pantalla } from "@/components/Pantalla";
import { puntoElegido } from "@/puntos/admin";
import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";

// ¿Qué? Pantalla «Comentarios» de un punto de acopio (`/admin-sistema/comentarios-punto?id=...`): la lista de comentarios internos y el
//       campo para agregar uno.
// ¿Para qué? Es la sección 8.4 del prototipo: en pantalla aparte, desde el detalle del punto.
// ¿Impacto? Pide los comentarios por el id del punto. Si el punto no está (la app se reinició y se llegó directo), dice que ya no está
//           disponible.
export default function ComentariosDePunto() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const punto = id ? puntoElegido(id) : undefined;

  return (
    <Pantalla>
      {punto ? (
        <ScrollDeFormulario
          contentContainerStyle={styles.contenido}
          keyboardShouldPersistTaps="handled"
        >
          <ComentariosPunto idPunto={punto.id_punto_acopio} />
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
