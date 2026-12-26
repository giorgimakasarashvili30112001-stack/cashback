export async function fetchOffers() {
  const response = await fetch("/api/offers");
  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Offers request failed: ${response.status} ${response.statusText}${body ? ` - ${body}` : ""}`,
    );
  }
  return response.json();
}