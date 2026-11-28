import "dotenv/config";
import express from "express";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Modality, type LiveServerMessage } from "@google/genai";
import { WebSocket, WebSocketServer } from "ws";
import {
  buildVoiceSystemInstruction,
  generateMarketingKit,
  getGeminiApiKey,
  getGeminiLiveClient,
} from "./src/server/gemini.ts";
import type { ProductFormData, VoiceLanguage } from "./src/types.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";

interface LiveInitMessage {
  type: "init";
  language?: VoiceLanguage;
  productContext?: Partial<ProductFormData> | null;
}

interface LiveAudioMessage {
  type: "audio";
  data: string;
}

interface LiveTextMessage {
  type: "text";
  text: string;
}

interface LiveAudioStreamEndMessage {
  type: "audioStreamEnd";
}

interface LiveStopMessage {
  type: "stop";
}

type ClientWsMessage =
  | LiveInitMessage
  | LiveAudioMessage
  | LiveTextMessage
  | LiveAudioStreamEndMessage
  | LiveStopMessage;

function extractErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (
    raw.includes("GEMINI_API_KEY") ||
    raw.includes("API_KEY_INVALID") ||
    raw.includes("PERMISSION_DENIED")
  ) {
    return {
      status: 401,
      message:
        "Gemini API key is missing or invalid. Set GEMINI_API_KEY in your .env file or environment to enable live AI features.",
    };
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    return {
      status: 429,
      message: "Gemini API quota limit reached. Please wait a moment and try again.",
    };
  }
  if (raw.includes("NOT_FOUND") || raw.includes("404")) {
    return {
      status: 502,
      message: "The requested Gemini service endpoint was not found. Please try again shortly.",
    };
  }
  return {
    status: 500,
    message: raw || "An unexpected error occurred while processing your request.",
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "18mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      hasApiKey: Boolean(getGeminiApiKey()),
    });
  });

  app.post("/api/marketing-kit", async (req, res) => {
    try {
      const body = req.body as {
        imageBase64?: string;
        mimeType?: string;
        product?: Partial<ProductFormData>;
      };

      if (!body.imageBase64 || typeof body.imageBase64 !== "string") {
        res.status(400).json({ error: "Please upload a product image before generating." });
        return;
      }

      const product = body.product;
      if (
        !product?.productName?.trim() ||
        !product?.category?.trim() ||
        !product?.material?.trim() ||
        !product?.price?.trim() ||
        !product?.location?.trim() ||
        !product?.targetAudience?.trim()
      ) {
        res.status(400).json({ error: "Please complete all required product detail fields." });
        return;
      }

      const normalizedProduct: ProductFormData = {
        productName: product.productName.trim(),
        category: product.category.trim(),
        material: product.material.trim(),
        price: product.price.trim(),
        location: product.location.trim(),
        targetAudience: product.targetAudience.trim(),
        outputLanguage:
          product.outputLanguage === "hindi" || product.outputLanguage === "hinglish"
            ? product.outputLanguage
            : "english",
      };

      const kit = await generateMarketingKit({
        imageBase64: body.imageBase64,
        mimeType: body.mimeType || "image/jpeg",
        product: normalizedProduct,
      });

      res.json({ kit });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (request, socket, head) => {
    const urlPath = request.url?.split("?")[0];
    if (urlPath === "/ws/live") {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    } else if (IS_PROD) {
      socket.destroy();
    }
  });

  wss.on("connection", (clientWs) => {
    let liveSession: Awaited<
      ReturnType<ReturnType<typeof getGeminiLiveClient>["live"]["connect"]>
    > | null = null;
    let isConnecting = false;
    let isClosed = false;
    let connectionEstablished = false;

    const sendToClient = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    const closeLiveSession = () => {
      connectionEstablished = false;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // Ignore close errors during teardown
        }
        liveSession = null;
      }
    };

    clientWs.on("message", async (rawData) => {
      if (isClosed) return;

      let msg: ClientWsMessage;
      try {
        msg = JSON.parse(rawData.toString()) as ClientWsMessage;
      } catch {
        sendToClient({ type: "error", message: "Invalid WebSocket message format." });
        return;
      }

      if (msg.type === "init") {
        if (isConnecting || liveSession) {
          closeLiveSession();
        }
        isConnecting = true;

        try {
          const ai = getGeminiLiveClient();
          const language: VoiceLanguage =
            msg.language === "hindi" || msg.language === "hinglish" ? msg.language : "english";
          const systemInstruction = buildVoiceSystemInstruction(language, msg.productContext);

          const session = await ai.live.connect({
            model: "gemini-3.8-live",
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: "Kore" },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction,
            },
            callbacks: {
              onopen: () => {
                // Ready signal is emitted once session assignment completes
              },
              onmessage: (message: LiveServerMessage) => {
                const content = message.serverContent;
                if (!content) return;

                if (content.inputTranscription?.text) {
                  sendToClient({
                    type: "inputTranscript",
                    text: content.inputTranscription.text,
                  });
                }

                if (content.outputTranscription?.text) {
                  sendToClient({
                    type: "outputTranscript",
                    text: content.outputTranscription.text,
                  });
                }

                for (const part of content.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    sendToClient({
                      type: "audio",
                      data: part.inlineData.data,
                    });
                  }
                }

                if (content.interrupted) {
                  sendToClient({ type: "interrupted" });
                }

                if (content.turnComplete) {
                  sendToClient({ type: "turnComplete" });
                }
              },
              onerror: (errEvent) => {
                if (!connectionEstablished) return;
                const errMsg =
                  (errEvent as { message?: string; error?: { message?: string } })?.error
                    ?.message ||
                  (errEvent as { message?: string })?.message ||
                  "Gemini Live session encountered an error.";
                sendToClient({ type: "error", message: errMsg });
              },
              onclose: (closeEvent) => {
                liveSession = null;
                if (!isClosed && connectionEstablished) {
                  connectionEstablished = false;
                  sendToClient({
                    type: "closed",
                    reason: closeEvent?.reason || "Voice session closed.",
                  });
                }
              },
            },
          });

          if (isClosed) {
            session.close();
          } else {
            liveSession = session;
            connectionEstablished = true;
            sendToClient({ type: "ready", language });
          }
        } catch (err) {
          const { message } = extractErrorMessage(err);
          sendToClient({ type: "error", message });
        } finally {
          isConnecting = false;
        }
        return;
      }

      if (msg.type === "audio" && liveSession && msg.data) {
        try {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.data,
              mimeType: "audio/pcm;rate=16000",
            },
          });
        } catch (err) {
          const { message } = extractErrorMessage(err);
          sendToClient({ type: "error", message });
        }
        return;
      }

      if (msg.type === "audioStreamEnd" && liveSession) {
        try {
          liveSession.sendRealtimeInput({ audioStreamEnd: true });
        } catch {
          // Ignore if session already closing
        }
        return;
      }

      if (msg.type === "text" && liveSession && msg.text?.trim()) {
        try {
          liveSession.sendRealtimeInput({ text: msg.text.trim() });
        } catch (err) {
          const { message } = extractErrorMessage(err);
          sendToClient({ type: "error", message });
        }
        return;
      }

      if (msg.type === "stop") {
        closeLiveSession();
        sendToClient({ type: "closed", reason: "Session ended by user." });
      }
    });

    clientWs.on("close", () => {
      isClosed = true;
      closeLiveSession();
    });

    clientWs.on("error", () => {
      isClosed = true;
      closeLiveSession();
    });
  });

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`KarigarAI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start KarigarAI server:", err);
  process.exit(1);
});
