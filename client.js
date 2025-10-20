import net from "net";
import readline from "readline";

const HOST = "127.0.0.1";
const PORT = 5000;

const client = new net.Socket();
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

client.connect(PORT, HOST, () => {
  console.log("Conectado ao servidor.");
});

client.on("data", (data) => {
  const message = decodeMessage(data);
  if (message) console.log("Resposta do servidor:", message);

  if (message && message.toUpperCase().includes("ENCERRADA")) {
    rl.close();
    client.end();
  } else {
    askCommand();
  }
});

function askCommand() {
  rl.question("> ", (input) => {
    sendMessage(client, input);
  });
}

// Protocolo binário → codifica mensagem
function sendMessage(socket, text) {
  const messageBuffer = Buffer.from(text, "utf-8");
  const lengthBuffer = Buffer.alloc(4);
  lengthBuffer.writeUInt32BE(messageBuffer.length, 0);
  socket.write(Buffer.concat([lengthBuffer, messageBuffer]));
}

// Decodifica mensagem binária
function decodeMessage(buffer) {
  try {
    const len = buffer.readUInt32BE(0);
    return buffer.slice(4, 4 + len).toString("utf-8");
  } catch {
    return buffer.toString("utf-8");
  }
}

client.on("close", () => console.log("Conexão encerrada."));
client.on("error", (err) => console.error("Erro:", err.message));
