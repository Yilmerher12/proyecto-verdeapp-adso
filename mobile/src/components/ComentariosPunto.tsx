import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { mensajeDeError } from "@/api/mensaje-de-error";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { EsqueletoLista, EstadoDeError } from "@/components/EstadosComunes";
import { formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";
import { agregarComentario, pedirComentarios } from "@/puntos/admin";
import { COMENTARIO_MAX_LENGTH, type ComentarioPunto } from "@/puntos/reglas";

// ¿Qué? Los comentarios internos de un punto de acopio: la lista (del más reciente al más antiguo, con autor y fecha) y un campo para
//       agregar uno nuevo.
// ¿Para qué? Es `ComentariosPunto.tsx` de la web (sección 8.4 del prototipo). Dejan constancia de por qué cambió un punto (el «motivo
//           del cambio» de la edición queda aquí también). Solo se agregan: no se editan ni se borran, y solo los ve el Administrador
//           del Sistema.
// ¿Impacto? Se piden al abrir y con «Reintentar». Si agregar falla, el comentario escrito se conserva y sale el motivo. El nuevo
//           comentario aparece arriba sin volver a pedir la lista. Un comentario de una cuenta ya eliminada dice «Cuenta eliminada».
export function ComentariosPunto({ idPunto }: { idPunto: string }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "puntosAdmin.comentarios";
  const [comentarios, setComentarios] = useState<ComentarioPunto[] | null>(null);
  const [falloCarga, setFalloCarga] = useState<unknown>(null);
  const [intento, setIntento] = useState(0);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ¿Qué? Primera carga y «Reintentar»: cada vez que `intento` sube se vuelve a pedir la lista.
  useEffect(() => {
    let vigente = true;
    pedirComentarios(idPunto)
      .then((datos) => {
        if (!vigente) return;
        setFalloCarga(null);
        setComentarios(datos);
      })
      .catch((fallo) => {
        if (vigente) setFalloCarga(fallo);
      });
    return () => {
      vigente = false;
    };
  }, [idPunto, intento]);

  async function agregar() {
    const limpio = texto.trim();
    if (!limpio) return;
    setEnviando(true);
    setError(null);
    try {
      const creado = await agregarComentario(idPunto, limpio);
      setComentarios((previos) => [creado, ...(previos ?? [])]);
      setTexto("");
    } catch (fallo) {
      setError(mensajeDeError(fallo, t(`${k}.errorAgregar`), t));
    } finally {
      setEnviando(false);
    }
  }

  if (falloCarga) {
    return (
      <EstadoDeError
        alReintentar={() => {
          setFalloCarga(null);
          setIntento((n) => n + 1);
        }}
        error={falloCarga}
      />
    );
  }

  return (
    <View style={styles.contenedor}>
      <Text style={{ color: theme.textMuted, fontSize: 13 }}>{t(`${k}.nota`)}</Text>

      <CampoDeTexto
        alCambiar={(valor) => {
          setTexto(valor);
          setError(null);
        }}
        etiqueta={t(`${k}.etiqueta`)}
        maxLength={COMENTARIO_MAX_LENGTH}
        multiline
        placeholder={t(`${k}.placeholder`)}
        valor={texto}
      />
      {error ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {error}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: enviando || !texto.trim(), busy: enviando }}
        disabled={enviando || !texto.trim()}
        onPress={() => void agregar()}
        style={[
          styles.boton,
          { backgroundColor: theme.accent, opacity: enviando || !texto.trim() ? 0.5 : 1 },
        ]}
      >
        {enviando ? (
          <ActivityIndicator color={theme.onAccent} />
        ) : (
          <Text style={[styles.textoBoton, { color: theme.onAccent }]}>{t(`${k}.agregar`)}</Text>
        )}
      </Pressable>

      {comentarios === null ? (
        <EsqueletoLista filas={3} />
      ) : comentarios.length === 0 ? (
        <Text style={{ color: theme.textMuted }}>{t(`${k}.vacio`)}</Text>
      ) : (
        <View style={styles.lista}>
          {comentarios.map((c) => {
            const quien = c.autor || t(`${k}.autorEliminado`);
            const cuando = formatearFecha(c.created_at);
            return (
              <View
                key={c.id_comentario}
                accessibilityLabel={`${quien}, ${cuando}. ${c.texto}`}
                style={[
                  styles.comentario,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.menor, { color: theme.textMuted }]}>
                  {t(`${k}.de`, { autor: quien, fecha: cuando })}
                </Text>
                <Text selectable style={{ color: theme.text }}>
                  {c.texto}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: 12 },
  boton: { minHeight: 48, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  textoBoton: { fontSize: 16, fontWeight: "600" },
  lista: { gap: 10 },
  comentario: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 4 },
  menor: { fontSize: 12 },
});
