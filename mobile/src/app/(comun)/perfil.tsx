import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { useSesion } from "@/auth/SesionProvider";
import { Avatar } from "@/components/Avatar";
import { CambiarFoto } from "@/components/CambiarFoto";
import { DatoDeLectura } from "@/components/DatoDeLectura";
import { FormularioDePerfil } from "@/components/FormularioDePerfil";
import { Pantalla } from "@/components/Pantalla";
import { useTheme } from "@/hooks/use-theme";
import { TEXTO_DEL_ROL } from "@/navegacion/barras";

// ¿Qué? Pantalla «Perfil»: foto, nombre y rol arriba, luego «Información personal» y, según el rol, un
//       bloque con sus datos propios (Residente: conjunto y unidad; Reciclador: localidad y asociación;
//       Administrador de Conjunto: sus conjuntos; Administrador del Sistema: ninguno).
// ¿Para qué? Es el perfil de la web (ProfilePage) para los 4 roles. En la web los dos bloques van lado a
//           lado; en el celular van uno debajo del otro.
// ¿Impacto? «Editar» cambia «Información personal» por el formulario (nombre, apellidos, teléfono y, en el Reciclador,
//           asociación y visibilidad). El Administrador del Sistema no edita esos datos, igual que en la web, pero los 4
//           roles pueden cambiar su foto (CambiarFoto).
export default function Perfil() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { perfil, recargarPerfil } = useSesion();
  const [editando, setEditando] = useState(false);
  const [guardado, setGuardado] = useState(false);
  if (!perfil) return null;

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

  const tarjeta = [styles.tarjeta, { backgroundColor: theme.card, borderColor: theme.border }];

  return (
    <Pantalla>
      <ScrollView
        contentContainerStyle={styles.contenido}
        style={{ backgroundColor: theme.background }}
      >
        <View style={styles.cabecera}>
          <Avatar perfil={perfil} tamano={96} />
          <CambiarFoto />
          <Text accessibilityRole="header" style={[styles.nombre, { color: theme.text }]}>
            {nombre}
          </Text>
          <Text style={{ color: theme.textMuted }}>{t(TEXTO_DEL_ROL[perfil.role_id])}</Text>
        </View>

        {guardado && (
          <Text accessibilityRole="alert" style={[styles.exito, { color: theme.link }]}>
            ✓ {t("profile.updateSuccess")}
          </Text>
        )}

        <View style={tarjeta}>
          <View style={styles.encabezadoTarjeta}>
            <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
              {t("profile.personalInfoSection.title")}
            </Text>
            {puedeEditar && !editando && (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setGuardado(false);
                  setEditando(true);
                }}
                style={[
                  styles.botonEditar,
                  { backgroundColor: theme.inset, borderColor: theme.borderControl },
                ]}
              >
                <Text style={{ color: theme.text, fontWeight: "600" }}>{t("common.edit")}</Text>
              </Pressable>
            )}
          </View>
          {editando ? (
            <FormularioDePerfil
              alCancelar={() => setEditando(false)}
              alGuardar={async () => {
                await recargarPerfil();
                setEditando(false);
                setGuardado(true);
              }}
              perfil={perfil}
            />
          ) : (
            <>
              <DatoDeLectura etiqueta={t("profile.fields.fullName")} valor={nombre} />
              <DatoDeLectura
                etiqueta={t("common.phone")}
                valor={hayTelefono ? perfil.numero_telefonico : t("profile.notRegistered")}
              />
              {esReciclador && (
                <DatoDeLectura
                  etiqueta={t("profile.fields.directoryVisibility")}
                  valor={
                    perfil.mostrar_contacto_directorio
                      ? t("profile.fields.directoryVisibilityOn")
                      : t("profile.fields.directoryVisibilityOff")
                  }
                />
              )}
              <DatoDeLectura etiqueta={t("common.email")} valor={perfil.email} />
            </>
          )}
        </View>

        {hayDatosDeRol && (
          <View style={tarjeta}>
            <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
              {tituloDatosDeRol}
            </Text>
            {esResidente && !!perfil.nombre_conjunto && (
              <DatoDeLectura
                etiqueta={t("profile.fields.conjunto")}
                valor={perfil.nombre_conjunto}
              />
            )}
            {esResidente && !!(perfil.torre || perfil.apto) && (
              <DatoDeLectura
                etiqueta={t("profile.fields.unit")}
                valor={t("profile.fields.unitFormat", {
                  torre: perfil.torre ?? "",
                  apto: perfil.apto ?? "",
                })}
              />
            )}
            {esReciclador && !!perfil.nombre_localidad && (
              <DatoDeLectura
                etiqueta={t("profile.fields.baseLocality")}
                valor={perfil.nombre_localidad}
              />
            )}
            {esReciclador && !!perfil.asociacion && (
              <DatoDeLectura etiqueta={t("profile.fields.association")} valor={perfil.asociacion} />
            )}
            {esAdminConjunto &&
              conjuntos.map((conjunto) => (
                <DatoDeLectura
                  key={conjunto}
                  etiqueta={t("profile.fields.conjunto")}
                  valor={conjunto}
                />
              ))}
          </View>
        )}
      </ScrollView>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 20, gap: 16 },
  cabecera: { alignItems: "center", gap: 6, paddingVertical: 8 },
  nombre: { fontSize: 22, fontWeight: "700", textAlign: "center" },
  tarjeta: { borderWidth: 1, borderRadius: 12, padding: 16, gap: 8 },
  titulo: { fontSize: 15, fontWeight: "700", marginBottom: 4 },
  encabezadoTarjeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  botonEditar: {
    borderWidth: 1,
    borderRadius: 8,
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: "center",
  },
  exito: { fontSize: 15 },
});
