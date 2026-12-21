import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { useSesion } from "@/auth/SesionProvider";
import { Avatar } from "@/components/Avatar";
import { Pantalla } from "@/components/Pantalla";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { useTheme } from "@/hooks/use-theme";
import { IDIOMAS, type Idioma } from "@/i18n/idioma";
import { TEXTO_DEL_ROL } from "@/navegacion/barras";
import {
  elegirIdioma,
  elegirTema,
  leerPreferencias,
  TEMAS,
  type Tema,
} from "@/preferencias/preferencias";

// ¿Qué? Pantalla «Cuenta» (la abre la foto del encabezado): tarjeta con foto, nombre y rol que abre el perfil,
//       cambiar contraseña, idioma, tema y «Cerrar sesión» en rojo con confirmación.
// ¿Para qué? Es el lugar común de los cuatro roles para lo de la cuenta (docs/gestion-proyecto/
//           prototipo-navegacion-base-movil.md, sección 4). La tarjeta de arriba es el botón del perfil: no hay una
//           fila «Mi perfil» aparte.
// ¿Impacto? El perfil completo y cambiar contraseña son pantallas de relleno hasta su propio issue. Idioma y tema
//           se aplican al instante y se guardan en el teléfono (src/preferencias/preferencias.ts). Las opciones
//           se ven todas a la vez (son 2 y 3) en vez de abrir una lista: tocar una la elige. «Soporte técnico»
//           abre la pantalla de soporte (issue #792); el Administrador del Sistema no la ve porque él atiende las consultas en «Solicitudes».
export default function Cuenta() {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { perfil, cerrarSesion } = useSesion();
  const [tema, setTema] = useState<Tema>("automatico");

  useEffect(() => {
    void leerPreferencias().then((guardadas) => setTema(guardadas.tema ?? "automatico"));
  }, []);

  const nombre = `${perfil?.first_name ?? ""} ${perfil?.last_name ?? ""}`.trim();

  const { pedirConfirmacion, ventana } = useConfirmar();
  const confirmarCierre = () =>
    pedirConfirmacion({
      titulo: t("appShell.confirmarLogout.titulo"),
      mensaje: t("appShell.confirmarLogout.mensaje"),
      confirmar: t("appShell.confirmarLogout.confirmar"),
      alConfirmar: () => void cerrarSesion(),
    });

  return (
    <Pantalla>
      <ScrollView style={{ backgroundColor: theme.inset }} contentContainerStyle={styles.contenido}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("cuenta.verPerfil")}
          onPress={() => router.push("/perfil")}
          style={[styles.tarjeta, styles.tarjetaPerfil, { backgroundColor: theme.card }]}
        >
          <View style={styles.avatar}>
            <Avatar perfil={perfil} tamano={88} />
          </View>
          <Text style={[styles.nombre, { color: theme.text }]}>{nombre}</Text>
          {perfil && (
            <Text style={{ color: theme.textMuted }}>{t(TEXTO_DEL_ROL[perfil.role_id])}</Text>
          )}
          <View style={styles.flecha}>
            <SymbolView
              name={{ ios: "chevron.right", android: "chevron_right" }}
              tintColor={theme.textMuted}
              size={18}
            />
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/cambiar-contrasena")}
          style={[styles.tarjeta, styles.fila, { backgroundColor: theme.card }]}
        >
          <Text style={[styles.etiqueta, { color: theme.text }]}>
            {t("cuenta.cambiarContrasena")}
          </Text>
          <SymbolView
            name={{ ios: "chevron.right", android: "chevron_right" }}
            tintColor={theme.textMuted}
            size={18}
          />
        </Pressable>

        {perfil && perfil.role_id !== 1 && (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/soporte")}
            style={[styles.tarjeta, styles.fila, { backgroundColor: theme.card }]}
          >
            <Text style={[styles.etiqueta, { color: theme.text }]}>{t("cuenta.soporte")}</Text>
            <SymbolView
              name={{ ios: "chevron.right", android: "chevron_right" }}
              tintColor={theme.textMuted}
              size={18}
            />
          </Pressable>
        )}

        <Opciones
          titulo={t("language.selector")}
          opciones={IDIOMAS.map((idioma) => ({ valor: idioma, texto: t(`language.${idioma}`) }))}
          elegida={i18n.language}
          alElegir={(idioma) => void elegirIdioma(idioma as Idioma)}
        />

        <Opciones
          titulo={t("cuenta.tema")}
          opciones={TEMAS.map((valor) => ({ valor, texto: t(`cuenta.temas.${valor}`) }))}
          elegida={tema}
          alElegir={(valor) => {
            setTema(valor as Tema);
            void elegirTema(valor as Tema);
          }}
        />

        <Pressable
          accessibilityRole="button"
          onPress={confirmarCierre}
          style={[styles.tarjeta, styles.cerrar, { borderColor: theme.error }]}
        >
          <Text style={[styles.etiqueta, { color: theme.error }]}>
            {t("appShell.cerrarSesion")}
          </Text>
        </Pressable>
      </ScrollView>
      {ventana}
    </Pantalla>
  );
}

// ¿Qué? Un grupo de opciones donde solo una está elegida (idioma, tema). Cada opción es un botón de 48 px de alto.
// ¿Para qué? Con 2 o 3 opciones fijas se ven todas juntas y se elige con un toque, sin abrir otra pantalla.
// ¿Impacto? La elegida lleva un check además del color, para que el color no sea lo único que la distingue.
function Opciones({
  titulo,
  opciones,
  elegida,
  alElegir,
}: {
  titulo: string;
  opciones: { valor: string; texto: string }[];
  elegida: string;
  alElegir: (valor: string) => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.tarjeta, { backgroundColor: theme.card }]}>
      <Text style={[styles.titulo, { color: theme.textMuted }]}>{titulo}</Text>
      {opciones.map((opcion) => {
        const activa = opcion.valor === elegida;
        return (
          <Pressable
            key={opcion.valor}
            accessibilityRole="radio"
            accessibilityState={{ checked: activa }}
            onPress={() => alElegir(opcion.valor)}
            style={styles.fila}
          >
            <Text style={[styles.etiqueta, { color: theme.text }]}>{opcion.texto}</Text>
            {activa && (
              <SymbolView
                name={{ ios: "checkmark", android: "check" }}
                tintColor={theme.accent}
                size={20}
              />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 12 },
  tarjeta: { borderRadius: 12, paddingHorizontal: 16 },
  tarjetaPerfil: { alignItems: "center", paddingVertical: 24, gap: 4 },
  avatar: { marginBottom: 8 },
  nombre: { fontSize: 20, fontWeight: "600", textAlign: "center" },
  flecha: { position: "absolute", right: 16, top: 16 },
  fila: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  etiqueta: { fontSize: 16 },
  titulo: { fontSize: 13, fontWeight: "600", paddingTop: 12 },
  cerrar: { minHeight: 48, alignItems: "center", justifyContent: "center", borderWidth: 1 },
});
