export default {
  async fetch(request, env) {
    const allowedOrigin = "https://renyaeger44-png.github.io";
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(allowedOrigin)
      });
    }

    if (origin !== allowedOrigin) {
      return json({ error: "Origine non autorisée." }, 403, allowedOrigin);
    }

    if (request.method !== "POST") {
      return json({ error: "Méthode non autorisée." }, 405, allowedOrigin);
    }

    if (!env.DEEPL_API_KEY) {
      return json({ error: "Clé de traduction non configurée." }, 503, allowedOrigin);
    }

    try {
      const body = await request.json();
      const text = typeof body.text === "string" ? body.text.trim() : "";

      if (!text) return json({ error: "Texte manquant." }, 400, allowedOrigin);
      if (text.length > 4500) {
        return json({ error: "Le texte dépasse la limite autorisée." }, 413, allowedOrigin);
      }

      const apiBase = env.DEEPL_API_URL || "https://api.deepl.com";
      const response = await fetch(apiBase.replace(/\\/$/, "") + "/v2/translate", {
        method: "POST",
        headers: {
          "Authorization": `DeepL-Auth-Key ${env.DEEPL_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          text: [text],
          source_lang: "EN",
          target_lang: "FR"
        })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return json({
          error: "Le service de traduction a refusé la demande.",
          providerStatus: response.status
        }, 502, allowedOrigin);
      }

      const translatedText = data.translations?.[0]?.text;
      if (!translatedText) {
        return json({ error: "Aucune traduction reçue." }, 502, allowedOrigin);
      }

      return json({ translatedText }, 200, allowedOrigin);
    } catch (error) {
      return json({ error: "Requête invalide ou service momentanément indisponible." }, 400, allowedOrigin);
    }
  }
};

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders(origin),
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}
