import { useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from "react-native";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { useSesion } from "@/auth/SesionProvider";
import { AyudaMotivo } from "@/components/AyudaMotivo";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { ImagenAdjunta } from "@/components/ImagenAdjunta";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { useImagenAdjunta } from "@/hooks/use-imagen-adjunta";
import { useTheme } from "@/hooks/use-theme";
import { MOTIVO_OTROS, TEXTO_SOPORTE_MAX, motivosDelRol } from "@/soporte/motivos";

// ¿Qué? Convierte el error de enviar en el texto que ve la persona.
function mensajeDeEnvio(error: unknown, t: ReturnType<typeof useTranslation>["t"]): string {
  if (!isAxiosError(error)) return t("soporte.errorAlEnviar");
  if (!error.response) return t("serverError.message");
  if (error.response.status === 429) return t("common.tooManyRequests");
  const detalle = error.response.data?.detail;
  return typeof detalle === "string" ? detalle : t("soporte.errorAlEnviar");
}

type Conjunto = components["schemas"]["ConjuntoAdministradoResponse"];

// ¿Qué? Formulario «Escribir» de Soporte técnico: la persona elige el motivo de su consulta, escribe un comentario solo
//       si el motivo es «Otros» y la envía al Administrador del Sistema.
// ¿Para qué? Es `NovedadEnviadaForm` de la web. El nombre, el conjunto y la unidad salen de la cuenta: nadie los escribe.
// ¿Impacto? Con un motivo de la lista, el texto que se envía es el del propio motivo; con «Otros» es «Otros: <comentario>».
//           Solo un Administrador de Conjunto con más de un conjunto ve el selector «¿De qué conjunto hablas?».
//           Si el envío falla se conserva todo lo escrito. `alEnviar` avisa a «Mis novedades» para que se pida de nuevo.
export function FormularioSoporte({ alEnviar }: { alEnviar: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { perfil } = useSesion();
  const rolId = perfil?.role_id ?? 0;
  const [motivo, setMotivo] = useState("");
  const [texto, setTexto] = useState("");
  const [conjuntos, setConjuntos] = useState<Conjunto[]>([]);
  const [idConjunto, setIdConjunto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState(false);
  // ¿Qué? La persona dijo «Sí, ya la resolví» en la ayuda: se agradece y no se envía nada.
  const [resuelto, setResuelto] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const imagen = useImagenAdjunta();

  const esOtros = motivo === MOTIVO_OTROS;
  const prefijoOtros = `${t("soporte.motivos.otros")}: `;
  const maxTexto = TEXTO_SOPORTE_MAX - prefijoOtros.length;
  const faltaAlgo = !motivo || (esOtros && !texto.trim()) || imagen.subiendo;

  // ¿Qué? El Administrador de Conjunto pide sus conjuntos para poder decir de cuál habla.
  // ¿Impacto? Si falla, la lista queda vacía y el selector no aparece: la consulta se puede enviar igual.
  useEffect(() => {
    if (rolId !== 4) return;
    void api
      .get<Conjunto[]>("/api/v1/conjunto-panel/mis-conjuntos")
      .then(({ data }) => setConjuntos(data))
      .catch(() => setConjuntos([]));
  }, [rolId]);

  function elegirMotivo(clave: string) {
    setMotivo(clave);
    setExito(false);
    setResuelto(false);
    setError(null);
  }

  async function enviar() {
    setEnviando(true);
    setError(null);
    setExito(false);
    try {
      await api.post("/api/v1/novedades-enviadas", {
        texto: esOtros ? `${prefijoOtros}${texto.trim()}` : t(`soporte.motivos.${motivo}`),
        motivo,
        url_imagen: imagen.url || null,
        id_conjunto_residencial: idConjunto || null,
      });
      setMotivo("");
      setTexto("");
      imagen.limpiar();
      setExito(true);
      alEnviar();
    } catch (e) {
      setError(mensajeDeEnvio(e, t));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <ScrollView
      ref={scroll}
      contentContainerStyle={styles.contenido}
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: theme.background }}
    >
      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
        {t("soporte.formTitulo")}
      </Text>
      <Text style={{ color: theme.textMuted }}>{t("soporte.formAyuda")}</Text>

      {exito && (
        <Text
          accessibilityRole="alert"
          style={[styles.aviso, { color: theme.link, borderColor: theme.link }]}
        >
          {t("soporte.enviada")}
        </Text>
      )}
      {!!error && (
        <Text
          accessibilityRole="alert"
          style={[styles.aviso, { color: theme.error, borderColor: theme.error }]}
        >
          {error}
        </Text>
      )}

      {conjuntos.length > 1 && (
        <View style={styles.grupo}>
          <Text style={[styles.etiqueta, { color: theme.text }]}>
            {t("soporte.conjuntoEtiqueta")}
          </Text>
          <SelectorConjunto
            activo={idConjunto || conjuntos[0].id_conjunto_residencial}
            conjuntos={conjuntos.map((c) => ({
              id: c.id_conjunto_residencial,
              nombre: c.nombre_conjunto,
            }))}
            etiqueta={t("soporte.conjuntoEtiqueta")}
            onCambiar={setIdConjunto}
          />
          <Text style={{ color: theme.textMuted, fontSize: 13 }}>{t("soporte.conjuntoAyuda")}</Text>
        </View>
      )}

      <View accessibilityRole="radiogroup" style={styles.grupo}>
        <Text style={[styles.etiqueta, { color: theme.text }]}>{t("soporte.motivoTitulo")}</Text>
        {motivosDelRol(rolId).map((clave) => {
          const elegido = motivo === clave;
          return (
            <Pressable
              key={clave}
              accessibilityRole="radio"
              accessibilityState={{ checked: elegido }}
              onPress={() => elegirMotivo(clave)}
              style={[
                styles.motivo,
                {
                  backgroundColor: elegido ? theme.inset : theme.card,
                  borderColor: elegido ? theme.accent : theme.border,
                  borderWidth: elegido ? 2 : 1,
                },
              ]}
            >
              <SymbolView
                name={{
                  ios: elegido ? "largecircle.fill.circle" : "circle",
                  android: elegido ? "radio_button_checked" : "radio_button_unchecked",
                }}
                size={20}
                tintColor={elegido ? theme.accent : theme.textMuted}
              />
              <Text style={[styles.textoMotivo, { color: theme.text }]}>
                {t(`soporte.motivos.${clave}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <AyudaMotivo
        alNoResolver={() => scroll.current?.scrollToEnd({ animated: true })}
        alResolver={() => {
          setMotivo("");
          setResuelto(true);
        }}
        motivo={motivo}
      />
      {resuelto && !motivo && (
        <Text
          accessibilityRole="alert"
          style={[styles.aviso, { color: theme.link, borderColor: theme.link }]}
        >
          {t("soporte.ayuda.gracias")}
        </Text>
      )}

      <CampoDeTexto
        alCambiar={setTexto}
        ayuda={esOtros ? t("soporte.comentarioAyudaOtros") : t("soporte.comentarioAyudaApagado")}
        editable={esOtros}
        etiqueta={esOtros ? t("soporte.comentarioObligatorio") : t("soporte.comentario")}
        maxLength={maxTexto}
        multiline
        numberOfLines={4}
        placeholder={
          esOtros ? t("soporte.comentarioPlaceholder") : t("soporte.comentarioPlaceholderApagado")
        }
        valor={texto}
      />
      {esOtros && (
        <Text style={{ color: theme.textMuted, fontSize: 13, textAlign: "right" }}>
          {t("common.charCount", { actual: texto.length, max: maxTexto })}
        </Text>
      )}

      <ImagenAdjunta etiqueta={t("soporte.imagen.etiqueta")} imagen={imagen} />

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: enviando || faltaAlgo }}
        disabled={enviando || faltaAlgo}
        onPress={() => void enviar()}
        style={[
          styles.boton,
          { backgroundColor: theme.accent, opacity: enviando || faltaAlgo ? 0.5 : 1 },
        ]}
      >
        <Text style={[styles.textoBoton, { color: theme.onAccent }]}>
          {enviando ? t("soporte.enviando") : t("soporte.enviar")}
        </Text>
      </Pressable>
      {faltaAlgo && (
        <Text style={{ color: theme.textMuted, fontSize: 13 }}>
          {imagen.subiendo
            ? t("soporte.imagen.esperar")
            : motivo
              ? t("soporte.faltaComentario")
              : t("soporte.faltaMotivo")}
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 14 },
  titulo: { fontSize: 20, fontWeight: "700" },
  grupo: { gap: 8 },
  etiqueta: { fontSize: 14, fontWeight: "700" },
  aviso: { borderWidth: 1, borderRadius: 8, padding: 10, fontSize: 14, fontWeight: "600" },
  motivo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    padding: 12,
    minHeight: 48,
  },
  textoMotivo: { flex: 1, fontSize: 15 },
  boton: {
    minHeight: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  textoBoton: { fontSize: 16, fontWeight: "700" },
});
