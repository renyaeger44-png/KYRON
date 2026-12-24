const ALLOWED_ORIGIN = "https://renyaeger44-png.github.io";
const API_VERSION = "1.0.0";

export default {
  async fetch(request) {
    const origin = request.headers.get("Origin") || "";
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      if (origin !== ALLOWED_ORIGIN) {
        return new Response(null, { status: 403 });
      }
      return new Response(null, {
        status: 204,
        headers: corsHeaders()
      });
    }

    if (origin && origin !== ALLOWED_ORIGIN) {
      return json({ ok: false, error: "Origine non autorisée." }, 403);
    }

    if (url.pathname === "/health" && request.method === "GET") {
      return json({
        ok: true,
        service: "KYRON CORE",
        version: API_VERSION,
        status: "operational",
        timestamp: new Date().toISOString()
      });
    }

    if (url.pathname === "/v1/capabilities" && request.method === "GET") {
      return json({
        ok: true,
        version: API_VERSION,
        capabilities: {
          gateway: "ready",
          requestValidation: "ready",
          corsProtection: "ready",
          webSearch: "not_configured",
          imageSearch: "not_configured",
          videoSearch: "not_configured",
          animeCatalogues: "not_connected",
          mangaCatalogues: "not_connected",
          ebookCatalogues: "not_connected",
          aiAssistant: "separate_service"
        }
      });
    }

    if (url.pathname.startsWith("/v1/") && request.method !== "GET") {
      return json({ ok: false, error: "Méthode non autorisée." }, 405);
    }

    if (url.pathname.startsWith("/v1/")) {
      return json({ ok: false, error: "Cette route n'est pas encore disponible." }, 404);
    }

    return json({ ok: false, error: "Route introuvable." }, 404);
  }
};

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function json(data, status = 200) {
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
