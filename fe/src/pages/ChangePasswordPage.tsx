/**
 * Archivo: pages/ChangePasswordPage.tsx
 * Descripción: Página para cambiar la contraseña del usuario autenticado.
 * ¿Para qué? Permitir al usuario actualizar su contraseña ingresando la actual y la nueva.
 * ¿Impacto? Requiere contraseña actual como verificación — previene cambios no autorizados.
 */

import { ANCHO_PAGINA } from "@/config/anchoPagina";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Lock, KeyRound, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import { InputField } from "@/components/ui/InputField";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { PasswordStrengthIndicator } from "@/components/ui/PasswordStrengthIndicator";
import { PasswordRequirementsChecklist } from "@/components/ui/PasswordRequirementsChecklist";
import { getPasswordRequirementError } from "@/lib/passwordStrength";

/**
 * ¿Qué? Formulario de cambio de contraseña con validación y feedback.
 * ¿Para qué? El usuario autenticado puede actualizar su contraseña.
 * ¿Impacto? Si la contraseña actual es incorrecta, el backend retorna 400.
 */
export function ChangePasswordPage() {
  const { changePassword } = useAuth();
  const { t } = useTranslation();

  const [formData, setFormData] = useState({
    current_password: "",
    new_password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  /**
   * ¿Qué? Actualiza el campo del formulario al escribir y limpia mensajes previos.
   * ¿Para qué? Mantener el estado sincronizado con los inputs y dar feedback limpio al usuario.
   * ¿Impacto? Al empezar a escribir, desaparecen errores y mensajes de éxito anteriores.
   */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors((prev) => ({ ...prev, [e.target.name]: "" }));
    setGeneralError(null);
    setSuccess(null);
  };

  /**
   * ¿Qué? Validación del lado del cliente para la nueva contraseña.
   * ¿Para qué? Verificar fortaleza y coincidencia antes de enviar al backend.
   * ¿Impacto? Mismas reglas que el registro: 8+ chars, mayúscula, minúscula, número.
   */
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.current_password) {
      newErrors.current_password = t("auth.changePassword.validation.currentRequired");
    }

    const passwordError = getPasswordRequirementError(formData.new_password);
    if (passwordError === "too_short") {
      newErrors.new_password = t("auth.register.validation.passwordMin");
    } else if (passwordError === "no_uppercase") {
      newErrors.new_password = t("auth.register.validation.passwordUppercase");
    } else if (passwordError === "no_lowercase") {
      newErrors.new_password = t("auth.register.validation.passwordLowercase");
    } else if (passwordError === "no_digit") {
      newErrors.new_password = t("auth.register.validation.passwordNumber");
    }

    if (formData.new_password !== formData.confirmPassword) {
      newErrors.confirmPassword = t("auth.register.validation.passwordsMismatch");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * ¿Qué? Envía la solicitud de cambio de contraseña al backend.
   * ¿Para qué? Validar → enviar contraseña actual y nueva → confirmar el cambio al usuario.
   * ¿Impacto? Si la contraseña actual es incorrecta, el backend retorna 400.
   *           Si el cambio es exitoso, el formulario se limpia y se muestra un mensaje de éxito.
   */
  // ¿Qué? "Guardar" solo se habilita con la actual escrita, la nueva cumpliendo
  //       las 4 reglas y la confirmación igual a la nueva.
  // ¿Para qué? El checklist y el mensaje de coincidencia ya muestran en vivo qué
  //            falta, así que no hace falta esperar a pulsar "Guardar" para avisar.
  // ¿Impacto? validate() sigue corriendo al enviar como red de seguridad.
  const passwordsMatch =
    formData.confirmPassword !== "" && formData.confirmPassword === formData.new_password;
  const formularioIncompleto =
    !formData.current_password.trim() ||
    getPasswordRequirementError(formData.new_password) !== null ||
    !passwordsMatch;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);
    setSuccess(null);

    if (!validate()) return;

    setIsLoading(true);
    try {
      await changePassword({
        current_password: formData.current_password,
        new_password: formData.new_password,
      });
      setSuccess(t("auth.changePassword.successMessage"));
      setFormData({ current_password: "", new_password: "", confirmPassword: "" });
    } catch (err) {
      const message = err instanceof Error ? err.message : t("auth.changePassword.errorDefault");
      setGeneralError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`${ANCHO_PAGINA.formulario} pt-6`}>
      <div className="mb-6 bg-white dark:bg-night-card rounded-2xl border border-gray-100 dark:border-night-line p-6 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
          {t("auth.changePassword.title")}
        </h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          {t("auth.changePassword.subtitle")}
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-night-line dark:bg-night-card">
        {success && (
          <div className="mb-4">
            <Alert type="success" message={success} onClose={() => setSuccess(null)} />
          </div>
        )}
        {generalError && (
          <div className="mb-4">
            <Alert type="error" message={generalError} onClose={() => setGeneralError(null)} />
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <InputField
            label={t("auth.changePassword.currentPassword")}
            name="current_password"
            type="password"
            value={formData.current_password}
            placeholder="••••••••"
            autoComplete="current-password"
            autoFocus
            icon={<Lock className="icon-lg" />}
            error={errors.current_password}
            onChange={handleChange}
          />

          {/* ¿Qué? Salida para quien olvidó su contraseña actual. */}
          {/* ¿Para qué? Sin esto, quien no la recuerda queda atascado en este formulario. */}
          {/* ¿Impacto? Reutiliza el flujo público de /forgot-password, sin backend nuevo. */}
          <p className="-mt-2 mb-4 text-xs text-gray-500 dark:text-gray-400">
            {t("auth.changePassword.forgotHint")}{" "}
            <Link to="/forgot-password" className="link-text">
              {t("auth.changePassword.forgotLink")}
            </Link>
          </p>

          <InputField
            label={t("auth.changePassword.newPassword")}
            name="new_password"
            type="password"
            value={formData.new_password}
            placeholder={t("common.passwordPlaceholder")}
            autoComplete="new-password"
            icon={<KeyRound className="icon-lg" />}
            error={errors.new_password}
            onChange={handleChange}
          />

          {/* ¿Qué? Indicador de fortaleza para la nueva contraseña. */}
          {/* ¿Para qué? El usuario puede ver si su nueva contraseña es suficientemente segura. */}
          {/* ¿Impacto? Misma lógica que en registro — 4 niveles de fortaleza. */}
          <PasswordStrengthIndicator password={formData.new_password} />
          <PasswordRequirementsChecklist password={formData.new_password} />

          <InputField
            label={t("auth.changePassword.confirmPassword")}
            name="confirmPassword"
            type="password"
            value={formData.confirmPassword}
            placeholder={t("common.passwordPlaceholder")}
            autoComplete="new-password"
            icon={<ShieldCheck className="icon-lg" />}
            error={errors.confirmPassword}
            onChange={handleChange}
          />

          {/* ¿Qué? Aviso en vivo de si la confirmación ya coincide con la nueva. */}
          {/* ¿Para qué? Detectar un error de tipeo antes de intentar guardar. */}
          {/* ¿Impacto? No aparece mientras la confirmación esté vacía. */}
          {formData.confirmPassword && (
            <p
              role="status"
              className={`-mt-2 mb-4 text-xs font-semibold ${
                passwordsMatch
                  ? "text-accent-700 dark:text-accent-500"
                  : "text-red-600 dark:text-red-300"
              }`}
            >
              {passwordsMatch
                ? t("auth.changePassword.passwordsMatch")
                : t("auth.changePassword.passwordsNoMatch")}
            </p>
          )}

          {/* ¿Qué? Botones de acción: cancelar (volver) y guardar. */}
          {/* ¿Para qué? Cancelar regresa al dashboard; guardar envía el formulario. */}
          {/* ¿Impacto? Botones alineados a la derecha según reglas de diseño. */}
          <div className="mt-2 flex justify-end gap-3">
            <Link to="/dashboard">
              <Button variant="secondary">{t("common.cancel")}</Button>
            </Link>
            <Button type="submit" isLoading={isLoading} disabled={formularioIncompleto}>
              {formularioIncompleto ? t("common.formIncomplete") : t("common.save")}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
