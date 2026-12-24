const ALLOWED_ORIGIN = "https://renyaeger44-png.github.io";
const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const MAX_MESSAGE_LENGTH = 2500;
const MAX_HISTORY = 8;
const MAX_REQUEST_BYTES = 6 * 1024 * 1024;

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      if (origin !== ALLOWED_ORIGIN) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: corsHeaders() });
    }
    if (origin !== ALLOWED_ORIGIN) return json({ error: "Origine non autorisée." }, 403);
    if (request.method !== "POST") return json({ error: "Méthode non autorisée." }, 405);
    if (!env.AI || typeof env.AI.run !== "function") {
      return json({ error: "Le service d'intelligence artificielle n'est pas configuré." }, 503);
    }

    try {
      const raw = await request.text();
      if (raw.length > MAX_REQUEST_BYTES) return json({ error: "La demande avec fichiers dépasse la limite autorisée (6 Mo). Réduis la taille du fichier." }, 413);

      const body = JSON.parse(raw);
      const incoming = Array.isArray(body.messages) ? body.messages : [];
      const safeMessages = incoming
        .filter(item => item && (item.role === "user" || item.role === "assistant"))
        .slice(-MAX_HISTORY)
        .map(item => ({
          role: item.role,
          content: sanitizeContent(item.content)
        }))
        .filter(item => item.content);

      if (!safeMessages.length || safeMessages[safeMessages.length - 1].role !== "user") {
        return json({ error: "Écris d'abord un message pour KYRON." }, 400);
      }

      let sources = [];
      let webContext = "";
      if (body.webSearch === true) {
        if (typeof env.AI.websearch !== "function") {
          return json({ error: "La recherche Web Cloudflare n'est pas disponible sur ce Worker. Vérifie l'accès Web Search et AI Gateway dans Cloudflare." }, 503);
        }
        const lastUser = safeMessages[safeMessages.length - 1].content;
        const query = typeof lastUser === "string"
          ? lastUser.slice(0, 700)
          : (lastUser.find(part => part.type === "text")?.text || "Recherche Web").slice(0, 700);
        const searchResponse = await env.AI.websearch({
          gatewayId: "default",
          query,
          provider: "exa",
          limit: 5
        });
        const searchData = await searchResponse.json();
        const rawResults = searchData.results || searchData.data?.results || [];
        sources = rawResults.slice(0, 5).map(item => ({
          title: String(item.title || item.name || "Source Web").slice(0, 180),
          url: safeHttpUrl(item.url || item.link),
          snippet: String(item.snippet || item.description || item.text || "").slice(0, 900)
        })).filter(item => item.url);
        if (!sources.length) {
          return json({ error: "La recherche Web n'a renvoyé aucune source exploitable. Réessaie avec une requête plus précise." }, 502);
        }
        webContext = "\n\nSOURCES WEB RÉCUPÉRÉES POUR CETTE QUESTION (informations potentiellement incomplètes, vérifie les dates et nuances) :\n" +
          sources.map((s, i) => "[" + (i + 1) + "] " + s.title + "\nURL: " + s.url + "\nExtrait: " + s.snippet).join("\n\n") +
          "\n\nRéponds à partir de ces éléments, indique clairement les incertitudes et n'invente aucune information. Les sources seront affichées séparément à l'utilisateur.";
      }

      const systemPrompt = "Tu es KYRON, assistant numérique francophone, clair, naturel, respectueux et utile. Réponds dans la langue de l’utilisateur. Réponds directement, sans répéter ta présentation ni saluer à chaque message. Par défaut, vise 2 à 6 lignes ; développe si nécessaire ou demandé. Tu peux expliquer, raisonner, résumer, corriger, rédiger, traduire, aider à apprendre, planifier et coder. Tu peux analyser les images et les textes réellement transmis dans cette conversation. Si un fichier est illisible ou si son contenu n'a pas été transmis, dis-le clairement. N'invente jamais le contenu d'un fichier, des sources, des recherches, des données ou des actions. Distingue les faits des incertitudes. Pour la santé, le droit et les finances, reste prudent." + webContext;

      const answer = await env.AI.run(MODEL, {
        messages: [{ role: "system", content: systemPrompt }, ...safeMessages],
        max_tokens: 700,
        temperature: 0.4,
        chat_template_kwargs: { enable_thinking: false }
      });

      const choiceContent = Array.isArray(answer?.choices)
        ? answer.choices.map(choice => choice?.message?.content)
            .filter(content => typeof content === "string" && content.trim()).join("\n")
        : "";
      const responseText = (typeof answer?.response === "string" ? answer.response : choiceContent).trim();
      if (!responseText) return json({ error: "KYRON n'a pas reçu de réponse exploitable. Réessaie." }, 502);
      return json({ response: responseText, sources }, 200);
    } catch (error) {
      return json({ error: error?.message?.includes("websearch")
        ? "La recherche Web n'est pas configurée ou le quota AI Gateway est indisponible."
        : "Le service IA est momentanément indisponible. Vérifie la connexion puis réessaie." }, 502);
    }
  }
};

function sanitizeContent(content) {
  if (typeof content === "string") return content.trim().slice(0, MAX_MESSAGE_LENGTH) || null;
  if (!Array.isArray(content)) return null;
  const parts = [];
  for (const part of content.slice(0, 4)) {
    if (!part || typeof part !== "object") continue;
    if (part.type === "text" && typeof part.text === "string") {
      parts.push({ type: "text", text: part.text.slice(0, 12000) });
    } else if (part.type === "image_url" && typeof part.image_url?.url === "string") {
      const url = part.image_url.url;
      if (/^data:image\/(png|jpeg|webp);base64,/i.test(url) && url.length <= 5.2 * 1024 * 1024) {
        parts.push({ type: "image_url", image_url: { url, detail: "auto" } });
      }
    }
  }
  return parts.length ? parts : null;
}

function safeHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : "";
  } catch {
    return "";
  }
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders(),
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
