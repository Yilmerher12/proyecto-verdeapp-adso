import { Stack } from "expo-router";
import { useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { useSesion, type Perfil as PerfilDeSesion } from "@/auth/SesionProvider";
import { AvisoExito } from "@/components/AvisoExito";
import { CambiarFoto } from "@/components/CambiarFoto";
import { DatoDeLectura } from "@/components/DatoDeLectura";
import { Fila } from "@/components/Fila";
import { FormularioDePerfil } from "@/components/FormularioDePerfil";
import { Pantalla } from "@/components/Pantalla";
import { Tarjeta } from "@/components/Tarjeta";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { Espacios, Medidas } from "@/constants/theme";
import { useFormularioPerfil } from "@/hooks/use-formulario-perfil";
import { useTheme } from "@/hooks/use-theme";
import { TEXTO_DEL_ROL } from "@/navegacion/barras";

// ¿Qué? Pantalla «Perfil»: la foto (que se toca para cambiarla), el nombre y el rol en una tarjeta arriba, y luego dos grupos con título:
//       «Información personal» y, según el rol, un grupo con sus datos propios (Residente: conjunto y unidad; Reciclador: localidad y
//       asociación; Administrador de Conjunto: sus conjuntos; Administrador del Sistema: ninguno).
// ¿Para qué? Es el perfil de la web (ProfilePage) para los 4 roles. En el celular los dos grupos van uno debajo del otro. Se rehízo
//           para quitar el botón suelto «Cambiar foto», el botón «Editar» dentro de la tarjeta y el nombre repetido (rediseño #847,
//           sección 8.2, issue #880).
// ¿Impacto? «Editar» está en la barra de arriba, a la derecha. Al tocarlo, la misma pantalla pasa a formulario (nombre, apellidos,
//           teléfono y, en el Reciclador, asociación y visibilidad) con «Cancelar» a la izquierda de la barra y «Guardar» a la derecha.
//           «Cancelar» con cambios pregunta antes de perderlos. El Administrador del Sistema no edita esos datos (sin «Editar»), igual
//           que en la web, pero los 4 roles pueden cambiar su foto (CambiarFoto).
export default function Perfil() {
  const { perfil } = useSesion();
  return perfil ? <PerfilCargado perfil={perfil} /> : null;
}

function PerfilCargado({ perfil }: { perfil: PerfilDeSesion }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { recargarPerfil } = useSesion();
  const { pedirConfirmacion, ventana } = useConfirmar();
  const [editando, setEditando] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const f = useFormularioPerfil(perfil, async () => {
    await recargarPerfil();
    setEditando(false);
    setGuardado(true);
  });

  const nombre = `${perfil.first_name} ${perfil.last_name}`.trim();
  // ¿Qué? El backend manda «No registrado» o «N/A» cuando no hay teléfono; se muestra el texto traducido.
  const hayTelefono =
    !!perfil.numero_telefonico &&
    perfil.numero_telefonico !== "No registrado" &&
    perfil.numero_telefonico !== "N/A";

  const puedeEditar = perfil.role_id !== 1;
  const esResidente = perfil.role_id === 2;
  const esReciclador = perfil.role_id === 3;
  const esAdminConjunto = perfil.role_id === 4;
  const conjuntos = perfil.conjuntos_administrados ?? [];

  const hayDatosDeRol =
    (esResidente && !!(perfil.nombre_conjunto || perfil.torre || perfil.apto)) ||
    (esReciclador && !!(perfil.nombre_localidad || perfil.asociacion)) ||
    (esAdminConjunto && conjuntos.length > 0);
  const tituloDatosDeRol = esResidente
    ? t("profile.roleSection.residente")
    : esReciclador
      ? t("profile.roleSection.reciclador")
      : conjuntos.length === 1
        ? t("profile.managedConjuntoSingular")
        : t("profile.managedConjuntoPlural");

  // ¿Qué? «Cancelar»: sin cambios cierra el formulario; con cambios pregunta antes de perderlos.
  function cancelar() {
    if (!f.hayCambios) {
      setEditando(false);
      return;
    }
    pedirConfirmacion({
      titulo: t("profile.discard.title"),
      mensaje: t("profile.discard.message"),
      confirmar: t("profile.discard.confirm"),
      color: "rojo",
      alConfirmar: () => setEditando(false),
    });
  }

  // ¿Qué? Los botones de la barra: «Editar» a la derecha; en modo edición, «Cancelar» a la izquierda y «Guardar» a la derecha.
  const opcionesDeBarra = editando
    ? {
        headerBackVisible: false,
        headerLeft: () => <BotonDeBarra alPresionar={cancelar} texto={t("common.cancel")} />,
        headerRight: () => (
          <BotonDeBarra
            alPresionar={() => void f.guardar()}
            cargando={f.guardando}
            fuerte
            texto={t("common.save")}
          />
        ),
      }
    : {
        headerRight: puedeEditar
          ? () => (
              <BotonDeBarra
                alPresionar={() => {
                  setGuardado(false);
                  setEditando(true);
                }}
                texto={t("common.edit")}
              />
            )
          : undefined,
      };

  return (
    <Pantalla>
      <Stack.Screen options={opcionesDeBarra} />
      <ScrollView
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
        style={{ backgroundColor: theme.inset }}
      >
        <Tarjeta estilo={styles.cabecera}>
          <CambiarFoto />
          <Text accessibilityRole="header" style={[styles.nombre, { color: theme.text }]}>
            {nombre}
          </Text>
          <Text style={{ color: theme.textMuted }}>{t(TEXTO_DEL_ROL[perfil.role_id])}</Text>
        </Tarjeta>

        {guardado && <AvisoExito texto={t("profile.updateSuccess")} />}

        <Grupo titulo={t("profile.personalInfoSection.title")}>
          {editando ? (
            <FormularioDePerfil f={f} perfil={perfil} />
          ) : (
            <>
              <Fila primera>
                <DatoDeLectura
                  etiqueta={t("common.phone")}
                  valor={hayTelefono ? perfil.numero_telefonico : t("profile.notRegistered")}
                />
              </Fila>
              {esReciclador && (
                <Fila>
                  <DatoDeLectura
                    etiqueta={t("profile.fields.directoryVisibility")}
                    valor={
                      perfil.mostrar_contacto_directorio
                        ? t("profile.fields.directoryVisibilityOn")
                        : t("profile.fields.directoryVisibilityOff")
                    }
                  />
                </Fila>
              )}
              <Fila>
                <DatoDeLectura etiqueta={t("common.email")} valor={perfil.email} />
              </Fila>
            </>
          )}
        </Grupo>

        {hayDatosDeRol && (
          <Grupo titulo={tituloDatosDeRol}>
            {esResidente && !!perfil.nombre_conjunto && (
              <Fila primera>
                <DatoDeLectura
                  etiqueta={t("profile.fields.conjunto")}
                  valor={perfil.nombre_conjunto}
                />
              </Fila>
            )}
            {esResidente && !!(perfil.torre || perfil.apto) && (
              <Fila primera={!perfil.nombre_conjunto}>
                <DatoDeLectura
                  etiqueta={t("profile.fields.unit")}
                  valor={t("profile.fields.unitFormat", {
                    torre: perfil.torre ?? "",
                    apto: perfil.apto ?? "",
                  })}
                />
              </Fila>
            )}
            {esReciclador && !!perfil.nombre_localidad && (
              <Fila primera>
                <DatoDeLectura
                  etiqueta={t("profile.fields.baseLocality")}
                  valor={perfil.nombre_localidad}
                />
              </Fila>
            )}
            {esReciclador && !!perfil.asociacion && (
              <Fila primera={!perfil.nombre_localidad}>
                <DatoDeLectura
                  etiqueta={t("profile.fields.association")}
                  valor={perfil.asociacion}
                />
              </Fila>
            )}
            {esAdminConjunto &&
              conjuntos.map((conjunto, i) => (
                <Fila key={conjunto} primera={i === 0}>
                  <DatoDeLectura etiqueta={t("profile.fields.conjunto")} valor={conjunto} />
                </Fila>
              ))}
          </Grupo>
        )}
      </ScrollView>
      {ventana}
    </Pantalla>
  );
}

// ¿Qué? Un grupo de datos: su título pequeño arriba y el contenido dentro de una tarjeta.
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

// ¿Qué? Un botón de texto de la barra de arriba («Editar», «Cancelar», «Guardar»), de al menos 44 px de alto. `fuerte` lo pone en negrita
//       (la acción que confirma) y `cargando` cambia el texto por una rueda mientras se guarda.
function BotonDeBarra({
  texto,
  alPresionar,
  fuerte = false,
  cargando = false,
}: {
  texto: string;
  alPresionar: () => void;
  fuerte?: boolean;
  cargando?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityLabel={texto}
      accessibilityRole="button"
      accessibilityState={{ disabled: cargando, busy: cargando }}
      disabled={cargando}
      hitSlop={Espacios.xs}
      onPress={alPresionar}
      style={styles.botonDeBarra}
    >
      {cargando ? (
        <ActivityIndicator color={theme.link} />
      ) : (
        <Text style={{ color: theme.link, fontSize: 16, fontWeight: fuerte ? "700" : "500" }}>
          {texto}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: Espacios.l, gap: Espacios.l },
  cabecera: { alignItems: "center", gap: Espacios.xs, padding: Espacios.l },
  nombre: { fontSize: 22, fontWeight: "700", textAlign: "center" },
  grupo: { gap: Espacios.s },
  tituloGrupo: { fontSize: 13, fontWeight: "600", paddingHorizontal: Espacios.xs },
  botonDeBarra: {
    minHeight: Medidas.alturaTactil,
    minWidth: 44,
    paddingHorizontal: Espacios.s,
    alignItems: "center",
    justifyContent: "center",
  },
});
