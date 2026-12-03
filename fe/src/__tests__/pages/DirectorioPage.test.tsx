/**
 * Archivo: __tests__/pages/DirectorioPage.test.tsx
 * Descripción: Tests del Directorio del Residente (HU-006) — la pestaña
 *              Recicladores queda fija a la localidad propia (CA-006.6),
 *              mientras que Puntos de Acopio sigue con el filtro libre.
 */

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi, beforeEach } from "vitest";
import { DirectorioPage } from "@/pages/DirectorioPage";
import { RoleId } from "@/types/auth";
import { renderWithProviders, mockUser } from "../helpers";

const mockGet = vi.fn();

vi.mock("axios", () => {
  const instance = {
    get: (...args: unknown[]) => mockGet(...args),
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
    defaults: {},
  };
  return { default: { ...instance, create: () => instance } };
});

const residenteUser = { ...mockUser, role_id: RoleId.RESIDENTE };

const localidades = [
  { id_localidad: 1, nombre_localidad: "Usaquén" },
  { id_localidad: 2, nombre_localidad: "Kennedy" },
];

const recicladorUsaquen = {
  id_reciclador: "r1",
  nombre: "Reciclador",
  apellidos: "De Usaquén",
  numero_telefonico: null,
  asociacion: null,
  nombre_localidad: "Usaquén",
};

const puntoKennedy = {
  id_punto_acopio: "p1",
  nombre: "ECA Kennedy",
  direccion: "Carrera 84 # 11A-34",
  telefono_contacto: null,
  nombre_encargado: null,
  nombre_localidad: "Kennedy",
};

const puntoEngativa = {
  id_punto_acopio: "p2",
  nombre: "ECA Engativá",
  direccion: "Calle 80C # 92-44",
  telefono_contacto: "3105550142",
  nombre_encargado: "Marta Rojas",
  nombre_localidad: "Engativá",
};

const sinTildes = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

// ¿Qué? Hace de servidor para los puntos de acopio: aplica la búsqueda y la página como el backend real
//       (issue #664: llegan por páginas, {items, total}). El filtro de localidad no se simula: cada prueba
//       entrega ya los puntos que quiere ver.
function mockRespuestas({
  nombreLocalidad,
  puntos = [],
}: {
  nombreLocalidad: string | null;
  puntos?: unknown[];
}) {
  mockGet.mockImplementation(
    (url: string, config?: { params?: Record<string, string | number> }) => {
      if (url.includes("/geography/localidades")) return Promise.resolve({ data: localidades });
      if (url.includes("/users/me"))
        return Promise.resolve({ data: { nombre_localidad: nombreLocalidad } });
      if (url.includes("/directorio/recicladores"))
        return Promise.resolve({ data: [recicladorUsaquen] });
      if (url.includes("/directorio/puntos-acopio")) {
        const { q, limit = 20, offset = 0 } = config?.params ?? {};
        const filtrados = (puntos as (typeof puntoKennedy)[]).filter(
          (p) => !q || sinTildes(`${p.nombre} ${p.direccion}`).includes(sinTildes(String(q))),
        );
        return Promise.resolve({
          data: {
            items: filtrados.slice(Number(offset), Number(offset) + Number(limit)),
            total: filtrados.length,
          },
        });
      }
      return Promise.resolve({ data: [] });
    },
  );
}

function renderPage(soloAcopio = false) {
  return renderWithProviders(<DirectorioPage soloAcopio={soloAcopio} />, {
    authContext: { user: residenteUser, isAuthenticated: true },
  });
}

describe("DirectorioPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // ¿Qué? El aviso cerrado se recuerda en sessionStorage: se limpia para que una prueba no afecte a la otra.
    sessionStorage.clear();
  });

  it("en Recicladores muestra la localidad propia fija, sin selector editable", async () => {
    mockRespuestas({ nombreLocalidad: "Usaquén" });
    renderPage();

    await screen.findByText("Reciclador De Usaquén");
    expect(screen.getByText("Tu localidad: Usaquén")).toBeInTheDocument();
    // ¿Qué? No debe existir ningún <select> mientras esta pestaña esté activa.
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();

    await waitFor(() => {
      expect(mockGet).toHaveBeenCalledWith(
        expect.stringContaining("/directorio/recicladores"),
        expect.objectContaining({ params: { localidad_id: 1 } }),
      );
    });
  });

  // ¿Qué? Cada reciclador es una fila con Llamar y WhatsApp a la vista; sin teléfono, dice que no lo comparte.
  it("en Recicladores cada fila trae Llamar y WhatsApp, o 'No comparte su teléfono' si no lo publica", async () => {
    mockGet.mockImplementation((url: string) => {
      if (url.includes("/geography/localidades")) return Promise.resolve({ data: localidades });
      if (url.includes("/users/me"))
        return Promise.resolve({ data: { nombre_localidad: "Usaquén" } });
      if (url.includes("/directorio/recicladores")) {
        return Promise.resolve({
          data: [
            {
              ...recicladorUsaquen,
              id_reciclador: "r1",
              nombre: "Ana",
              apellidos: "Ruiz",
              numero_telefonico: "3001234567",
              asociacion: "Asociación Verde",
            },
            {
              ...recicladorUsaquen,
              id_reciclador: "r2",
              nombre: "Luis",
              apellidos: "Mora",
              numero_telefonico: null,
            },
          ],
        });
      }
      return Promise.resolve({ data: [] });
    });
    renderPage();

    const filaAna = (await screen.findByText("Ana Ruiz")).closest("li") as HTMLElement;
    expect(within(filaAna).getByText("Asociación Verde")).toBeInTheDocument();
    expect(within(filaAna).getByRole("link", { name: "Llamar Ana Ruiz" })).toHaveAttribute(
      "href",
      "tel:+573001234567",
    );
    expect(within(filaAna).getByRole("link", { name: "WhatsApp Ana Ruiz" })).toHaveAttribute(
      "href",
      "https://wa.me/573001234567",
    );

    const filaLuis = screen.getByText("Luis Mora").closest("li") as HTMLElement;
    expect(within(filaLuis).getByText("No comparte su teléfono")).toBeInTheDocument();
    expect(within(filaLuis).queryByRole("link")).not.toBeInTheDocument();
    // ¿Qué? La localidad ya está fija arriba: no se repite en cada fila.
    expect(within(filaLuis).queryByText("Usaquén")).not.toBeInTheDocument();
  });

  it("si no se pudo detectar la localidad, lo avisa en vez de mostrar una vacía", async () => {
    mockRespuestas({ nombreLocalidad: null });
    renderPage();

    await waitFor(() => {
      expect(screen.getByText("No se pudo detectar tu localidad")).toBeInTheDocument();
    });
  });

  it("en Puntos de Acopio el filtro de localidad sigue siendo libre", async () => {
    mockRespuestas({ nombreLocalidad: "Usaquén" });
    const user = userEvent.setup();
    renderPage();

    await screen.findByText("Reciclador De Usaquén");
    await user.click(screen.getByRole("button", { name: "Puntos de acopio" }));

    // Preseleccionado en la misma localidad por conveniencia, pero editable.
    const select = await screen.findByRole("combobox");
    expect(select).toHaveValue("1");

    await user.selectOptions(select, "2");

    await waitFor(() => {
      expect(mockGet).toHaveBeenCalledWith(
        expect.stringContaining("/directorio/puntos-acopio"),
        expect.objectContaining({ params: { localidad_id: 2, limit: 20, offset: 0 } }),
      );
    });

    // Volver a Recicladores no se contamina con el cambio hecho en Puntos.
    await user.click(screen.getByRole("button", { name: "Recicladores" }));
    expect(screen.getByText("Tu localidad: Usaquén")).toBeInTheDocument();
  });

  // ¿Qué? La nota de procedencia cita a la UAESP como fuente del inventario (lo que exige su licencia), dice
  //       de qué fecha es y aclara que estar en la lista no garantiza que la ECA esté abierta ni qué recibe.
  //       Debajo van los enlaces al RUOR y al SUI (issue #758).
  it("la nota cita a la UAESP y la Resolución 698 como fuente, con su fecha y sin la lista de 2020", async () => {
    mockRespuestas({ nombreLocalidad: "Usaquén" });
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Puntos de acopio" }));

    const nota = await screen.findByText(
      /Fuente: UAESP, inventario de ECA de la Resolución 698 de 2023 \(11 de septiembre de 2023\)/,
    );
    expect(nota).toHaveTextContent("La lista no garantiza que una ECA esté abierta hoy");
    expect(nota).toHaveTextContent("los materiales que recibe");
    expect(nota).toHaveTextContent("consulta antes de ir");
    expect(nota).not.toHaveTextContent("vigente");
    expect(screen.queryByRole("link", { name: /Ver fuente/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/2020/)).not.toBeInTheDocument();
  });

  it("debajo de la nota hay un enlace al RUOR y otro al SUI, que se abren en otra pestaña", async () => {
    mockRespuestas({ nombreLocalidad: "Usaquén" });
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Puntos de acopio" }));

    const ruor = await screen.findByRole("link", {
      name: "Consulta las organizaciones registradas (RUOR)",
    });
    const sui = screen.getByRole("link", { name: "Consulta el estado de operación (SUI)" });
    expect(ruor).toHaveAttribute(
      "href",
      expect.stringContaining("uaesp.gov.co/content/generalidades-del-registro-unico"),
    );
    expect(sui).toHaveAttribute("href", expect.stringContaining("sui.superservicios.gov.co"));
    for (const enlace of [ruor, sui]) {
      expect(enlace).toHaveAttribute("target", "_blank");
      expect(enlace).toHaveAttribute("rel", "noopener noreferrer");
    }
  });

  // ¿Qué? El aviso "¿Qué es una ECA?" se puede cerrar con la X y se vuelve a abrir con su enlace; la
  //       nota de la fuente NO se cierra. Solo el texto del Residente dice que cualquier persona puede llevar
  //       residuos a una ECA (la UAESP lo confirmó en el oficio 20265000341921, issue #500).
  describe('aviso "¿Qué es una ECA?"', () => {
    it("el Residente lo ve completo, con la frase de que cualquier persona puede llevar residuos", async () => {
      mockRespuestas({ nombreLocalidad: "Usaquén" });
      const user = userEvent.setup();
      renderPage();
      await user.click(await screen.findByRole("button", { name: "Puntos de acopio" }));

      expect(
        await screen.findByText(/Aquí puedes ver las ECA de tu localidad\./),
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          /Cualquier persona puede llevar residuos aprovechables a una ECA, según el horario y las condiciones de su organización\./,
        ),
      ).toBeInTheDocument();
    });

    it("el Reciclador ve la versión pensada para su ruta, sin la frase del ciudadano", async () => {
      mockRespuestas({ nombreLocalidad: "Usaquén" });
      renderPage(true);

      expect(
        await screen.findByText(/Aquí puedes ubicar la más cercana a tu ruta\./),
      ).toBeInTheDocument();
      expect(screen.queryByText(/Cualquier persona puede llevar residuos/)).not.toBeInTheDocument();
    });

    it("se cierra con la X, queda el enlace para reabrirlo y la nota de la fuente sigue visible", async () => {
      mockRespuestas({ nombreLocalidad: "Usaquén" });
      const user = userEvent.setup();
      renderPage(true);
      await screen.findByText(/Aquí puedes ubicar la más cercana a tu ruta\./);

      await user.click(screen.getByRole("button", { name: "Cerrar" }));

      expect(
        screen.queryByText(/Aquí puedes ubicar la más cercana a tu ruta\./),
      ).not.toBeInTheDocument();
      expect(
        screen.getByText(/Fuente: UAESP, inventario de ECA de la Resolución 698/),
      ).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "¿Qué es una ECA?" }));
      expect(
        await screen.findByText(/Aquí puedes ubicar la más cercana a tu ruta\./),
      ).toBeInTheDocument();
    });

    it("recuerda que se cerró mientras dure la sesión", async () => {
      mockRespuestas({ nombreLocalidad: "Usaquén" });
      const user = userEvent.setup();
      const primera = renderPage(true);
      await screen.findByText(/Aquí puedes ubicar la más cercana a tu ruta\./);
      await user.click(screen.getByRole("button", { name: "Cerrar" }));
      primera.unmount();

      renderPage(true);
      expect(await screen.findByRole("button", { name: "¿Qué es una ECA?" })).toBeInTheDocument();
      expect(
        screen.queryByText(/Aquí puedes ubicar la más cercana a tu ruta\./),
      ).not.toBeInTheDocument();
    });
  });

  // ¿Qué? Los puntos de acopio se ven como tabla con fila desplegable, para el
  //       Residente (pestaña) y para el Reciclador (soloAcopio): mismo componente.
  describe("tabla de puntos de acopio", () => {
    it("el Residente los ve en una tabla, sin tarjetas, kebab ni columna de estado", async () => {
      mockRespuestas({ nombreLocalidad: "Kennedy", puntos: [puntoKennedy, puntoEngativa] });
      const user = userEvent.setup();
      renderPage();

      await user.click(await screen.findByRole("button", { name: "Puntos de acopio" }));

      expect(await screen.findByText("ECA Kennedy")).toBeInTheDocument();
      expect(screen.getByText("ECA Engativá")).toBeInTheDocument();
      expect(screen.getByRole("columnheader", { name: "Punto" })).toBeInTheDocument();
      expect(screen.getByRole("columnheader", { name: "Localidad" })).toBeInTheDocument();
      expect(screen.queryByRole("columnheader", { name: "Estado" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Acciones de/ })).not.toBeInTheDocument();
    });

    it("el Reciclador ve la misma tabla, sin pestañas", async () => {
      mockRespuestas({ nombreLocalidad: "Kennedy", puntos: [puntoKennedy] });
      renderPage(true);

      expect(await screen.findByText("ECA Kennedy")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Recicladores" })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Ver ficha de ECA Kennedy" })).toBeInTheDocument();
    });

    it("la flecha despliega la ficha con Ubicación y Contacto, y volver a tocarla la pliega", async () => {
      mockRespuestas({ nombreLocalidad: "Kennedy", puntos: [puntoKennedy] });
      const user = userEvent.setup();
      renderPage(true);

      const flecha = await screen.findByRole("button", { name: "Ver ficha de ECA Kennedy" });
      expect(flecha).toHaveAttribute("aria-expanded", "false");

      await user.click(flecha);

      const ficha = await screen.findByRole("region", { name: "Ficha de ECA Kennedy" });
      expect(ficha).toHaveTextContent("Ubicación");
      expect(ficha).toHaveTextContent("Carrera 84 # 11A-34");
      expect(ficha).toHaveTextContent("Contacto");
      const abierta = screen.getByRole("button", { name: "Ocultar ficha de ECA Kennedy" });
      expect(abierta).toHaveAttribute("aria-expanded", "true");

      await user.click(abierta);
      expect(
        screen.queryByRole("region", { name: "Ficha de ECA Kennedy" }),
      ).not.toBeInTheDocument();
    });

    it("un clic en cualquier parte de la fila también la despliega", async () => {
      mockRespuestas({ nombreLocalidad: "Kennedy", puntos: [puntoKennedy] });
      const user = userEvent.setup();
      renderPage(true);

      await user.click(await screen.findByText("ECA Kennedy"));

      expect(
        await screen.findByRole("region", { name: "Ficha de ECA Kennedy" }),
      ).toBeInTheDocument();
    });

    it("solo hay una fila desplegada a la vez", async () => {
      mockRespuestas({ nombreLocalidad: "Kennedy", puntos: [puntoKennedy, puntoEngativa] });
      const user = userEvent.setup();
      renderPage(true);

      await user.click(await screen.findByRole("button", { name: "Ver ficha de ECA Kennedy" }));
      await screen.findByRole("region", { name: "Ficha de ECA Kennedy" });
      await user.click(screen.getByRole("button", { name: "Ver ficha de ECA Engativá" }));

      expect(
        await screen.findByRole("region", { name: "Ficha de ECA Engativá" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("region", { name: "Ficha de ECA Kennedy" }),
      ).not.toBeInTheDocument();
    });

    it("sin teléfono muestra el texto de respaldo con la línea de la UAESP, aclarando que no es la del punto", async () => {
      mockRespuestas({ nombreLocalidad: "Kennedy", puntos: [puntoKennedy] });
      const user = userEvent.setup();
      renderPage(true);

      await user.click(await screen.findByRole("button", { name: "Ver ficha de ECA Kennedy" }));

      const ficha = await screen.findByRole("region", { name: "Ficha de ECA Kennedy" });
      expect(ficha).toHaveTextContent("Sin teléfono publicado.");
      expect(ficha).toHaveTextContent("Línea general de la UAESP (no es la del punto)");
      expect(within(ficha).getByRole("link", { name: "601 3580400" })).toHaveAttribute(
        "href",
        "tel:+576013580400",
      );
      expect(ficha).toHaveTextContent("La organización que opera la ECA");
      expect(ficha).not.toHaveTextContent("Sin encargado");
    });

    it("con teléfono y encargado los muestra, sin el texto de respaldo", async () => {
      mockRespuestas({ nombreLocalidad: "Kennedy", puntos: [puntoEngativa] });
      const user = userEvent.setup();
      renderPage(true);

      await user.click(await screen.findByRole("button", { name: "Ver ficha de ECA Engativá" }));

      const ficha = await screen.findByRole("region", { name: "Ficha de ECA Engativá" });
      expect(ficha).toHaveTextContent("3105550142");
      expect(ficha).toHaveTextContent("Marta Rojas");
      expect(ficha).not.toHaveTextContent("UAESP");
    });

    it("'Cómo llegar' abre Google Maps con la dirección, la localidad y Bogotá", async () => {
      mockRespuestas({ nombreLocalidad: "Kennedy", puntos: [puntoKennedy] });
      const user = userEvent.setup();
      renderPage(true);

      await user.click(await screen.findByRole("button", { name: "Ver ficha de ECA Kennedy" }));

      const enlace = await screen.findByRole("link", {
        name: "Cómo llegar a ECA Kennedy en Google Maps",
      });
      const url = new URL(enlace.getAttribute("href") ?? "");
      expect(url.hostname).toBe("www.google.com");
      expect(url.searchParams.get("query")).toBe("Carrera 84 # 11A-34, Kennedy, Bogotá, Colombia");
      expect(enlace).toHaveAttribute("target", "_blank");
    });

    it("copia la dirección al portapapeles", async () => {
      mockRespuestas({ nombreLocalidad: "Kennedy", puntos: [puntoKennedy] });
      const user = userEvent.setup();
      renderPage(true);

      await user.click(await screen.findByRole("button", { name: "Ver ficha de ECA Kennedy" }));
      await user.click(await screen.findByRole("button", { name: "Copiar dirección" }));

      expect(await navigator.clipboard.readText()).toBe("Carrera 84 # 11A-34");
    });

    it("el buscador pide la búsqueda al servidor, que ignora tildes y mayúsculas, y espera a que dejes de escribir", async () => {
      mockRespuestas({ nombreLocalidad: "Kennedy", puntos: [puntoKennedy, puntoEngativa] });
      const user = userEvent.setup();
      renderPage(true);

      await screen.findByText("ECA Kennedy");
      await user.type(
        screen.getByRole("searchbox", { name: "Buscar por nombre o dirección" }),
        "engativa",
      );

      expect(await screen.findByText("ECA Engativá")).toBeInTheDocument();
      await waitFor(() => expect(screen.queryByText("ECA Kennedy")).not.toBeInTheDocument());
      // ¿Qué? Una sola petición con el texto completo, no una por cada letra.
      const conTexto = mockGet.mock.calls.filter(
        ([url, cfg]) => String(url).includes("/directorio/puntos-acopio") && cfg?.params?.q,
      );
      expect(conTexto).toHaveLength(1);
      expect(conTexto[0][1].params).toMatchObject({ q: "engativa", offset: 0 });
    });

    it("avisa si ningún punto coincide con la búsqueda", async () => {
      mockRespuestas({ nombreLocalidad: "Kennedy", puntos: [puntoKennedy] });
      const user = userEvent.setup();
      renderPage(true);

      await screen.findByText("ECA Kennedy");
      await user.type(screen.getByRole("searchbox"), "zzz");

      expect(await screen.findByText("Ningún punto coincide con tu búsqueda.")).toBeInTheDocument();
    });

    it("la fila desplegada se pliega al escribir en el buscador", async () => {
      mockRespuestas({ nombreLocalidad: "Kennedy", puntos: [puntoKennedy, puntoEngativa] });
      const user = userEvent.setup();
      renderPage(true);

      await user.click(await screen.findByRole("button", { name: "Ver ficha de ECA Kennedy" }));
      await screen.findByRole("region", { name: "Ficha de ECA Kennedy" });
      await user.type(screen.getByRole("searchbox"), "k");

      await waitFor(() =>
        expect(
          screen.queryByRole("region", { name: "Ficha de ECA Kennedy" }),
        ).not.toBeInTheDocument(),
      );
    });

    describe("foto del punto", () => {
      const FOTO = "/uploads/adjuntos/0b9c1a0e-3f4d-4c52-9b57-6f1f2a3b4c5d.png";

      it("si el punto tiene foto, la ficha la muestra", async () => {
        mockRespuestas({
          nombreLocalidad: "Kennedy",
          puntos: [{ ...puntoKennedy, url_foto: FOTO }],
        });
        const user = userEvent.setup();
        renderPage(true);

        await user.click(await screen.findByRole("button", { name: "Ver ficha de ECA Kennedy" }));

        const ficha = await screen.findByRole("region", { name: "Ficha de ECA Kennedy" });
        const imagen = within(ficha).getByRole("img", { name: "Foto de ECA Kennedy" });
        expect(imagen).toHaveAttribute("src", `http://localhost:8000${FOTO}`);
      });

      it("sin foto la ficha no muestra imagen ni botón para ampliar", async () => {
        mockRespuestas({
          nombreLocalidad: "Kennedy",
          puntos: [{ ...puntoKennedy, url_foto: null }],
        });
        const user = userEvent.setup();
        renderPage(true);

        await user.click(await screen.findByRole("button", { name: "Ver ficha de ECA Kennedy" }));

        const ficha = await screen.findByRole("region", { name: "Ficha de ECA Kennedy" });
        expect(within(ficha).queryByRole("img")).not.toBeInTheDocument();
        expect(
          within(ficha).queryByRole("button", { name: /Ampliar foto/ }),
        ).not.toBeInTheDocument();
      });

      it("tocar la foto la amplía en una ventana, que se cierra con Esc", async () => {
        mockRespuestas({
          nombreLocalidad: "Kennedy",
          puntos: [{ ...puntoKennedy, url_foto: FOTO }],
        });
        const user = userEvent.setup();
        renderPage(true);

        await user.click(await screen.findByRole("button", { name: "Ver ficha de ECA Kennedy" }));
        await user.click(
          await screen.findByRole("button", { name: "Ampliar foto de ECA Kennedy" }),
        );

        const ventana = await screen.findByRole("dialog", { name: "Ampliar foto de ECA Kennedy" });
        expect(within(ventana).getByRole("img", { name: "Foto de ECA Kennedy" })).toHaveAttribute(
          "src",
          `http://localhost:8000${FOTO}`,
        );

        await user.keyboard("{Escape}");
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      });

      it("una ruta de foto insegura no se muestra", async () => {
        mockRespuestas({
          nombreLocalidad: "Kennedy",
          puntos: [{ ...puntoKennedy, url_foto: "/uploads/../secreto.png" }],
        });
        const user = userEvent.setup();
        renderPage(true);

        await user.click(await screen.findByRole("button", { name: "Ver ficha de ECA Kennedy" }));

        const ficha = await screen.findByRole("region", { name: "Ficha de ECA Kennedy" });
        expect(within(ficha).queryByRole("img")).not.toBeInTheDocument();
      });
    });

    describe("inventario de la UAESP: correo de contacto", () => {
      const eca = {
        ...puntoKennedy,
        correo_contacto: "eca@example.com",
      };

      it("la ficha muestra el correo como enlace", async () => {
        mockRespuestas({ nombreLocalidad: "Kennedy", puntos: [eca] });
        const user = userEvent.setup();
        renderPage(true);

        await user.click(await screen.findByRole("button", { name: "Ver ficha de ECA Kennedy" }));

        const ficha = await screen.findByRole("region", { name: "Ficha de ECA Kennedy" });
        expect(within(ficha).getByRole("link", { name: "eca@example.com" })).toHaveAttribute(
          "href",
          "mailto:eca@example.com",
        );
      });

      it("avisa que el correo es informativo y no lo confirma la UAESP", async () => {
        mockRespuestas({ nombreLocalidad: "Kennedy", puntos: [eca] });
        const user = userEvent.setup();
        renderPage(true);

        await user.click(await screen.findByRole("button", { name: "Ver ficha de ECA Kennedy" }));

        const ficha = await screen.findByRole("region", { name: "Ficha de ECA Kennedy" });
        expect(ficha).toHaveTextContent("Correo informativo, no confirmado por la UAESP.");
      });

      it("ya no muestra la organización: la UAESP dijo que esa columna no es oficial", async () => {
        mockRespuestas({
          nombreLocalidad: "Kennedy",
          puntos: [{ ...eca, organizacion: "ASOCIACIÓN QUE NO DEBE VERSE" }],
        });
        const user = userEvent.setup();
        renderPage(true);

        await user.click(await screen.findByRole("button", { name: "Ver ficha de ECA Kennedy" }));

        const ficha = await screen.findByRole("region", { name: "Ficha de ECA Kennedy" });
        expect(ficha).not.toHaveTextContent("Organización");
        expect(screen.queryByText("ASOCIACIÓN QUE NO DEBE VERSE")).not.toBeInTheDocument();
      });

      it("un punto sin correo no muestra la fila de correo", async () => {
        mockRespuestas({ nombreLocalidad: "Kennedy", puntos: [puntoKennedy] });
        const user = userEvent.setup();
        renderPage(true);

        await user.click(await screen.findByRole("button", { name: "Ver ficha de ECA Kennedy" }));

        const ficha = await screen.findByRole("region", { name: "Ficha de ECA Kennedy" });
        expect(ficha).not.toHaveTextContent("Correo");
      });
    });

    describe("paginación", () => {
      const muchos = Array.from({ length: 45 }, (_, i) => ({
        ...puntoKennedy,
        id_punto_acopio: `p${i}`,
        nombre: `ECA ${String(i + 1).padStart(2, "0")}`,
      }));
      const llamadasDePuntos = () =>
        mockGet.mock.calls.filter(([url]) => String(url).includes("/directorio/puntos-acopio"));

      it("pide de a 20 puntos y muestra cuántos hay en total", async () => {
        mockRespuestas({ nombreLocalidad: "Kennedy", puntos: muchos });
        renderPage(true);

        expect(await screen.findByText("ECA 01")).toBeInTheDocument();
        expect(screen.getByText("ECA 20")).toBeInTheDocument();
        expect(screen.queryByText("ECA 21")).not.toBeInTheDocument();
        expect(screen.getByText("Mostrando 1–20 de 45")).toBeInTheDocument();
      });

      it("pasa a la página siguiente, pide su offset y pliega la fila abierta", async () => {
        mockRespuestas({ nombreLocalidad: "Kennedy", puntos: muchos });
        const user = userEvent.setup();
        renderPage(true);

        await user.click(await screen.findByRole("button", { name: "Ver ficha de ECA 01" }));
        await screen.findByRole("region", { name: "Ficha de ECA 01" });
        await user.click(screen.getByRole("button", { name: "Página siguiente" }));

        expect(await screen.findByText("ECA 21")).toBeInTheDocument();
        expect(screen.queryByText("ECA 01")).not.toBeInTheDocument();
        expect(screen.getByText("Mostrando 21–40 de 45")).toBeInTheDocument();
        expect(llamadasDePuntos().at(-1)?.[1].params).toMatchObject({ limit: 20, offset: 20 });
        expect(screen.queryByRole("region", { name: /Ficha de/ })).not.toBeInTheDocument();
      });

      it("al buscar vuelve a la primera página", async () => {
        mockRespuestas({ nombreLocalidad: "Kennedy", puntos: muchos });
        const user = userEvent.setup();
        renderPage(true);

        await screen.findByText("ECA 01");
        await user.click(screen.getByRole("button", { name: "Página siguiente" }));
        await screen.findByText("ECA 21");
        await user.type(screen.getByRole("searchbox"), "ECA 3");

        // ¿Qué? Se espera la petición, no el texto: "ECA 30" ya se veía en la página 2 antes de buscar.
        await waitFor(() =>
          expect(llamadasDePuntos().at(-1)?.[1].params).toMatchObject({ q: "ECA 3", offset: 0 }),
        );
        expect(await screen.findByText("Mostrando 1–10 de 10")).toBeInTheDocument();
        expect(screen.getByText("ECA 30")).toBeInTheDocument();
        expect(screen.queryByText("ECA 03")).not.toBeInTheDocument();
      });
    });

    it("sin puntos en la localidad muestra el estado vacío, no una tabla", async () => {
      mockRespuestas({ nombreLocalidad: "Kennedy", puntos: [] });
      renderPage(true);

      expect(
        await screen.findByText("No hay puntos de acopio registrados en esta localidad."),
      ).toBeInTheDocument();
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
    });
  });
});
