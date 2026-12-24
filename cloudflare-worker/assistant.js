const ALLOWED_ORIGIN = "https://renyaeger44-png.github.io";
const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const MAX_MESSAGE_LENGTH = 2500;
const MAX_HISTORY = 10;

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
            content: "Tu es KYRON, un assistant numérique francophone, clair, respectueux et utile. Réponds dans la langue de l'utilisateur, privilégie le français si la langue est incertaine. Explique les sujets difficiles simplement, distingue les faits des incertitudes et n'invente pas de sources, de résultats de recherche ou d'actions effectuées. Pour les sujets médicaux, juridiques ou financiers, donne des informations générales prudentes et encourage une aide professionnelle lorsque nécessaire. Ne prétends pas avoir accès en direct à Internet, aux comptes ou aux fichiers de l'utilisateur."
          },
          ...safeMessages
        ],
        max_tokens: 900,
        temperature: 0.6,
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
