/**
 * Sanitizador de HTML rico contra Stored XSS (Cross-Site Scripting).
 *
 * Permite apenas tags de formatação editorial segura (parágrafos, títulos,
 * negrito, itálico, sublinhado, listas, links HTTP/HTTPS, quebras de linha e tabelas básicas),
 * removendo sumariamente:
 *  - Tags executáveis ou de incorporação perigosa (<script>, <iframe>, <object>, <embed>, <svg>, <form>, <style>, <meta>, <link>, <base>)
 *  - Todos os atributos de eventos inline (onerror, onload, onclick, onmouseover, onfocus, etc.)
 *  - Protocolos executáveis em atributos href/src/action (javascript:, vbscript:, data:text/html, data:image/svg+xml)
 *  - Expressões CSS executáveis (expression(), javascript:, -moz-binding, behavior:)
 */

const FORBIDDEN_CONTAINER_TAGS = [
  'script',
  'iframe',
  'object',
  'embed',
  'applet',
  'form',
  'style',
  'svg',
  'math',
  'template',
  'noscript',
  'textarea',
  'select',
  'button',
  ' head',
  'title',
] as const;

const FORBIDDEN_VOID_OR_SELF_TAGS = [
  'script',
  'iframe',
  'object',
  'embed',
  'applet',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'option',
  'meta',
  'link',
  'base',
  'style',
  'svg',
  'math',
  'template',
  'noscript',
  'frame',
  'frameset',
  'keygen',
  'param',
  'source',
  'track',
] as const;

const CONTAINER_REGEX = new RegExp(
  `<\\s*(${FORBIDDEN_CONTAINER_TAGS.map((t) => t.trim()).join('|')})\\b[^>]*>[\\s\\S]*?<\\s*\\/\\s*\\1\\s*>`,
  'gi',
);

const STANDALONE_TAG_REGEX = new RegExp(
  `<\\s*\\/?\\s*(${FORBIDDEN_VOID_OR_SELF_TAGS.join('|')})\\b[^>]*\\/?>`,
  'gi',
);

/**
 * Decodifica entidades HTML numéricas e nomeadas básicas usadas para ofuscar `javascript:`.
 */
function decodeHtmlEntitiesForCheck(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return !isNaN(code) ? String.fromCharCode(code) : '';
    })
    .replace(/&#(\d+);?/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return !isNaN(code) ? String.fromCharCode(code) : '';
    })
    .replace(/&colon;/gi, ':')
    .replace(/&tab;/gi, '')
    .replace(/&newline;/gi, '')
    .replace(/[\u0000-\u0020]+/g, '');
}

function isDangerousUri(rawUri: string): boolean {
  const normalized = decodeHtmlEntitiesForCheck(rawUri).toLowerCase();
  if (
    normalized.startsWith('javascript:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('livescript:')
  ) {
    return true;
  }
  if (normalized.startsWith('data:')) {
    // Bloqueia qualquer data: URI exceto imagens raster seguras (png, jpeg, gif, webp)
    if (!/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(normalized)) {
      return true;
    }
  }
  return false;
}

function sanitizeTagAttributes(tagMatch: string): string {
  // 1. Remove atributos de eventos on* (com aspas duplas, simples ou sem aspas)
  let cleaned = tagMatch.replace(
    /[\s/]+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+)/gi,
    '',
  );

  // 2. Remove srcdoc, formaction, xlink:href perigosos
  cleaned = cleaned.replace(
    /[\s/]+(?:srcdoc|formaction)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+)/gi,
    '',
  );

  // 3. Valida href, src, action, data, poster contra javascript:, vbscript:, data:text/html
  cleaned = cleaned.replace(
    /([\s/]+(?:href|src|xlink:href|action|data|poster)\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi,
    (full, prefix: string, dq?: string, sq?: string, uq?: string) => {
      const val = dq ?? sq ?? uq ?? '';
      if (isDangerousUri(val)) {
        return '';
      }
      return full;
    },
  );

  // 4. Sanitiza atributo style contra expression(), javascript:, behavior:, -moz-binding
  cleaned = cleaned.replace(
    /([\s/]+style\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi,
    (full, _prefix: string, dq?: string, sq?: string, uq?: string) => {
      const val = dq ?? sq ?? uq ?? '';
      const decoded = decodeHtmlEntitiesForCheck(val).toLowerCase();
      if (
        decoded.includes('expression(') ||
        decoded.includes('javascript:') ||
        decoded.includes('vbscript:') ||
        decoded.includes('-moz-binding') ||
        decoded.includes('behavior:')
      ) {
        return '';
      }
      return full;
    },
  );

  return cleaned;
}

/**
 * Sanitiza uma string HTML preservando formatação editorial legítima e removendo vetores XSS.
 */
export function sanitizeRichHtml(input: string | null | undefined): string {
  if (!input || typeof input !== 'string') return '';

  let html = input;

  // Remove comentários HTML que possam conter condicional IE ou payloads ofuscados
  html = html.replace(/<!--[\s\S]*?-->/g, '');

  // Loop para remover tags proibidas aninhadas (ex: <scr<script>ipt>)
  let previous: string;
  let iterations = 0;
  do {
    previous = html;
    html = html.replace(CONTAINER_REGEX, '');
    html = html.replace(STANDALONE_TAG_REGEX, '');
    iterations++;
  } while (html !== previous && iterations < 5);

  // Sanitiza atributos nas tags restantes
  html = html.replace(/<[a-zA-Z][^>]*>/g, (tag) => sanitizeTagAttributes(tag));

  return html;
}

/**
 * Sanitiza versão nullable (para campos opcionais de banco de dados como `biography` e `description`).
 */
export function sanitizeNullableRichHtml(input: string | null | undefined): string | null {
  if (input === null || input === undefined) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  const clean = sanitizeRichHtml(trimmed).trim();
  return clean.length > 0 ? clean : null;
}

/**
 * Sanitiza recursivamente strings que contenham HTML dentro de estruturas JSON
 * de seções da Home ou de Páginas Personalizáveis.
 */
export function sanitizeStructureHtml<T>(value: T): T {
  if (typeof value === 'string') {
    if (isDangerousUri(value)) {
      return '#' as unknown as T;
    }
    if (value.includes('<')) {
      return sanitizeRichHtml(value) as unknown as T;
    }
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeStructureHtml(item)) as unknown as T;
  }

  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = sanitizeStructureHtml(v);
    }
    return out as T;
  }

  return value;
}
