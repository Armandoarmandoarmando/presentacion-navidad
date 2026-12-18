const Mando = (() => {
  const mensajes = {
    invalid: "Escanea el QR de la pantalla de inicio.",
    expired: "La sesión ha terminado. Escanea un QR nuevo.",
    offline: "La pantalla está desconectada.",
    waiting: "Conectado. Pulsa «Comenzar» en el ordenador.",
    busy: "Hay varias órdenes pendientes. Prueba en un momento.",
    setup: "El mando todavía no está configurado en el servidor.",
    unavailable: "No se ha podido conectar con el servidor.",
  };
  const efectos = {
    aplausos: "Aplausos",
    himno: "Himno de España",
    bombo: "Bombo",
  };

  const elemento = id => document.getElementById(id);
  const codigoDelEnlace = () => new URLSearchParams(location.hash.slice(1)).get("mando") || "";
  const esMovil = () => new URLSearchParams(location.hash.slice(1)).has("mando");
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

  async function iniciarPantalla(leerEstado, ejecutar) {
    if (!disponible() || typeof qrcode !== "function") return;
    const imagen = elemento("mando-qr");
    let sesion;
    try {
      sesion = await peticion({ action: "create", state: leerEstado() });
    } catch {
      return;
    }

    const enlace = new URL(location.href);
    enlace.hash = `mando=${sesion.code}`;
    const qr = qrcode(0, "M");
    qr.addData(enlace.href);
    qr.make();
    imagen.src = qr.createDataURL(4);
    imagen.hidden = false;
    imagen.addEventListener("click", event => event.stopPropagation());

    let ack = 0;
    let cerrada = false;

    async function consultar() {
      if (cerrada) return;
      let intervalo = 1400;
      try {
        const respuesta = await peticion({ action: "screen", ...sesion, state: leerEstado(), ack });
        if (cerrada) return;
        if (respuesta.connected) {
          imagen.hidden = true;
          elemento("contador").hidden = true;
          intervalo = 650;
        }
        for (const orden of respuesta.commands) {
          if (!ejecutar(orden)) break;
          ack = orden.id;
        }
      } catch (error) {
        if (error.message === "expired") {
          imagen.hidden = true;
          return;
        }
      }
      if (!cerrada) setTimeout(consultar, intervalo);
    }

    window.addEventListener("pagehide", event => {
      if (event.persisted) return;
      cerrada = true;
      const datos = new Blob([JSON.stringify({ action: "close", ...sesion })], { type: "application/json" });
      navigator.sendBeacon("/api/mando", datos);
    });
    consultar();
  }

  function iniciarMovil(escenas) {
    document.body.classList.add("modo-mando");
    elemento("presentacion").hidden = true;
    elemento("mando").hidden = false;

    const estado = elemento("mando-estado");
    function informar(texto, tipo = "pending") {
      estado.textContent = texto;
      estado.dataset.status = tipo;
    }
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
          informar(mensajes[error.message] || mensajes.unavailable, "error");
          if (["offline", "expired", "waiting"].includes(error.message)) mostrar(null, false);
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
      boton.dataset.effect = clave;
      const simbolo = document.createElement("span");
      simbolo.className = "mando-circulo";
      const icono = document.createElement("img");
      icono.src = `assets/mando/${clave}.svg`;
      icono.alt = "";
      simbolo.append(icono);
      const texto = document.createElement("span");
      texto.className = "mando-etiqueta";
      texto.textContent = nombre;
      boton.append(simbolo, texto);
      boton.addEventListener("click", () => enviar("effect", clave));
      contEfectos.append(boton);
      return boton;
    });

    function mostrar(pantalla, enLinea) {
      const anteriorActiva = activa;
      if (pantalla && escenas[pantalla.scene] && activa !== pantalla.scene) {
        activa = pantalla.scene;
        titulo.textContent = `${activa + 1} / ${escenas.length} · ${escenas[activa].etiqueta}`;
      }
      const fase = pantalla?.pasador;
      const configurando = fase === "next" || fase === "previous";
      elemento("mando-pasador-estado").textContent = {
        next: "Pulsa avanzar en el pasador USB. Mantén el foco en la presentación del ordenador.",
        previous: "Ahora pulsa un botón diferente para retroceder.",
        configured: "Pasador configurado. La asignación queda guardada en el ordenador.",
        default: "Usa las teclas habituales del pasador USB. Configúralo solo si no responde.",
      }[fase] || "Conecta el mando para configurar el pasador.";
      elemento("mando-configurar-pasador").disabled = !enLinea || configurando;
      elemento("mando-cancelar-pasador").disabled = !enLinea || !configurando;
      elemento("mando-restablecer-pasador").disabled = !enLinea;
      anterior.disabled = !enLinea || activa <= 0;
      siguiente.disabled = !enLinea || activa >= escenas.length - 1;
      mute.disabled = !enLinea || !pantalla?.canMute;
      mute.querySelector(".mando-etiqueta").textContent = pantalla?.muted ? "Recuperar música" : "Silenciar";
      mute.setAttribute("aria-pressed", String(Boolean(pantalla?.muted)));
      botonesEscena.forEach((boton, indice) => {
        boton.disabled = !enLinea;
        if (indice === activa) boton.setAttribute("aria-current", "true");
        else boton.removeAttribute("aria-current");
      });
      if (activa >= 0 && activa !== anteriorActiva) {
        const boton = botonesEscena[activa];
        diapos.scrollTo({
          left: boton.offsetLeft - (diapos.clientWidth - boton.clientWidth) / 2,
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        });
      }
      botonesEfecto.forEach(boton => {
        boton.disabled = !enLinea;
        if (boton.dataset.effect === "himno") {
          const sonando = Boolean(pantalla?.himno);
          boton.setAttribute("aria-pressed", String(sonando));
          boton.querySelector(".mando-etiqueta").textContent = sonando ? "Detener himno" : "Himno de España";
          boton.title = "Suena 10 segundos, con desvanecido en los últimos 2. Vuelve a pulsar para detenerlo.";
        }
      });
    }

    function actualizar(respuesta) {
      const iniciada = respuesta.state.scene >= 0;
      mostrar(respuesta.state, respuesta.online && iniciada);
      if (!respuesta.online) informar(mensajes.offline, "error");
      else if (!iniciada) informar(mensajes.waiting);
      else informar(respuesta.state.transitioning ? "Cambiando de diapositiva…" : "Conectado", "online");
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
          informar(mensajes[error.message] || mensajes.unavailable, "error");
          if (error.message === "expired") codigo = "";
        }
      }
      if (codigo === sesion) temporizador = setTimeout(consultar, 1000);
    }

    function conectarPorQR() {
      const nuevoCodigo = codigoDelEnlace();
      clearTimeout(temporizador);
      codigo = "";
      mostrar(null, false);
      if (!/^[2-9A-HJ-NP-Z]{8}$/.test(nuevoCodigo)) {
        informar(mensajes.invalid);
        return;
      }
      activa = -1;
      titulo.textContent = "Diapositiva actual";
      codigo = nuevoCodigo;
      informar("Buscando la pantalla…");
      consultar();
    }

    anterior.addEventListener("click", () => enviar("previous"));
    siguiente.addEventListener("click", () => enviar("next"));
    mute.addEventListener("click", () => enviar("mute", activa));
    elemento("mando-configurar-pasador").addEventListener("click", () => enviar("calibrate", "start"));
    elemento("mando-cancelar-pasador").addEventListener("click", () => enviar("calibrate", "cancel"));
    elemento("mando-restablecer-pasador").addEventListener("click", () => enviar("calibrate", "reset"));
    mostrar(null, false);
    if (!disponible()) {
      estado.textContent = "Abre la presentación desde su dirección web para conectar el móvil.";
      return;
    }
    window.addEventListener("hashchange", conectarPorQR);
    conectarPorQR();
  }

  return { esMovil, iniciarMovil, iniciarPantalla };
})();
