import { useRouter } from "expo-router";
import { Check, ChevronRight, ExternalLink } from "lucide-react-native";
import { useEffect, useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { abrirDocumentoLegal } from "@/api/documentos-legales";
import { useSesion } from "@/auth/SesionProvider";
import { Avatar } from "@/components/Avatar";
import { Boton } from "@/components/Boton";
import { Fila } from "@/components/Fila";
import { HojaInferior } from "@/components/HojaInferior";
import { Pantalla } from "@/components/Pantalla";
import { Tarjeta } from "@/components/Tarjeta";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { Tiempos } from "@/constants/animaciones";
import { Espacios, Medidas } from "@/constants/theme";
import { useReducirMovimiento } from "@/hooks/use-reducir-movimiento";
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

// ¿Qué? Pantalla «Cuenta» (la abre la foto del encabezado): una fila compacta de perfil arriba y tres grupos con título: «Cuenta»
//       (cambiar contraseña), «Preferencias» (idioma y tema, con su valor a la vista) y «Ayuda y legal» (soporte técnico, términos de
//       uso y política de privacidad), y «Cerrar sesión» al final, con el botón de peligro (rojo) y su confirmación.
// ¿Para qué? Es el lugar común de los cuatro roles para lo de la cuenta. Antes era una tarjeta grande con foto, nombre y rol (que se
//           repetían al abrir el perfil), cinco filas de idioma y tema siempre abiertas y nada de enlaces legales: la pantalla era más
//           larga que el teléfono y «Cerrar sesión» quedaba lejos (rediseño #847, sección 8.1, issue #879).
// ¿Impacto? Idioma y tema abren una hoja inferior (`HojaInferior`) con las opciones y una marca en la elegida; al elegir, se aplica al
//           instante, se guarda en el teléfono (src/preferencias/preferencias.ts) y la hoja se cierra. Los términos y la privacidad se
//           abren en el navegador del teléfono con `abrirDocumentoLegal`. «Soporte técnico» abre la pantalla de soporte (issue #792); el
//           Administrador del Sistema no la ve porque él atiende las consultas en «Solicitudes». El perfil completo y cambiar contraseña
//           son pantallas aparte.
type Hoja = "idioma" | "tema" | null;

export default function Cuenta() {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const sinMovimiento = useReducirMovimiento();
  const { perfil, cerrarSesion } = useSesion();
  const [tema, setTema] = useState<Tema>("automatico");
  const [hoja, setHoja] = useState<Hoja>(null);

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
        <Tarjeta
          accesibilidad={t("cuenta.verPerfil")}
          alPresionar={() => router.push("/perfil")}
          estilo={styles.perfil}
        >
          <Avatar perfil={perfil} tamano={48} />
          <View style={styles.datos}>
            <Text numberOfLines={1} style={[styles.nombre, { color: theme.text }]}>
              {nombre}
            </Text>
            {perfil && (
              <Text style={{ color: theme.textMuted }}>
                {t(TEXTO_DEL_ROL[perfil.role_id])} · {t("cuenta.verPerfil")}
              </Text>
            )}
          </View>
          <ChevronRight color={theme.textMuted} size={20} />
        </Tarjeta>

        <Grupo titulo={t("cuenta.grupos.cuenta")}>
          <FilaDeAjuste
            alPresionar={() => router.push("/cambiar-contrasena")}
            etiqueta={t("cuenta.cambiarContrasena")}
            primera
          />
        </Grupo>

        <Grupo titulo={t("cuenta.grupos.preferencias")}>
          <FilaDeAjuste
            alPresionar={() => setHoja("idioma")}
            etiqueta={t("language.selector")}
            primera
            valor={t(`language.${i18n.language}`)}
          />
          <FilaDeAjuste
            alPresionar={() => setHoja("tema")}
            etiqueta={t("cuenta.tema")}
            valor={t(`cuenta.temas.${tema}`)}
          />
        </Grupo>

        <Grupo titulo={t("cuenta.grupos.ayuda")}>
          {perfil && perfil.role_id !== 1 && (
            <FilaDeAjuste
              alPresionar={() => router.push("/soporte")}
              etiqueta={t("cuenta.soporte")}
              primera
            />
          )}
          <FilaDeAjuste
            afuera
            alPresionar={() => void abrirDocumentoLegal("terminos-de-uso")}
            etiqueta={t("cuenta.terminos")}
            primera={perfil?.role_id === 1}
          />
          <FilaDeAjuste
            afuera
            alPresionar={() => void abrirDocumentoLegal("privacidad")}
            etiqueta={t("cuenta.privacidad")}
          />
        </Grupo>

        <Boton
          alPresionar={confirmarCierre}
          etiqueta={t("appShell.cerrarSesion")}
          variante="peligro"
        />
      </ScrollView>

      <HojaDeOpciones
        alCerrar={() => setHoja(null)}
        alElegir={(valor) => {
          void elegirIdioma(valor as Idioma);
          setHoja(null);
        }}
        elegida={i18n.language}
        opciones={IDIOMAS.map((idioma) => ({ valor: idioma, texto: t(`language.${idioma}`) }))}
        titulo={t("language.selector")}
        visible={hoja === "idioma"}
      />
      <HojaDeOpciones
        alCerrar={() => setHoja(null)}
        alElegir={(valor) => {
          setTema(valor as Tema);
          setHoja(null);
          // El tema se aplica cuando la hoja termina de bajar: cambiar todos los colores mientras ella se mueve se veía como un
          // parpadeo. Con «Reducir movimiento» no hay bajada que esperar.
          if (sinMovimiento) void elegirTema(valor as Tema);
          else setTimeout(() => void elegirTema(valor as Tema), Tiempos.hoja);
        }}
        elegida={tema}
        opciones={TEMAS.map((valor) => ({ valor, texto: t(`cuenta.temas.${valor}`) }))}
        titulo={t("cuenta.tema")}
        visible={hoja === "tema"}
      />
      {ventana}
    </Pantalla>
  );
}

// ¿Qué? Un grupo de ajustes: su título pequeño arriba y las filas dentro de una tarjeta, separadas por una línea fina.
function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.grupo}>
      <Text accessibilityRole="header" style={[styles.tituloGrupo, { color: theme.textMuted }]}>
        {titulo}
      </Text>
      <Tarjeta>{children}</Tarjeta>
    </View>
  );
}

// ¿Qué? Una fila de ajustes de al menos 48 px: la etiqueta a la izquierda y, a la derecha, su valor (si lo tiene) y una flecha;
//       o un ícono de «sale de la app» si abre la web (`afuera`).
function FilaDeAjuste({
  etiqueta,
  valor,
  alPresionar,
  primera = false,
  afuera = false,
}: {
  etiqueta: string;
  valor?: string;
  alPresionar: () => void;
  primera?: boolean;
  afuera?: boolean;
}) {
  const theme = useTheme();
  const Flecha = afuera ? ExternalLink : ChevronRight;
  return (
    <Fila primera={primera} estilo={styles.filaExterior}>
      <Pressable
        accessibilityLabel={valor ? `${etiqueta}, ${valor}` : etiqueta}
        accessibilityRole={afuera ? "link" : "button"}
        onPress={alPresionar}
        style={styles.fila}
      >
        <Text style={[styles.etiqueta, { color: theme.text }]}>{etiqueta}</Text>
        {valor ? <Text style={{ color: theme.textMuted }}>{valor}</Text> : null}
        <Flecha color={theme.textMuted} size={18} />
      </Pressable>
    </Fila>
  );
}

// ¿Qué? La hoja inferior de idioma o de tema: el título y una fila por opción, con una marca en la elegida. Tocar una opción la elige.
// ¿Impacto? La marca no es lo único que dice cuál está elegida: la fila se anuncia como «seleccionada» a los lectores de pantalla.
function HojaDeOpciones({
  visible,
  alCerrar,
  titulo,
  opciones,
  elegida,
  alElegir,
}: {
  visible: boolean;
  alCerrar: () => void;
  titulo: string;
  opciones: { valor: string; texto: string }[];
  elegida: string;
  alElegir: (valor: string) => void;
}) {
  const theme = useTheme();
  return (
    <HojaInferior alCerrar={alCerrar} estiloHoja={styles.hoja} visible={visible}>
      <Text accessibilityRole="header" style={[styles.tituloHoja, { color: theme.text }]}>
        {titulo}
      </Text>
      {opciones.map((opcion, i) => {
        const activa = opcion.valor === elegida;
        return (
          <Pressable
            key={opcion.valor}
            accessibilityRole="radio"
            accessibilityState={{ checked: activa }}
            onPress={() => alElegir(opcion.valor)}
            style={[
              styles.opcion,
              i < opciones.length - 1 && {
                borderBottomWidth: Medidas.lineaFina,
                borderBottomColor: theme.border,
              },
            ]}
          >
            <Text style={[styles.etiqueta, { color: theme.text }]}>{opcion.texto}</Text>
            {activa && <Check color={theme.accent} size={20} />}
          </Pressable>
        );
      })}
    </HojaInferior>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: Espacios.l, gap: Espacios.l },
  perfil: { flexDirection: "row", alignItems: "center", gap: Espacios.m },
  datos: { flex: 1 },
  nombre: { fontSize: 18, fontWeight: "600" },
  grupo: { gap: Espacios.s },
  tituloGrupo: { fontSize: 13, fontWeight: "600", paddingHorizontal: Espacios.xs },
  filaExterior: { paddingVertical: 0 },
  fila: {
    minHeight: Medidas.alturaTactil,
    flexDirection: "row",
    alignItems: "center",
    gap: Espacios.s,
  },
  etiqueta: { flex: 1, fontSize: 16 },
  hoja: { paddingHorizontal: Espacios.l, paddingBottom: Espacios.xl },
  tituloHoja: { fontSize: 17, fontWeight: "700", paddingBottom: Espacios.s },
  opcion: {
    minHeight: Medidas.alturaTactil,
    flexDirection: "row",
    alignItems: "center",
    gap: Espacios.m,
  },
});
