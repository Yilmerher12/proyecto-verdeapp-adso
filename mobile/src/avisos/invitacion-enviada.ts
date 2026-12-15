// ¿Qué? Un recordatorio de una sola vez: «se acaba de enviar una invitación».
// ¿Para qué? El formulario «Invitar reciclador» se cierra al enviar y la pantalla de atrás («Recicladores») es la que debe decir
//           «Invitación enviada.» con un aviso visible (issue #826). Son dos pantallas distintas, así que el formulario deja la marca
//           aquí y la lista la toma al volver a verse.
// ¿Impacto? `tomarInvitacionEnviada` devuelve la marca y la borra: el aviso sale una sola vez, no cada vez que se vuelve a la
//           pestaña.
let pendiente = false;

export function marcarInvitacionEnviada(): void {
  pendiente = true;
}

export function tomarInvitacionEnviada(): boolean {
  const hay = pendiente;
  pendiente = false;
  return hay;
}
