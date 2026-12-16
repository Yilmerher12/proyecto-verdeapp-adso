import { useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTranslation } from "react-i18next";

import { mensajeDeError } from "@/api/mensaje-de-error";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { ImagenAdjunta } from "@/components/ImagenAdjunta";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { useImagenAdjunta } from "@/hooks/use-imagen-adjunta";
import { useLocalidades } from "@/hooks/use-localidades";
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

// ¿Qué? El formulario de un punto de acopio: nombre, dirección, localidad, encargado y teléfono (opcionales) y foto opcional. Para crear
//       envía `POST /api/v1/admin/puntos-acopio`; con `punto` es el de EDITAR y envía `PUT .../{id}`, con un «motivo del cambio»
//       opcional que el backend deja como comentario del punto.
// ¿Para qué? Es `PuntoAcopioForm.tsx` de la web, en pantalla completa (sección 8.3 del prototipo). Nombre, dirección y localidad son
//           obligatorios, igual que en la web.
// ¿Impacto? Si el envío falla no se pierde nada de lo escrito ni la foto. La foto se sube en cuanto se elige (`useImagenAdjunta`) y el botón
//           de guardar se apaga mientras sube. Los errores de cada campo salen al intentar guardar. Al editar, la foto actual se puede
//           quitar o reemplazar.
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
  const localidades = useLocalidades();
  const imagen = useImagenAdjunta();
  const editando = !!punto;
  const [datos, setDatos] = useState<DatosPunto>(punto ? datosDeUnPunto(punto) : PUNTO_VACIO);
  const [fotoActual, setFotoActual] = useState(punto?.url_foto ?? "");
  const [intento, setIntento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function poner(campo: keyof DatosPunto, valor: string) {
    setDatos((previo) => ({ ...previo, [campo]: valor }));
    setError(null);
  }

  const mensaje = (campo: "nombre" | "direccion" | "idLocalidad") => {
    const clave = errorDeCampo(campo, datos);
    return intento && clave ? t(`${k}.validacion.${clave}`) : undefined;
  };

  async function guardar() {
    setIntento(true);
    if (
      errorDeCampo("nombre", datos) ||
      errorDeCampo("direccion", datos) ||
      errorDeCampo("idLocalidad", datos)
    ) {
      return;
    }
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
    <View style={styles.formulario}>
      <CampoDeTexto
        alCambiar={(v) => poner("nombre", v)}
        error={mensaje("nombre")}
        etiqueta={t(`${k}.nombre`)}
        maxLength={PUNTO_NOMBRE_MAX_LENGTH}
        placeholder={t(`${k}.nombrePlaceholder`)}
        valor={datos.nombre}
      />
      <CampoDeTexto
        alCambiar={(v) => poner("direccion", v)}
        error={mensaje("direccion")}
        etiqueta={t(`${k}.direccion`)}
        maxLength={PUNTO_DIRECCION_MAX_LENGTH}
        placeholder={t(`${k}.direccionPlaceholder`)}
        valor={datos.direccion}
      />
      <View style={styles.fijo}>
        <SelectorConjunto
          sinBuscador
          activo={datos.idLocalidad}
          conjuntos={opciones}
          etiqueta={t(`${k}.localidad`)}
          onCambiar={(id) => poner("idLocalidad", id)}
          textos={{
            elegir: t("puntosAdmin.selector.elegir"),
            buscar: t("puntosAdmin.selector.buscar"),
            sinResultados: t("puntosAdmin.selector.sinResultados"),
          }}
        />
        {errorLocalidad ? (
          <Text accessibilityRole="alert" style={{ color: theme.error, fontSize: 13 }}>
            {errorLocalidad}
          </Text>
        ) : null}
      </View>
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
      {fotoActual && !imagen.url ? (
        <View style={styles.fijo}>
          <Text style={{ color: theme.text, fontSize: 14, fontWeight: "700" }}>
            {t(`${k}.foto`)}
          </Text>
          <Text style={{ color: theme.textMuted }}>{t(`${k}.fotoActual`)}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setFotoActual("")}
            style={styles.quitar}
          >
            <Text style={{ color: theme.error, fontWeight: "600" }}>
              {t("soporte.imagen.quitar")}
            </Text>
          </Pressable>
        </View>
      ) : (
        <ImagenAdjunta etiqueta={t(`${k}.foto`)} imagen={imagen} />
      )}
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

      <View style={styles.botones}>
        <Pressable
          accessibilityRole="button"
          disabled={enviando}
          onPress={alCancelar}
          style={[
            styles.boton,
            { backgroundColor: theme.inset, borderColor: theme.borderControl, borderWidth: 1 },
          ]}
        >
          <Text style={[styles.textoBoton, { color: theme.text }]}>{t("common.cancel")}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: enviando || imagen.subiendo, busy: enviando }}
          disabled={enviando || imagen.subiendo}
          onPress={() => void guardar()}
          style={[
            styles.boton,
            { backgroundColor: theme.accent, opacity: enviando || imagen.subiendo ? 0.5 : 1 },
          ]}
        >
          {enviando ? (
            <ActivityIndicator color={theme.onAccent} />
          ) : (
            <Text style={[styles.textoBoton, { color: theme.onAccent }]}>
              {t(`${k}.${editando ? "guardarCambios" : "guardar"}`)}
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  formulario: { gap: 16 },
  fijo: { gap: 8 },
  quitar: { minHeight: 44, justifyContent: "center", paddingHorizontal: 4 },
  botones: { flexDirection: "row", gap: 12 },
  boton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    minHeight: 48,
  },
  textoBoton: { fontSize: 16, fontWeight: "600" },
});
