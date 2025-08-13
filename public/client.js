const socket = io();

const pantallaLogin = document.getElementById("pantalla-login");
const formLogin = document.getElementById("form-login");
const loginNombre = document.getElementById("login-nombre");
const loginRol = document.getElementById("login-rol");

const pantallaJuego = document.getElementById("pantalla-juego");
const panelDocente = document.getElementById("panel-docente");
const formDocente = document.getElementById("form-docente");
const docentePregunta = document.getElementById("docente-pregunta");
const docenteRespuesta = document.getElementById("docente-respuesta");

const preguntaActualDiv = document.getElementById("pregunta-actual");
const respuestaInput = document.getElementById("respuesta-input");
const respuestaBtn = document.getElementById("respuesta-btn");
const estadoRonda = document.getElementById("estado-ronda");
const ganadorDiv = document.getElementById("ganador");
const nombreUsuarioTag = document.getElementById("nombre-usuario");

let nombreUsuario = "";
let rolUsuario = "";

// LOGIN
formLogin.addEventListener("submit", (e) => {
  e.preventDefault();
  const nombre = loginNombre.value.trim();
  const rol = loginRol.value;

  if (!nombre || !rol) return;

  nombreUsuario = nombre;
  rolUsuario = rol;

  nombreUsuarioTag.textContent = `👤 ${nombreUsuario} (${rolUsuario})`;
  socket.emit("usuario:conectado", nombreUsuario);

  // Mostrar juego
  pantallaLogin.classList.add("hidden");
  pantallaJuego.classList.remove("hidden");

  // Si es docente, mostrar panel
  if (rolUsuario === "docente") {
    panelDocente.classList.remove("hidden");
  }
});

// DOCENTE publica pregunta
formDocente.addEventListener("submit", (e) => {
  e.preventDefault();
  const pregunta = docentePregunta.value.trim();
  const respuesta = docenteRespuesta.value.trim();
  if (!pregunta || !respuesta) return;

  socket.emit("pregunta:nueva", { pregunta, respuesta });
  docentePregunta.value = "";
  docenteRespuesta.value = "";
  estadoRonda.textContent = "Ronda iniciada. ¡Esperando respuestas!";
  ganadorDiv.textContent = "";
});

// Recibir pregunta
socket.on("pregunta:publicada", ({ pregunta }) => {
  preguntaActualDiv.textContent = pregunta;
  ganadorDiv.textContent = "";
  estadoRonda.textContent = "Ronda activa: envía tu respuesta.";
  habilitarRespuesta(true);
});

// Respuesta correcta
socket.on("ronda:terminada", ({ ganador }) => {
  habilitarRespuesta(false);
  estadoRonda.textContent = "Ronda finalizada.";
  ganadorDiv.textContent = `🎉 ¡${ganador} ha ganado la ronda!`;
});

// Respuesta incorrecta (solo para ti)
socket.on("respuesta:incorrecta", () => {
  parpadear(respuestaInput);
});

// Enviar respuesta estudiante
respuestaBtn.addEventListener("click", enviarRespuesta);
respuestaInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") enviarRespuesta();
});

function enviarRespuesta() {
  const valor = respuestaInput.value.trim();
  if (!valor || respuestaInput.disabled) return;
  socket.emit("respuesta:enviada", valor);
}

function habilitarRespuesta(activa) {
  respuestaInput.disabled = !activa;
  respuestaBtn.disabled = !activa;
  if (activa) respuestaInput.focus();
}

function parpadear(el) {
  el.classList.add("blink");
  setTimeout(() => el.classList.remove("blink"), 450);
}
