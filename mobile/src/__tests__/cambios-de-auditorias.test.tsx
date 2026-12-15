import { act, renderHook } from "@testing-library/react-native";

import { avisarAuditoriaEnviada } from "@/hooks/cambios-de-auditorias";
import { usePendientesAuditoria } from "@/hooks/use-pendientes-auditoria";
import { esRuta, reiniciarLlamadas, simular } from "@/test-utils/adaptador-falso";
import { necesitaAuditoria } from "@/reciclador/reglas";

// ¿Qué? Prueba de que al enviar una auditoría el conjunto pasa a «al día» al instante, sin esperar al servidor.
// ¿Para qué? Antes el conjunto seguía unos segundos como pendiente hasta que la pantalla volvía a pedir sus datos (issue #828).
// ¿Impacto? El servidor simulado nunca devuelve la auditoría nueva: si el conjunto queda «al día», fue por el aviso interno.
describe("aviso de auditoría enviada", () => {
  beforeEach(() => {
    reiniciarLlamadas();
    simular((config) => {
      if (esRuta(config, "mis-conjuntos-autorizados")) {
        return {
          status: 200,
          data: [
            {
              id_conjunto_residencial: "c-a",
              nombre_conjunto: "Torres del Sol",
              direccion: "Calle 1",
              nombre_localidad: "Kennedy",
            },
          ],
        };
      }
      if (esRuta(config, "mias/ultimas")) return { status: 200, data: [] };
      return { status: 200, data: {} };
    });
  });

  it("el conjunto sin auditorías pasa a «al día» en cuanto se avisa que se envió una", async () => {
    const { result } = await renderHook(() => usePendientesAuditoria());
    await act(async () => {
      await Promise.resolve();
    });
    expect(necesitaAuditoria(result.current.ultimas, "c-a")).toBe(true);

    await act(async () => avisarAuditoriaEnviada("c-a"));

    expect(necesitaAuditoria(result.current.ultimas, "c-a")).toBe(false);
  });
});
