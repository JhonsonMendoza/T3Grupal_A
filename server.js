// server.js
const path = require("path");
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  // Ajustes opcionales
  cors: { origin: "*" }
});

app.use(express.static(path.join(__dirname, "public")));

const usuariosPorSocket = new Map(); // socket.id -> nombre
let respuestaCorrectaActual = null;
let preguntaActual = null;
let rondaActiva = false;

io.on("connection", (socket) => {
  // Registrar nombre del usuario
  socket.on("usuario:conectado", (nombre) => {
    const limpio = String(nombre || "").trim();
    usuariosPorSocket.set(socket.id, limpio);

    // Si hay una ronda activa, enviar estado actual a este cliente
    if (rondaActiva && preguntaActual) {
      socket.emit("pregunta:publicada", { pregunta: preguntaActual });
    }
  });

  // Nueva pregunta publicada por "docente"
  socket.on("pregunta:nueva", (payload) => {
    // payload: { pregunta: string, respuesta: string }
    const { pregunta, respuesta } = payload || {};
    if (!pregunta || !respuesta) return;

    preguntaActual = String(pregunta).trim();
    respuestaCorrectaActual = normalizarRespuesta(String(respuesta));
    rondaActiva = true;

    // Enviar a todos (sin la respuesta)
    io.emit("pregunta:publicada", { pregunta: preguntaActual });
  });

  // Respuesta enviada por estudiante
  socket.on("respuesta:enviada", (respuestaCliente) => {
    if (!rondaActiva) return;

    const respuestaNormalizada = normalizarRespuesta(String(respuestaCliente || ""));
    const esCorrecta = respuestaCorrectaActual !== null &&
                       respuestaNormalizada === respuestaCorrectaActual;

    if (esCorrecta) {
      rondaActiva = false;
      const ganador = usuariosPorSocket.get(socket.id) || "Jugador";
      io.emit("ronda:terminada", { ganador });
    } else {
      // Opcional: avisar solo al que respondió que está incorrecto
      socket.emit("respuesta:incorrecta");
    }
  });

  socket.on("disconnect", () => {
    usuariosPorSocket.delete(socket.id);
  });
});

function normalizarRespuesta(txt) {
  return txt
    .normalize("NFD")                 // separa acentos
    .replace(/[\u0300-\u036f]/g, "")  // quita acentos
    .toLowerCase()
    .trim();
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
});
