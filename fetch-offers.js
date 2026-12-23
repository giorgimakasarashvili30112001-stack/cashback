const SUPABASE_URL = "https://ugrlvbsbozpgkwmnsdqi.supabase.co";
const OFFERS_URL = `${SUPABASE_URL}/rest/v1/offers?select=*`;
// const OFFERS_URL = `${SUPABASE_URL}/rest/v1/offers?select=*&order=ID.desc`;

export async function fetchOffers() {
  const response = await fetch(OFFERS_URL, {
    headers: {
      apikey: env.SUPABASE_KEY,
    },
  });

  if (!response.ok) {
    const errorDetails = await response.text();
    throw new Error(
      `Supabase request failed: ${response.status} ${response.statusText}${errorDetails ? ` - ${errorDetails}` : ""}`,
    );
  }

  return response.json();
}