const SUPABASE_URL = "https://ugrlvbsbozpgkwmnsdqi.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_veyo69gfM_WrDc0XuVtwGQ_hvf2e1FE";
const OFFERS_URL = `${SUPABASE_URL}/rest/v1/offers?select=*`;
// const OFFERS_URL = `${SUPABASE_URL}/rest/v1/offers?select=*&order=ID.desc`;

export async function fetchOffers() {
  const response = await fetch(OFFERS_URL, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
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