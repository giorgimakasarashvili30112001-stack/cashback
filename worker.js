const OFFERS_QUERY =
  "select=bank,campaignId,startDate,endDate,productCodes,title,shortDesc,soloCampaign&endDate=not.is.null";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/offers") {
      if (request.method !== "GET") {
        return new Response("Method not allowed", { status: 405 });
      }

      const upstream = await fetch(`${env.SUPABASE_URL}/rest/v1/offers?${OFFERS_QUERY}`, {
        headers: { apikey: env.SUPABASE_KEY },
      });

      return new Response(upstream.body, {
        status: upstream.status,
        headers: {
          "Content-Type": "application/json",
          // cache for 5 minutes so Supabase is not hit on every visit
          "Cache-Control": "public, max-age=300",
        },
      });
    }

    // everything else: the normal site files
    return env.ASSETS.fetch(request);
  },
};