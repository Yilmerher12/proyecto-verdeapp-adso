import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import {
  CATEGORIA_TEXTO_MAX,
  categoriaRepetida,
  guardarCategoria,
  type Categoria,
} from "@/admin-sistema/contenido";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { Boton } from "@/components/Boton";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { HojaInferior } from "@/components/HojaInferior";
import { ImagenAdjunta } from "@/components/ImagenAdjunta";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { Tiempos } from "@/constants/animaciones";
import { Espacios } from "@/constants/theme";
import { useImagenAdjunta } from "@/hooks/use-imagen-adjunta";
import { useTheme } from "@/hooks/use-theme";
import { alBajarElTeclado } from "@/teclado/al-bajar-teclado";

// ¿Qué? Hoja para crear una categoría o editar `categoria`. Se monta al abrirla, así cada vez empieza limpia.
export function HojaCategoria({
  categoria,
  categorias,
  alCerrar,
  alGuardada,
}: {
  categoria: Categoria | null;
  categorias: Categoria[];
  alCerrar: () => void;
  alGuardada: (mensaje: string) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const imagen = useImagenAdjunta();
  const { pedirConfirmacion, ventana } = useConfirmar();
  const [nombre, setNombre] = useState(categoria?.nombre ?? "");
  const [frase, setFrase] = useState(categoria?.frase ?? "");
  const [actual, setActual] = useState(categoria?.url_portada ?? "");
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const repetida = categoriaRepetida(
    nombre,
    categorias.filter((c) => c.id_categoria !== categoria?.id_categoria).map((c) => c.nombre),
  );
  const incompleto = !nombre.trim() || !frase.trim() || !!repetida || imagen.subiendo;
  const cambiado =
    nombre !== (categoria?.nombre ?? "") ||
    frase !== (categoria?.frase ?? "") ||
    actual !== (categoria?.url_portada ?? "") ||
    !!imagen.url;

  function cerrar() {
    if (guardando) return;
    if (!cambiado) return alCerrar();
    alBajarElTeclado(() =>
      pedirConfirmacion({
        titulo: t("common.descartar.titulo"),
        mensaje: t("common.descartar.mensaje"),
        confirmar: t("common.descartar.si"),
        cancelar: t("common.descartar.no"),
        color: "rojo",
        alConfirmar: () => setTimeout(alCerrar, Tiempos.hoja + 50),
      }),
    );
  }

  async function guardar() {
    setGuardando(true);
    setError(null);
    try {
      await guardarCategoria(
        { nombre, frase, url_portada: imagen.url || actual || null },
        categoria?.id_categoria,
      );
      alGuardada(t(categoria ? "contenidoAdmin.guardada" : "contenidoAdmin.creada"));
    } catch (e) {
      setError(mensajeDeError(e, t("common.saveError"), t));
      setGuardando(false);
    }
  }

  return (
    <HojaInferior alCerrar={cerrar} estiloHoja={styles.hoja} visible>
      <ScrollView
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
        style={styles.scroll}
      >
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {t(categoria ? "contenidoAdmin.editar" : "contenidoAdmin.nueva")}
        </Text>
        <CampoDeTexto
          etiqueta={t("contenidoAdmin.nombre")}
          valor={nombre}
          alCambiar={setNombre}
          maxLength={CATEGORIA_TEXTO_MAX}
          error={repetida ? t("contenidoAdmin.repetida", { nombre: repetida }) : undefined}
        />
        <CampoDeTexto
          etiqueta={t("contenidoAdmin.frase")}
          valor={frase}
          alCambiar={setFrase}
          placeholder={t("contenidoAdmin.frasePlaceholder")}
          maxLength={CATEGORIA_TEXTO_MAX}
        />
        <ImagenAdjunta
          etiqueta={t("contenidoAdmin.portada")}
          imagen={imagen}
          actual={actual}
          alQuitarActual={() => setActual("")}
        />
        {error ? (
          <Text accessibilityRole="alert" style={{ color: theme.error }}>
            {error}
          </Text>
        ) : null}
        <View style={styles.botones}>
          <Boton
            alPresionar={cerrar}
            deshabilitado={guardando}
            estilo={styles.boton}
            etiqueta={t("common.cancel")}
            variante="secundario"
          />
          <Boton
            alPresionar={() => void guardar()}
            cargando={guardando}
            deshabilitado={incompleto}
            estilo={styles.boton}
            etiqueta={t(categoria ? "common.save" : "contenidoAdmin.crear")}
          />
        </View>
      </ScrollView>
      {ventana}
    </HojaInferior>
  );
}

const styles = StyleSheet.create({
  hoja: { paddingHorizontal: Espacios.l, paddingBottom: Espacios.xl },
  scroll: { flexShrink: 1 },
  contenido: { gap: Espacios.m },
  titulo: { fontSize: 18, fontWeight: "700" },
  botones: { flexDirection: "row", gap: Espacios.m },
  boton: { flex: 1 },
});
