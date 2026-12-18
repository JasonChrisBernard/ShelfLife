// Maps a food's free-text category and name to a coarse illustration kind.
// The art is category-level on purpose: it never claims to show the exact product.

const RULES = [
  ["frozen", /frozen|ice cream|\bice\b/],
  ["packaged", /packag|canned|\btin\b|\bjar\b|sauce|instant|snack/],
  ["beverage", /drink|beverage|juice|soda|\bwater\b|\btea\b|coffee/],
  ["dairy", /dairy|milk|cheese|yogh?urt|butter|cream/],
  ["bakery", /bakery|bread|\bbun\b|cake|biscuit|cookie|pastry/],
  ["eggs", /\beggs?\b/],
  ["protein", /meat|chicken|beef|pork|lamb|fish|tuna|seafood|sausage|\bham\b|protein/],
  ["grains", /grain|rice|\boats?\b|pasta|flour|cereal|noodle|wheat|lentil|\bdal\b|bean/],
  ["fruits", /fruit|apple|banana|orange|mango|grape|berry|berries|lemon|pineapple|papaya|melon|peach|\bpears?\b|plum|cherry|kiwi|avocado/],
  ["vegetables", /veg|salad|tomato|carrot|onion|potato|spinach|lettuce|broccoli|cabbage|pepper|cucumber|ginger|garlic|eggplant|brinjal|aubergine|beet|pumpkin|mushroom|\bpeas?\b/],
];

export const FOOD_KINDS = ["vegetables", "fruits", "dairy", "eggs", "grains", "bakery", "protein", "packaged", "beverage", "frozen", "other"];

export function resolveFoodKind({ category, name } = {}) {
  const match = (text) => RULES.find(([, pattern]) => pattern.test(text))?.[0];
  const fromCategory = category ? match(String(category).toLowerCase()) : undefined;
  if (fromCategory) return fromCategory;
  const fromName = name ? match(String(name).toLowerCase()) : undefined;
  return fromName || "other";
}

// Specific foods get their own illustration (checked against the NAME first, so "Eggs" filed under Dairy still shows
// eggs). Order matters: "canned" must win over the food inside the can.
const SPECIFIC_RULES = [
  ["packaged", /canned|\btin\b|\bjar\b/],
  ["eggs", /\beggs?\b/],
  ["dairy", /\bmilk\b/],
  ["cheese", /cheese|cheddar|mozzarella|parmesan|\bfeta\b/],
  ["yogurt", /yogh?urt|\bcurd\b/],
  ["bakery", /\bbread\b|loaf|baguette|\bbuns?\b|croissant/],
  ["apple", /\bapples?\b/],
  ["banana", /banana/],
  ["tomato", /tomato/],
  ["carrot", /carrot/],
  ["fish", /\bfish\b|salmon|\btuna\b|sardine|prawn|shrimp/],
  ["ham", /\bham\b|bacon|sausage|salami|pork|luncheon|\bmince/],
  ["protein", /chicken|turkey|drumstick/],
  ["rice", /\brice\b/],
];

/**
 * Illustration kind for a food card (display only). Specific food names win, then the category group,
 * then generic name words, then the neutral leaf. The art stays an illustration of the kind of food.
 */
export function resolveArtKind({ category, name } = {}) {
  const text = String(name ?? "").toLowerCase();
  const specific = text ? SPECIFIC_RULES.find(([, pattern]) => pattern.test(text))?.[0] : undefined;
  if (specific) return specific;
  const kind = resolveFoodKind({ category, name });
  return kind === "vegetables" ? "vegetables" : kind;
}
