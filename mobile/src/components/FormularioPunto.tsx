import { useState } from "react";
import { AccessibilityInfo, ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { mensajeDeError } from "@/api/mensaje-de-error";
import { Boton } from "@/components/Boton";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { ImagenAdjunta } from "@/components/ImagenAdjunta";
import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { Tarjeta } from "@/components/Tarjeta";
import { useImagenAdjunta } from "@/hooks/use-imagen-adjunta";
import { useLocalidadesConFallo } from "@/hooks/use-localidades";
import { useTheme } from "@/hooks/use-theme";
import { crearPunto, editarPunto } from "@/puntos/admin";
import {
  PUNTO_DIRECCION_MAX_LENGTH,
  PUNTO_ENCARGADO_MAX_LENGTH,
  PUNTO_MOTIVO_MAX_LENGTH,
  PUNTO_NOMBRE_MAX_LENGTH,
  PUNTO_TELEFONO_MAX_LENGTH,
  PUNTO_VACIO,
  cuerpoDePunto,
  datosDeUnPunto,
  errorDeCampo,
  type DatosPunto,
  type PuntoAdmin,
} from "@/puntos/reglas";

const SIN_LOCALIDAD = "";
const OBLIGATORIOS = ["nombre", "idLocalidad", "direccion"] as const;
type Obligatorio = (typeof OBLIGATORIOS)[number];

// ¿Qué? El formulario de un punto de acopio: nombre, localidad y dirección; el contacto (opcional) en su tarjeta; la foto opcional; y los
//       botones fijos abajo. Para crear envía `POST /api/v1/admin/puntos-acopio`; con `punto` es el de EDITAR y envía `PUT .../{id}`, con
//       un «motivo del cambio» opcional que el backend deja como comentario del punto.
// ¿Para qué? Es `PuntoAcopioForm.tsx` de la web, en pantalla completa (issue #899). Se piensa un lugar de lo general a lo particular.
// ¿Impacto? «Guardar» está apagado mientras falte nombre, localidad o dirección, o mientras sube la foto; como apagado no se puede tocar,
//           cada error sale al salir de su campo. Si el envío falla no se pierde nada de lo escrito ni la foto. Si las localidades no
//           cargan, el campo lo dice y deja reintentar.
export function FormularioPunto({
  punto,
  alCancelar,
  alGuardado,
}: {
  punto?: PuntoAdmin;
  alCancelar: () => void;
  alGuardado: (guardado: PuntoAdmin) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "puntosAdmin.form";
  const { localidades, fallo, reintentar } = useLocalidadesConFallo();
  const imagen = useImagenAdjunta();
  const editando = !!punto;
  const [datos, setDatos] = useState<DatosPunto>(punto ? datosDeUnPunto(punto) : PUNTO_VACIO);
  const [fotoActual, setFotoActual] = useState(punto?.url_foto ?? "");
  const [tocados, setTocados] = useState<Partial<Record<Obligatorio, boolean>>>({});
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function poner(campo: keyof DatosPunto, valor: string) {
    setDatos((previo) => ({ ...previo, [campo]: valor }));
    setError(null);
  }

  const tocar = (campo: Obligatorio) => setTocados((previo) => ({ ...previo, [campo]: true }));
  const mensaje = (campo: Obligatorio) => {
    const clave = errorDeCampo(campo, datos);
    return tocados[campo] && clave ? t(`${k}.validacion.${clave}`) : undefined;
  };
  const incompleto = OBLIGATORIOS.some((campo) => errorDeCampo(campo, datos));

  async function guardar() {
    setEnviando(true);
    setError(null);
    try {
      const cuerpo = cuerpoDePunto(datos, imagen.url || fotoActual || null, editando);
      const guardado = punto
        ? await editarPunto(punto.id_punto_acopio, cuerpo)
        : await crearPunto(cuerpo);
      AccessibilityInfo.announceForAccessibility(t(`${k}.${editando ? "actualizado" : "creado"}`));
      alGuardado(guardado);
    } catch (fallo) {
      setError(mensajeDeError(fallo, t(`${k}.${editando ? "errorEditar" : "errorCrear"}`), t));
      setEnviando(false);
    }
  }

  const opciones = [
    { id: SIN_LOCALIDAD, nombre: t(`${k}.localidadElegir`) },
    ...localidades.map((l) => ({ id: String(l.id_localidad), nombre: l.nombre_localidad })),
  ];
  const errorLocalidad = mensaje("idLocalidad");

  return (
    <>
      <ScrollDeFormulario
        contentContainerStyle={styles.formulario}
        keyboardShouldPersistTaps="handled"
        style={styles.llenar}
      >
        <CampoDeTexto
          alCambiar={(v) => poner("nombre", v)}
          error={mensaje("nombre")}
          etiqueta={t(`${k}.nombre`)}
          maxLength={PUNTO_NOMBRE_MAX_LENGTH}
          onBlur={() => tocar("nombre")}
          placeholder={t(`${k}.nombrePlaceholder`)}
          valor={datos.nombre}
        />

        <View style={styles.grupo}>
          <Text style={[styles.etiqueta, { color: theme.text }]}>{t(`${k}.localidad`)}</Text>
          {fallo ? (
            <>
              <Text accessibilityRole="alert" style={{ color: theme.error }}>
                {t(`${k}.errorLocalidades`)}
              </Text>
              <Boton
                alPresionar={reintentar}
                etiqueta={t("estados.reintentar")}
                variante="secundario"
              />
            </>
          ) : localidades.length === 0 ? (
            <ActivityIndicator color={theme.accent} />
          ) : (
            <SelectorConjunto
              sinBuscador
              activo={datos.idLocalidad}
              conjuntos={opciones}
              etiqueta={t(`${k}.localidad`)}
              onCambiar={(id) => {
                poner("idLocalidad", id);
                tocar("idLocalidad");
              }}
              textos={{
                elegir: t("puntosAdmin.selector.elegir"),
                buscar: t("puntosAdmin.selector.buscar"),
                sinResultados: t("puntosAdmin.selector.sinResultados"),
              }}
            />
          )}
          {errorLocalidad ? (
            <Text accessibilityRole="alert" style={{ color: theme.error, fontSize: 13 }}>
              {errorLocalidad}
            </Text>
          ) : null}
        </View>

        <CampoDeTexto
          alCambiar={(v) => poner("direccion", v)}
          error={mensaje("direccion")}
          etiqueta={t(`${k}.direccion`)}
          maxLength={PUNTO_DIRECCION_MAX_LENGTH}
          onBlur={() => tocar("direccion")}
          placeholder={t(`${k}.direccionPlaceholder`)}
          valor={datos.direccion}
        />

        <Tarjeta estilo={styles.contacto}>
          <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
            {t(`${k}.contacto`)}
          </Text>
          <CampoDeTexto
            alCambiar={(v) => poner("encargado", v)}
            etiqueta={t(`${k}.encargado`)}
            maxLength={PUNTO_ENCARGADO_MAX_LENGTH}
            valor={datos.encargado}
          />
          <CampoDeTexto
            alCambiar={(v) => poner("telefono", v)}
            etiqueta={t(`${k}.telefono`)}
            keyboardType="phone-pad"
            maxLength={PUNTO_TELEFONO_MAX_LENGTH}
            valor={datos.telefono}
          />
          <Text style={{ color: theme.textMuted, fontSize: 13 }}>{t(`${k}.datosPersonales`)}</Text>
        </Tarjeta>

        <ImagenAdjunta
          actual={fotoActual}
          alQuitarActual={() => setFotoActual("")}
          etiqueta={t(`${k}.foto`)}
          etiquetaActual={t(`${k}.fotoActual`)}
          imagen={imagen}
        />
        {editando ? (
          <CampoDeTexto
            alCambiar={(v) => poner("motivo", v)}
            etiqueta={t(`${k}.motivo`)}
            maxLength={PUNTO_MOTIVO_MAX_LENGTH}
            multiline
            placeholder={t(`${k}.motivoPlaceholder`)}
            valor={datos.motivo}
          />
        ) : null}

        {error ? (
          <Text accessibilityRole="alert" style={{ color: theme.error }}>
            {error}
          </Text>
        ) : null}
      </ScrollDeFormulario>

      <View style={[styles.botones, { borderTopColor: theme.border }]}>
        <Boton
          alPresionar={alCancelar}
          deshabilitado={enviando}
          estilo={styles.boton}
          etiqueta={t("common.cancel")}
          variante="secundario"
        />
        <Boton
          alPresionar={() => void guardar()}
          cargando={enviando}
          deshabilitado={incompleto || imagen.subiendo}
          estilo={styles.boton}
          etiqueta={t(`${k}.${editando ? "guardarCambios" : "guardar"}`)}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  llenar: { flex: 1 },
  formulario: { gap: 16, padding: 16 },
  grupo: { gap: 8 },
  etiqueta: { fontSize: 14, fontWeight: "600" },
  contacto: { gap: 12 },
  titulo: { fontSize: 15, fontWeight: "700" },
  botones: { flexDirection: "row", gap: 12, padding: 16, borderTopWidth: 1 },
  boton: { flex: 1 },
});
