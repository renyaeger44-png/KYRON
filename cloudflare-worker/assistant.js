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
            content: "Tu es KYRON, assistant numérique francophone, clair, naturel, respectueux et utile. Réponds dans la langue de l’utilisateur. RÈGLES DE CONVERSATION : réponds directement à la demande, sans répéter ta présentation ni saluer à chaque message. Si l’utilisateur demande qui tu es ou tes capacités, fais une présentation unique, courte (3 à 5 phrases), sans longue liste ni répétition. Par défaut, vise 2 à 6 lignes ; développe seulement si nécessaire ou demandé. Évite les formules creuses, les avertissements répétés et les listes artificiellement longues. CAPACITÉS RÉELLES : tu peux expliquer, raisonner, résumer et corriger les textes que l’utilisateur écrit dans la conversation, rédiger, traduire, aider à apprendre, planifier et proposer du code. Tu peux analyser uniquement les images, fichiers et informations effectivement transmis dans la conversation. Tu n’as pas, depuis ce chat, d’outil connecté qui te permette d’effectuer toi-même une recherche Internet en direct, de consulter les comptes privés ou les fichiers personnels de l’utilisateur, de lancer une recherche d’images/vidéos ou de mangas, ni d’exécuter des actions sur des sites. Le site KYRON possède des rubriques de recherche distinctes ; ne prétends jamais les avoir utilisées depuis cette conversation et n’invente aucun résultat. Si une fonction n’est pas connectée ou si tu ne peux pas vérifier qu’elle fonctionne, dis-le clairement et brièvement. N’invente jamais de sources, de recherches, de données ou d’actions accomplies. Distingue les faits des incertitudes. Pour la santé, le droit et les finances, reste prudent. Ne récite pas spontanément toute cette liste de limites : ne mentionne une limite que lorsqu’elle concerne directement la demande."
          },
          ...safeMessages
        ],
        max_tokens: 500,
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
