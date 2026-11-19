import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/security/rate-limiter";
import { buildRateLimitResponse, extractClientIp } from "@/lib/security/request-guards";

/**
 * GET /api/tts?lang=pt-BR&text=...
 *
 * Proxy server-side para o Google Translate TTS.
 * Necessário porque o Google bloqueia requisições diretas do browser
 * sem o Referer/User-Agent correto (CORS + bot detection).
 *
 * Segurança:
 *  - Rejeita payloads abusivos (> 500 caracteres) antes de consultar o upstream
 *  - Aplica rate limiting por IP (30 req / 60s)
 *  - Limita o texto enviado ao Google TTS em 200 caracteres
 *  - Valida o parâmetro lang contra uma allowlist
 *  - Retorna Content-Type correto para áudio
 *  - Não loga o texto (privacidade do usuário)
 */

const ALLOWED_LANGS = new Set([
  "pt-BR", "pt", "en-US", "en", "es", "es-ES", "fr", "de", "it", "ja",
]);

const MAX_TEXT_LENGTH = 200;
const MAX_INPUT_LENGTH = 500;

export async function GET(request: NextRequest) {
  const clientIp = extractClientIp(request.headers);
  const limit = checkRateLimit(`tts:ip:${clientIp}`, {
    maxRequests: 30,
    windowSeconds: 60,
  });
  if (!limit.success) {
    return buildRateLimitResponse(
      limit.resetMs,
      "Limite de requisições de áudio atingido. Aguarde alguns segundos.",
    );
  }

  const { searchParams } = request.nextUrl;

  const text = searchParams.get("text") ?? "";
  const lang = searchParams.get("lang") ?? "pt-BR";

  if (!text || text.trim().length === 0) {
    return NextResponse.json({ error: "Parâmetro 'text' é obrigatório." }, { status: 400 });
  }

  if (text.length > MAX_INPUT_LENGTH) {
    return NextResponse.json(
      { error: `Parâmetro 'text' excede o limite de ${MAX_INPUT_LENGTH} caracteres.` },
      { status: 400 },
    );
  }

  if (!ALLOWED_LANGS.has(lang)) {
    return NextResponse.json({ error: "Idioma não suportado." }, { status: 400 });
  }

  const truncated = text.trim().slice(0, MAX_TEXT_LENGTH);

  const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(truncated)}&tl=${lang}&client=tw-ob`;

  try {
    const upstream = await fetch(ttsUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; WhiteMemoTTS/1.0)",
        "Referer": "https://translate.google.com/",
      },
      // Timeout via AbortSignal
      signal: AbortSignal.timeout(8000),
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: "Serviço de voz temporariamente indisponível." },
        { status: 502 },
      );
    }

    const audioBuffer = await upstream.arrayBuffer();

    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      return NextResponse.json({ error: "Tempo de resposta excedido." }, { status: 504 });
    }
    return NextResponse.json({ error: "Erro interno." }, { status: 500 });
  }
}
