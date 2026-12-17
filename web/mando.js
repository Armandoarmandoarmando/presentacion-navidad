const Mando = (() => {
  const mensajes = {
    invalid: "Escribe el código de ocho caracteres que aparece en la pantalla.",
    expired: "La sesión ha terminado o el código no existe.",
    offline: "La pantalla está desconectada.",
    busy: "Hay varias órdenes pendientes. Prueba en un momento.",
    setup: "El mando todavía no está configurado en el servidor.",
    unavailable: "No se ha podido conectar con el servidor.",
  };
  const efectos = {
    llamada: "Tono de Teams",
    colgar: "Colgar",
    notificacion: "Notificación de Outlook",
    redobles: "Redoble",
    aplausos: "Aplausos",
  };

  const elemento = id => document.getElementById(id);
  const esMovil = () => matchMedia("(max-width: 760px), (pointer: coarse) and (hover: none) and (max-width: 950px)").matches;
  const disponible = () => location.protocol === "https:" || location.protocol === "http:";

  async function peticion(datos) {
    let respuesta;
    let resultado;
    try {
      respuesta = await fetch("/api/mando", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
        signal: AbortSignal.timeout(6000),
      });
      resultado = await respuesta.json();
    } catch {
      throw new Error("unavailable");
    }
    if (!respuesta.ok) throw new Error(resultado.error || "unavailable");
    return resultado;
  }

  function iniciarPantalla(leerEstado, ejecutar) {
    if (!disponible()) return;

    const contenedor = elemento("mando-pantalla");
    const boton = elemento("mando-abrir");
    const panel = elemento("mando-panel");
    const codigo = elemento("mando-codigo");
    const estado = elemento("mando-pantalla-estado");
    const cerrar = elemento("mando-cerrar");
    let sesion = null;
    let ack = 0;
    let temporizador;

    async function consultar() {
      const actual = sesion;
      if (!actual) return;
      let intervalo = 1400;
      try {
        const respuesta = await peticion({ action: "screen", ...actual, state: leerEstado(), ack });
        if (sesion !== actual) return;
        estado.textContent = respuesta.connected ? "Móvil conectado" : "Introduce este código en el móvil";
        intervalo = respuesta.connected ? 650 : 1400;
        for (const orden of respuesta.commands) {
          if (!ejecutar(orden)) break;
          ack = orden.id;
        }
      } catch (error) {
        if (sesion !== actual) return;
        estado.textContent = mensajes[error.message] || mensajes.unavailable;
        if (error.message === "expired") {
          sesion = null;
          codigo.textContent = "";
          cerrar.hidden = true;
        }
      }
      if (sesion === actual) temporizador = setTimeout(consultar, intervalo);
    }

    boton.addEventListener("click", async () => {
      if (sesion) {
        panel.hidden = !panel.hidden;
        boton.setAttribute("aria-expanded", String(!panel.hidden));
        return;
      }
      panel.hidden = false;
      boton.setAttribute("aria-expanded", "true");
      boton.disabled = true;
      estado.textContent = "Abriendo sesión…";
      try {
        sesion = await peticion({ action: "create", state: leerEstado() });
        ack = 0;
        codigo.textContent = sesion.code;
        cerrar.hidden = false;
        consultar();
      } catch (error) {
        estado.textContent = mensajes[error.message] || mensajes.unavailable;
      } finally {
        boton.disabled = false;
      }
    });

    cerrar.addEventListener("click", async () => {
      const actual = sesion;
      if (!actual) return;
      cerrar.disabled = true;
      try {
        await peticion({ action: "close", ...actual });
        sesion = null;
        clearTimeout(temporizador);
        codigo.textContent = "";
        estado.textContent = "";
        cerrar.hidden = true;
        panel.hidden = true;
        boton.setAttribute("aria-expanded", "false");
        boton.focus();
      } catch (error) {
        estado.textContent = mensajes[error.message] || mensajes.unavailable;
      } finally {
        cerrar.disabled = false;
      }
    });
    contenedor.hidden = false;
  }

  function iniciarMovil(escenas) {
    document.body.classList.add("modo-mando");
    elemento("presentacion").hidden = true;
    elemento("mando").hidden = false;

    const formulario = elemento("mando-formulario");
    const campo = elemento("mando-entrada");
    const conectar = elemento("mando-conectar");
    const estado = elemento("mando-estado");
    const preview = elemento("mando-imagen");
    const titulo = elemento("mando-escena-actual");
    const anterior = elemento("mando-anterior");
    const siguiente = elemento("mando-siguiente");
    const mute = elemento("mando-silencio");
    const diapos = elemento("mando-diapos");
    const contEfectos = elemento("mando-efectos");
    let codigo = "";
    let temporizador;
    let activa = -1;
    let envio = Promise.resolve();

    function enviar(type, value) {
      const sesion = codigo;
      if (!sesion) return;
      envio = envio.then(async () => {
        if (codigo !== sesion) return;
        try {
          await peticion({ action: "command", code: sesion, command: { type, value } });
        } catch (error) {
          if (codigo !== sesion) return;
          estado.textContent = mensajes[error.message] || mensajes.unavailable;
          if (error.message === "offline" || error.message === "expired") mostrar(null, false);
        }
      });
    }

    const botonesEscena = escenas.map((escena, indice) => {
      const boton = document.createElement("button");
      const img = document.createElement("img");
      const etiqueta = document.createElement("span");
      boton.type = "button";
      img.src = escena.bg;
      img.alt = "";
      img.loading = "lazy";
      etiqueta.textContent = `${indice + 1}. ${escena.etiqueta}`;
      boton.append(img, etiqueta);
      boton.addEventListener("click", () => enviar("scene", indice));
      diapos.append(boton);
      return boton;
    });

    const botonesEfecto = Object.entries(efectos).map(([clave, nombre]) => {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.textContent = nombre;
      boton.addEventListener("click", () => enviar("effect", clave));
      contEfectos.append(boton);
      return boton;
    });

    function mostrar(pantalla, enLinea) {
      if (pantalla && escenas[pantalla.scene] && activa !== pantalla.scene) {
        activa = pantalla.scene;
        preview.src = escenas[activa].bg;
        preview.hidden = false;
        titulo.textContent = `${activa + 1} / ${escenas.length} · ${escenas[activa].etiqueta}`;
      }
      anterior.disabled = !enLinea || activa <= 0;
      siguiente.disabled = !enLinea || activa >= escenas.length - 1;
      mute.disabled = !enLinea || !pantalla?.canMute;
      mute.textContent = pantalla?.muted ? "Recuperar música" : "Silenciar música";
      mute.setAttribute("aria-pressed", String(Boolean(pantalla?.muted)));
      botonesEscena.forEach((boton, indice) => {
        boton.disabled = !enLinea;
        if (indice === activa) boton.setAttribute("aria-current", "true");
        else boton.removeAttribute("aria-current");
      });
      botonesEfecto.forEach(boton => { boton.disabled = !enLinea; });
    }

    function actualizar(respuesta) {
      mostrar(respuesta.state, respuesta.online);
      estado.textContent = respuesta.online
        ? (respuesta.state.transitioning ? "Cambiando de diapositiva…" : "Conectado")
        : mensajes.offline;
    }

    async function consultar() {
      const sesion = codigo;
      if (!sesion) return;
      if (!document.hidden) {
        try {
          const respuesta = await peticion({ action: "remote", code: sesion });
          if (codigo !== sesion) return;
          actualizar(respuesta);
        } catch (error) {
          if (codigo !== sesion) return;
          mostrar(null, false);
          estado.textContent = mensajes[error.message] || mensajes.unavailable;
          if (error.message === "expired") codigo = "";
        }
      }
      if (codigo === sesion) temporizador = setTimeout(consultar, 1000);
    }

    formulario.addEventListener("submit", async event => {
      event.preventDefault();
      const nuevoCodigo = campo.value.toUpperCase().replace(/[\s-]/g, "");
      if (nuevoCodigo === codigo) return;
      if (!/^[2-9A-HJ-NP-Z]{8}$/.test(nuevoCodigo)) {
        estado.textContent = mensajes.invalid;
        return;
      }
      codigo = "";
      clearTimeout(temporizador);
      activa = -1;
      preview.hidden = true;
      titulo.textContent = "Diapositiva actual";
      mostrar(null, false);
      conectar.disabled = true;
      estado.textContent = "Buscando la pantalla…";
      try {
        const respuesta = await peticion({ action: "remote", code: nuevoCodigo });
        codigo = nuevoCodigo;
        campo.value = codigo;
        actualizar(respuesta);
        temporizador = setTimeout(consultar, 1000);
      } catch (error) {
        estado.textContent = mensajes[error.message] || mensajes.unavailable;
      } finally {
        conectar.disabled = false;
      }
    });

    anterior.addEventListener("click", () => enviar("previous"));
    siguiente.addEventListener("click", () => enviar("next"));
    mute.addEventListener("click", () => enviar("mute", activa));
    mostrar(null, false);
    if (!disponible()) {
      estado.textContent = "Abre la presentación desde su dirección web para conectar el móvil.";
      formulario.hidden = true;
    }
  }

  return { esMovil, iniciarMovil, iniciarPantalla };
})();
