const ALLOWED_ORIGIN = "https://renyaeger44-png.github.io";
const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const MAX_MESSAGE_LENGTH = 2500;
const MAX_HISTORY = 8;

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      if (origin !== ALLOWED_ORIGIN) {
        return new Response(null, { status: 403 });
      }
      return new Response(null, {
        status: 204,
        headers: corsHeaders()
      });
    }

    if (origin !== ALLOWED_ORIGIN) {
      return json({ error: "Origine non autorisée." }, 403);
    }

    if (request.method !== "POST") {
      return json({ error: "Méthode non autorisée." }, 405);
    }

    if (!env.AI || typeof env.AI.run !== "function") {
      return json({ error: "Le service d'intelligence artificielle n'est pas configuré." }, 503);
    }

    try {
      const raw = await request.text();
      if (raw.length > 18000) {
        return json({ error: "La conversation est trop longue." }, 413);
      }

      const body = JSON.parse(raw);
      const messages = Array.isArray(body.messages) ? body.messages : [];
      const safeMessages = messages
        .filter(item =>
          item &&
          (item.role === "user" || item.role === "assistant") &&
          typeof item.content === "string" &&
          item.content.trim().length > 0
        )
        .slice(-MAX_HISTORY)
        .map(item => ({
          role: item.role,
          content: item.content.trim().slice(0, MAX_MESSAGE_LENGTH)
        }));

      if (!safeMessages.length || safeMessages[safeMessages.length - 1].role !== "user") {
        return json({ error: "Écris d'abord un message pour KYRON." }, 400);
      }

      const answer = await env.AI.run(MODEL, {
        messages: [
          {
            role: "system",
            content: "Tu es KYRON, assistant numérique francophone, clair, respectueux et utile. Réponds dans la langue de l’utilisateur. Par défaut, donne une réponse concise et structurée (environ 4 à 8 lignes) ; développe si l’utilisateur le demande. Explique simplement, distingue les faits des incertitudes et n’invente jamais de sources, recherches ou actions. Pour la santé, le droit et les finances, reste prudent. Ne prétends pas accéder en direct à Internet, aux comptes ou aux fichiers."
          },
          ...safeMessages
        ],
        max_tokens: 650,
        temperature: 0.45,
        chat_template_kwargs: { enable_thinking: false }
      });

      // Gemma 4 renvoie le texte dans choices[0].message.content.
      // Les anciens modèles Workers AI utilisent parfois answer.response.
      const choiceContent = Array.isArray(answer?.choices)
        ? answer.choices
            .map(choice => choice?.message?.content)
            .filter(content => typeof content === "string" && content.trim())
            .join("\n")
        : "";

      const responseText = (
        typeof answer?.response === "string" ? answer.response : choiceContent
      ).trim();

      if (!responseText) {
        return json({ error: "KYRON n'a pas reçu de réponse exploitable. Réessaie." }, 502);
      }

      return json({ response: responseText }, 200);
    } catch (error) {
      return json({ error: "Le service IA est momentanément indisponible. Réessaie plus tard." }, 502);
    }
  }
};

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
      "Cache-Control": "no-store"
    }
  });
}
