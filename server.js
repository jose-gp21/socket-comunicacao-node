import net from "net";
import fs from "fs";

const PORT = 5000;
const LOG_FILE = "server.log";

// funcao para registrar logs no arquivo e no console
function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}\n`;
  fs.appendFileSync(LOG_FILE, line);
  console.log(msg);
}

// cria o servidor tcp
const server = net.createServer((socket) => {
  const clientAddress = `${socket.remoteAddress}:${socket.remotePort}`;
  log(`Cliente conectado: ${clientAddress}`);

  // envia mensagem inicial de boas vindas
  sendMessage(socket, "Bem-vindo! Use: TIME, STATUS, ECHO <msg>, EXIT");

  // evento quando o cliente envia dados
  socket.on("data", (data) => {
    const message = decodeMessage(data); // decodifica mensagem binaria
    if (!message) return;

    log(`Comando recebido de ${clientAddress}: ${message}`);
    const response = handleCommand(message, clientAddress); // processa comando
    sendMessage(socket, response); // envia resposta

    // encerra conexao se o comando for EXIT
    if (message.toUpperCase() === "EXIT") {
      log(`Conexao encerrada com ${clientAddress}`);
      socket.end();
    }
  });

  // evento quando o cliente desconecta
  socket.on("end", () => log(`Cliente desconectado: ${clientAddress}`));

  // evento em caso de erro
  socket.on("error", (err) => log(`Erro com ${clientAddress}: ${err.message}`));
});

// servidor inicia e escuta na porta definida
server.listen(PORT, () => {
  log(`Servidor iniciado na porta ${PORT}`);
});


// ---------------------
// funcoes do protocolo e comandos
// ---------------------

// envia mensagem codificada com cabecalho de 4 bytes (protocolo binario)
function sendMessage(socket, text) {
  const messageBuffer = Buffer.from(text, "utf-8");
  const lengthBuffer = Buffer.alloc(4);
  lengthBuffer.writeUInt32BE(messageBuffer.length, 0); 
  const fullBuffer = Buffer.concat([lengthBuffer, messageBuffer]);
  socket.write(fullBuffer);
}

// decodifica mensagem recebida lendo os 4 primeiros bytes para saber o tamanho
function decodeMessage(buffer) {
  try {
    const messageLength = buffer.readUInt32BE(0);
    const message = buffer.slice(4, 4 + messageLength).toString("utf-8").trim();
    return message;
  } catch {
    log("Erro ao decodificar mensagem binaria.");
    return null;
  }
}

// interpreta o comando recebido e retorna a resposta apropriada
function handleCommand(command, clientAddress) {
  const cmd = command.trim().toUpperCase();
  let response;

  switch (true) {
    case cmd === "TIME":
      response = `Hora atual: ${new Date().toLocaleTimeString("pt-BR")}`;
      break;

    case cmd === "STATUS":
      response = "Servidor ativo e aguardando conexoes";
      break;

    case cmd.startsWith("ECHO "):
      const msg = command.substring(5).trim();
      response = msg.length > 0 ? msg : "Nenhuma mensagem para repetir";
      break;

    case cmd === "EXIT":
      response = "Conexao encerrada";
      break;

    default:
      response = "Erro: Comando desconhecido";
      break;
  }

  // registra a resposta enviada no log
  log(`Resposta para ${clientAddress}: ${response}`);
  return response;
}
