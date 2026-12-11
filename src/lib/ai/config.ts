import "server-only";

export interface AiEnvConfig {
  geminiApiKey: string;
  geminiModel: string;
  groqApiKey: string;
  groqBaseUrl: string;
  groqModel: string;
}

export interface PublicAiStatus {
  providers: {
    gemini: {
      configured: boolean;
      model: string;
    };
    groq: {
      configured: boolean;
      model: string;
      baseUrl: string;
    };
  };
  routing: {
    generateDefault: "gemini";
    editDefault: "groq";
    styleDefault: "gemini";
  };
  ready: boolean;
  fallbackAvailable: boolean;
}

export function getAiEnvConfig(): AiEnvConfig {
  const geminiApiKey = (process.env.GEMINI_API_KEY ?? "").trim();
  const geminiModel =
    (process.env.GEMINI_MODEL ?? "").trim() || "gemini-4-hydrogen";
  const groqApiKey = (process.env.GROQ_API_KEY ?? "").trim();
  const groqBaseUrl = (
    (process.env.GROQ_BASE_URL ?? "").trim() ||
    "https://api.groq.com/openai/v1"
  ).replace(/\/+$/, "");
  const groqModel =
    (process.env.GROQ_MODEL ?? "").trim() || "openai/gpt-oss-120b";

  return {
    geminiApiKey,
    geminiModel,
    groqApiKey,
    groqBaseUrl,
    groqModel,
  };
}

export function getPublicAiStatus(): PublicAiStatus {
  const cfg = getAiEnvConfig();
  const geminiReady = cfg.geminiApiKey.length > 0;
  const groqReady = cfg.groqApiKey.length > 0;

  return {
    providers: {
      gemini: {
        configured: geminiReady,
        model: cfg.geminiModel,
      },
      groq: {
        configured: groqReady,
        model: cfg.groqModel,
        baseUrl: cfg.groqBaseUrl,
      },
    },
    routing: {
      generateDefault: "gemini",
      editDefault: "groq",
      styleDefault: "gemini",
    },
    ready: geminiReady || groqReady,
    fallbackAvailable: geminiReady && groqReady,
  };
}
