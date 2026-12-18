import { useId } from "react";
import { resolveArtKind } from "../../utils/foodArt";
import { cx } from "./cx";

// Category-level food illustrations (original artwork, inline SVG, no image files).
// They show the kind of food, never the exact product: ShelfLife stores no product photos.
const TILES = {
  vegetables: ["#e8f5e9", "#c8e6c9"],
  fruits: ["#fff3e0", "#ffe0b2"],
  dairy: ["#e3f2fd", "#e8f5e9"],
  eggs: ["#fff8e1", "#f1f8e9"],
  cheese: ["#fffde7", "#fff3c4"],
  yogurt: ["#e8eaf6", "#e3f2fd"],
  apple: ["#ffebee", "#f1f8e9"],
  banana: ["#fffde7", "#fff8e1"],
  tomato: ["#ffebee", "#fff3e0"],
  carrot: ["#fff3e0", "#f1f8e9"],
  fish: ["#e0f7fa", "#e1f5fe"],
  ham: ["#fce4ec", "#fff3e0"],
  rice: ["#fafafa", "#fff8e1"],
  grains: ["#fff8e1", "#ffecb3"],
  bakery: ["#fbe9e7", "#ffe0b2"],
  protein: ["#fce4ec", "#ffe0e0"],
  packaged: ["#eceff1", "#dcedc8"],
  beverage: ["#e0f7fa", "#e8f5e9"],
  frozen: ["#e1f5fe", "#e3f2fd"],
  other: ["#e8f5e9", "#f1f8e9"],
};

function Art({ kind, id }) {
  switch (kind) {
    case "vegetables":
      return (
        <>
          <ellipse cx="24" cy="38" rx="11" ry="16" fill={`url(#${id}d)`} transform="rotate(-24 24 38)" />
          <ellipse cx="40" cy="38" rx="11" ry="16" fill={`url(#${id}l)`} transform="rotate(24 40 38)" />
          <ellipse cx="32" cy="34" rx="12" ry="18" fill="#66bb6a" />
          <path d="M32 18v32M32 28l-6-5M32 34l7-6M32 41l-6-5" stroke="#e8f5e9" strokeWidth="2" strokeLinecap="round" fill="none" />
        </>
      );
    case "tomato":
      return (
        <>
          <path d="M20 22c6-9 16-10 22-6-2 8-10 12-22 6Z" fill="#43a047" />
          <circle cx="30" cy="38" r="15" fill={`url(#${id}r)`} />
          <ellipse cx="25" cy="32" rx="4.5" ry="3" fill="#fff" opacity="0.38" transform="rotate(-30 25 32)" />
          <path d="m30 23-4.5 3 3.2.5-1.4 3.6 2.7-2 2.7 2-1.4-3.6 3.2-.5Z" fill="#2e7d32" />
          <circle cx="46" cy="42" r="9" fill={`url(#${id}r)`} />
          <path d="m46 34-3 2 2.2.3-1 2.4 1.8-1.4 1.8 1.4-1-2.4 2.2-.3Z" fill="#2e7d32" />
        </>
      );
    case "apple":
      return (
        <>
          <path d="M32 24c-6-5-17-2-17 11 0 11 7 20 13 20 2 0 3-1 4-1s2 1 4 1c6 0 13-9 13-20 0-13-11-16-17-11Z" fill={`url(#${id}r)`} />
          <ellipse cx="23" cy="33" rx="3.5" ry="6" fill="#fff" opacity="0.35" transform="rotate(12 23 33)" />
          <path d="M32 24c0-5 2-9 6-11" stroke="#6d4c41" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M35 17c3-4 9-4 12-2-2 4-8 5-12 2Z" fill="#43a047" />
        </>
      );
    case "banana":
      return (
        <>
          <path d="M14 38c9 14 30 12 37-16-4 2-9 3-13 1-3 9-13 15-24 15Z" fill={`url(#${id}g)`} stroke="#c79a1c" strokeWidth="1.2" />
          <path d="M16 39c8 8 20 8 28-3" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.5" />
          <path d="M49 22l3-6" stroke="#6d4c41" strokeWidth="3.4" strokeLinecap="round" />
        </>
      );
    case "carrot":
      return (
        <>
          <path d="M20 50 40 25c3-4 9-2 8 3-1 5-5 9-9 13L26 53c-3 1-7-1-6-3Z" fill={`url(#${id}o)`} />
          <path d="M26 44l5-3M31 38l5-3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity="0.5" />
          <path d="M44 23l8-8M47 28l8-3M40 19l2-9" stroke="#43a047" strokeWidth="3.2" strokeLinecap="round" />
        </>
      );
    case "cheese":
      return (
        <>
          <path d="M10 42 36 23l18 10-1 14H10Z" fill="#ffd54f" />
          <path d="M10 42 36 23l18 10-25 9Z" fill="#ffe082" />
          <path d="M10 42h43l-1 5H10Z" fill="#f9a825" />
          <circle cx="24" cy="46" r="2" fill="#f9a825" />
          <circle cx="38" cy="44" r="1.8" fill="#f9a825" />
          <circle cx="36" cy="32" r="2" fill="#f9a825" />
        </>
      );
    case "yogurt":
      return (
        <>
          <path d="M20 26h24l-3 24a3 3 0 0 1-3 3H26a3 3 0 0 1-3-3Z" fill="#fff" stroke="#b6c4e6" strokeWidth="1.4" />
          <rect x="17" y="21" width="30" height="6" rx="3" fill="#90caf9" />
          <path d="M22 36h20l-.7 8H22.7Z" fill="#f48fb1" />
          <circle cx="32" cy="40" r="2.4" fill="#fff" />
        </>
      );
    case "fish":
      return (
        <>
          <path d="M10 32c8-11 24-11 32 0-8 11-24 11-32 0Z" fill="#78909c" />
          <path d="M14 33c8 5 20 5 27 0" stroke="#cfd8dc" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M41 32l12-9v18Z" fill="#546e7a" />
          <circle cx="19" cy="30" r="2" fill="#fff" />
          <circle cx="19" cy="30" r="1" fill="#263238" />
        </>
      );
    case "ham":
      return (
        <>
          <rect x="10" y="24" width="44" height="28" rx="5" fill="#fafafa" stroke="#d6dbd8" strokeWidth="1.4" />
          <ellipse cx="25" cy="36" rx="11" ry="7.5" fill="#f4a3b5" />
          <ellipse cx="39" cy="40" rx="11" ry="7.5" fill="#ee8da5" />
          <ellipse cx="30" cy="30.5" rx="10" ry="6" fill="#f8bccb" />
          <path d="M14 28h12" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
        </>
      );
    case "rice":
      return (
        <>
          <path d="M14 37h36c0 10-8 17-18 17s-18-7-18-17Z" fill="#c9825b" />
          <path d="M16 37c1-11 9-16 16-16s15 5 16 16Z" fill="#fff" stroke="#e6e2d6" strokeWidth="1.2" />
          <path d="M26 30l2 1M33 27l2 1M38 33l2 1M24 35l2 1M31 33l2 1" stroke="#d9d4c3" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case "fruits":
      return (
        <>
          <circle cx="32" cy="36" r="17" fill={`url(#${id}o)`} />
          <ellipse cx="25" cy="29" rx="5" ry="3.2" fill="#fff" opacity="0.4" transform="rotate(-35 25 29)" />
          <path d="M32 19c1-5 5-7 9-6-1 5-4 7-9 6Z" fill="#43a047" />
          <path d="M32 19v4" stroke="#2e7d32" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case "dairy":
      return (
        <>
          <path d="M22 24 32 15l10 9v26a3 3 0 0 1-3 3H25a3 3 0 0 1-3-3V24Z" fill="#fff" stroke="#b6d4ee" strokeWidth="1.5" />
          <path d="M22 24h20" stroke="#b6d4ee" strokeWidth="1.5" />
          <rect x="22" y="33" width="20" height="10" fill="#64b5f6" opacity="0.9" />
          <path d="M29 38c0-3 3-4 5-2-1 3-3 4-5 2Z" fill="#fff" />
        </>
      );
    case "eggs":
      return (
        <>
          <path d="M14 38c0 10 8 15 18 15s18-5 18-15H14Z" fill="#d7b98e" />
          <ellipse cx="22" cy="31" rx="8" ry="10.5" fill="#fff" stroke="#ead9bd" strokeWidth="1.2" />
          <ellipse cx="42" cy="31" rx="8" ry="10.5" fill="#fff" stroke="#ead9bd" strokeWidth="1.2" />
          <ellipse cx="32" cy="27" rx="8.5" ry="11.5" fill="#fff3dd" stroke="#e4cfa8" strokeWidth="1.2" />
          <ellipse cx="29" cy="22" rx="2.4" ry="3.6" fill="#fff" opacity="0.8" />
          <path d="M12 39h40" stroke="#b8975f" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case "grains":
      return (
        <>
          <path d="M32 52V20" stroke="#b58a2a" strokeWidth="2.5" strokeLinecap="round" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <ellipse cx="26.5" cy={21 + i * 7} rx="3" ry="5" fill={`url(#${id}g)`} transform={`rotate(-30 26.5 ${21 + i * 7})`} />
              <ellipse cx="37.5" cy={21 + i * 7} rx="3" ry="5" fill={`url(#${id}g)`} transform={`rotate(30 37.5 ${21 + i * 7})`} />
            </g>
          ))}
          <ellipse cx="32" cy="14" rx="3" ry="5.5" fill={`url(#${id}g)`} />
        </>
      );
    case "bakery":
      return (
        <>
          <path d="M14 36c0-9 8-15 18-15s18 6 18 15c0 3-2 5-5 5v7a3 3 0 0 1-3 3H22a3 3 0 0 1-3-3v-7c-3 0-5-2-5-5Z" fill={`url(#${id}b)`} />
          <path d="M25 29l3 6M32 28l3 6M39 29l3 6" stroke="#fff" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case "protein":
      return (
        <>
          <path d="m44 14 5 5" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
          <circle cx="47" cy="12" r="3.2" fill="#fff" />
          <circle cx="51" cy="16" r="3.2" fill="#fff" />
          <path d="M16 38c-4-9 2-19 12-20s17 5 15 13c-1 5-6 7-8 10-3 5-14 5-19-3Z" fill={`url(#${id}m)`} />
          <ellipse cx="25" cy="26" rx="5" ry="3" fill="#fff" opacity="0.3" transform="rotate(-25 25 26)" />
        </>
      );
    case "packaged":
      return (
        <>
          <ellipse cx="32" cy="18" rx="14" ry="4.5" fill="#cfd8dc" />
          <path d="M18 18v28c0 2.5 6.3 4.5 14 4.5S46 48.5 46 46V18c0 2.5-6.3 4.5-14 4.5S18 20.5 18 18Z" fill="#eceff1" stroke="#b0bec5" strokeWidth="1.2" />
          <path d="M18 29v12c0 2.5 6.3 4.5 14 4.5S46 43.5 46 41V29c0 2.5-6.3 4.5-14 4.5S18 31.5 18 29Z" fill="#43a047" />
          <path d="M28 40c0-4 4-6 8-5-1 4-5 6-8 5Z" fill="#fff" opacity="0.9" />
        </>
      );
    case "beverage":
      return (
        <>
          <path d="M20 20h24l-3 30a3 3 0 0 1-3 2.7H26a3 3 0 0 1-3-2.7L20 20Z" fill="#fff" fillOpacity="0.7" stroke="#80cbc4" strokeWidth="1.5" />
          <path d="M21.4 31h21.2l-1.6 19a3 3 0 0 1-3 2.7H26a3 3 0 0 1-3-2.7L21.4 31Z" fill={`url(#${id}o)`} />
          <path d="M38 22 44 10" stroke="#2e7d32" strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case "frozen":
      return (
        <>
          <rect x="16" y="16" width="32" height="32" rx="9" fill="#bbdefb" stroke="#90caf9" strokeWidth="1.5" />
          <g stroke="#fff" strokeWidth="2.4" strokeLinecap="round">
            <path d="M32 21v22M22.5 26.5l19 11M22.5 37.5l19-11" />
          </g>
        </>
      );
    default:
      return (
        <>
          <path d="M16 46C16 28 27 17 47 17c0 20-11 31-27 31" fill={`url(#${id}l)`} />
          <path d="M18 46c6-10 13-17 21-22" stroke="#e8f5e9" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </>
      );
  }
}

/** Rounded illustration tile. Decorative: hidden from assistive tech (the food name is always shown as text). */
function FoodArt({ category, name, kind, size = 48, className }) {
  const id = useId().replace(/:/g, "");
  const resolved = kind || resolveArtKind({ category, name });
  const [from, to] = TILES[resolved] || TILES.other;

  return (
    <svg className={cx("ui-food-art", className)} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false" data-kind={resolved}>
      <defs>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
        <radialGradient id={`${id}r`} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#ff8a73" />
          <stop offset="0.55" stopColor="#e53935" />
          <stop offset="1" stopColor="#a31f1f" />
        </radialGradient>
        <radialGradient id={`${id}o`} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#ffcc80" />
          <stop offset="0.6" stopColor="#fb8c00" />
          <stop offset="1" stopColor="#e65100" />
        </radialGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe082" />
          <stop offset="1" stopColor="#d9a21b" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e8a85a" />
          <stop offset="1" stopColor="#b9722a" />
        </linearGradient>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e57c5a" />
          <stop offset="1" stopColor="#a8442c" />
        </linearGradient>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#81c784" />
          <stop offset="1" stopColor="#2e7d32" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#${id}t)`} />
      <Art kind={resolved} id={id} />
    </svg>
  );
}

export default FoodArt;
