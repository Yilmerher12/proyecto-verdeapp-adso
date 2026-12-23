import { useEffect, useState } from "react";
import { Keyboard, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { mensajeDeError } from "@/api/mensaje-de-error";
import { Boton } from "@/components/Boton";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { HojaInferior } from "@/components/HojaInferior";
import { Tarjeta } from "@/components/Tarjeta";
import { VentanaConfirmacion } from "@/components/VentanaConfirmacion";
import { Tiempos } from "@/constants/animaciones";
import { Espacios } from "@/constants/theme";
import { formatearFechaHora } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";
import { agregarComentario, pedirComentarios } from "@/puntos/admin";
import { COMENTARIO_MAX_LENGTH, type ComentarioPunto } from "@/puntos/reglas";

// ¿Qué? Las notas internas de un punto de acopio: un aviso corto, «+ Nueva nota» y una tarjeta por nota (autor, fecha, hora y texto) de la
//       más nueva a la más vieja. Se escribe en una hoja inferior con contador. En el backend y en la web se llaman «comentarios».
// ¿Para qué? Es `ComentariosPunto.tsx` de la web (sección 11.4 de la investigación, issue #900). Dejan constancia de por qué cambió un punto
//           (el «motivo del cambio» de la edición queda aquí también). Solo se agregan: no se editan ni se borran, y solo las ve el
//           Administrador del Sistema.
// ¿Impacto? Se piden al abrir y con «Reintentar». «Guardar» pide confirmación; si falla, el texto se conserva y sale el motivo. La nota nueva aparece arriba sin
//           volver a pedir la lista. Cerrar la hoja con texto escrito pregunta antes de descartarlo. Una nota de una cuenta ya eliminada
//           dice «Cuenta eliminada».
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
  const [escribiendo, setEscribiendo] = useState(false);
  const [pregunta, setPregunta] = useState<"guardar" | "descartar" | null>(null);
  // ¿Qué? La última pregunta mostrada, para que la ventana no cambie de texto mientras se desvanece.
  const [ultima, setUltima] = useState<"guardar" | "descartar">("guardar");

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

  // ¿Qué? Abre la ventana cuando el teclado ya bajó; si no está abierto, de una vez.
  // ¿Impacto? Abrirla mientras la hoja bajaba con el teclado se veía como un fallo. El plazo de 400 ms cubre el caso en que Android no
  //           avisa que el teclado se cerró.
  function preguntar(cual: "guardar" | "descartar") {
    setError(null);
    setUltima(cual);
    if (!Keyboard.isVisible()) return setPregunta(cual);
    let plazo: ReturnType<typeof setTimeout> | undefined = undefined;
    const abrir = () => {
      clearTimeout(plazo);
      oyente.remove();
      setPregunta(cual);
    };
    const oyente = Keyboard.addListener("keyboardDidHide", abrir);
    plazo = setTimeout(abrir, 400);
    Keyboard.dismiss();
  }

  // ¿Qué? Cierra en orden: primero la ventana y, cuando ya se fue, la hoja.
  // ¿Impacto? Cerrar las dos a la vez se veía a tirones. Hasta que la hoja baja, `enviando` sigue puesto para que no se guarde dos veces.
  function cerrarTodo() {
    setPregunta(null);
    setTimeout(() => {
      setEscribiendo(false);
      setTexto("");
      setEnviando(false);
    }, Tiempos.hoja + 50);
  }

  // ¿Qué? Toque en el fondo o botón atrás de Android. Mientras se guarda no se cierra. El teclado se baja antes que lo demás.
  function cerrar() {
    if (enviando) return;
    if (texto.trim()) return preguntar("descartar");
    Keyboard.dismiss();
    setTexto("");
    setError(null);
    setEscribiendo(false);
  }

  // ¿Qué? «Guardar» pregunta antes: una nota guardada no se puede editar ni borrar.
  function pedirGuardar() {
    preguntar("guardar");
  }

  async function guardar() {
    const limpio = texto.trim();
    if (!limpio) return;
    setEnviando(true);
    setError(null);
    try {
      const creado = await agregarComentario(idPunto, limpio);
      setComentarios((previos) => [creado, ...(previos ?? [])]);
      cerrarTodo();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t(`${k}.errorAgregar`), t));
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

      {comentarios === null ? (
        <EsqueletoLista filas={3} />
      ) : (
        <>
          <Boton alPresionar={() => setEscribiendo(true)} etiqueta={t(`${k}.nueva`)} />
          {comentarios.length === 0 ? (
            <EstadoVacio titulo={t(`${k}.vacioTitulo`)} mensaje={t(`${k}.vacio`)} />
          ) : (
            comentarios.map((c) => {
              const quien = c.autor || t(`${k}.autorEliminado`);
              const cuando = formatearFechaHora(c.created_at);
              return (
                <Tarjeta
                  key={c.id_comentario}
                  accesibilidad={`${quien}, ${cuando}. ${c.texto}`}
                  estilo={styles.comentario}
                >
                  <Text style={[styles.menor, { color: theme.textMuted }]}>
                    {t(`${k}.de`, { autor: quien, fecha: cuando })}
                  </Text>
                  <Text selectable style={{ color: theme.text }}>
                    {c.texto}
                  </Text>
                </Tarjeta>
              );
            })
          )}
        </>
      )}

      <HojaInferior alCerrar={cerrar} visible={escribiendo}>
        <ScrollView contentContainerStyle={styles.hoja} keyboardShouldPersistTaps="handled">
          <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
            {t(`${k}.tituloNueva`)}
          </Text>
          <CampoDeTexto
            alCambiar={(valor) => {
              setTexto(valor);
              setError(null);
            }}
            ayuda={`${texto.length} / ${COMENTARIO_MAX_LENGTH}`}
            etiqueta={t(`${k}.etiqueta`)}
            maxLength={COMENTARIO_MAX_LENGTH}
            multiline
            placeholder={t(`${k}.placeholder`)}
            valor={texto}
          />
          <Boton
            alPresionar={pedirGuardar}
            cargando={enviando}
            deshabilitado={!texto.trim()}
            etiqueta={t(`${k}.guardar`)}
          />
        </ScrollView>
        <VentanaConfirmacion
          alCancelar={() => {
            setPregunta(null);
            setError(null);
          }}
          alConfirmar={() => {
            if (pregunta === "guardar") void guardar();
            else cerrarTodo();
          }}
          cancelar={t(`${k}.seguir`)}
          color={ultima === "guardar" ? "verde" : "rojo"}
          confirmar={t(ultima === "guardar" ? `${k}.guardarSi` : `${k}.descartar`)}
          enviando={enviando}
          error={error}
          mensaje={ultima === "guardar" ? t(`${k}.guardarCuerpo`) : undefined}
          titulo={t(ultima === "guardar" ? `${k}.guardarTitulo` : `${k}.descartarTitulo`)}
          visible={pregunta !== null}
        />
      </HojaInferior>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: Espacios.m },
  comentario: { padding: Espacios.m, gap: Espacios.xs },
  menor: { fontSize: 12 },
  hoja: { paddingHorizontal: Espacios.l, paddingBottom: Espacios.xl, gap: Espacios.m },
  titulo: { fontSize: 17, fontWeight: "700" },
});
