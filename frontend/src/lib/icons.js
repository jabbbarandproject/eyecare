import {
  LuActivity,
  LuBaby,
  LuDroplets,
  LuEye,
  LuMicroscope,
  LuScanEye,
  LuSparkles,
  LuStethoscope,
  LuTrendingUp,
} from "react-icons/lu";

/**
 * Services store an emoji in `icon` (seed data and admin). The storefront
 * shows a matching line icon instead so every icon shares one visual style.
 */
const BY_EMOJI = {
  "👁️": LuEye,
  "👁": LuEye,
  "✨": LuSparkles,
  "🔬": LuMicroscope,
  "🧒": LuBaby,
  "🧿": LuScanEye,
  "💧": LuDroplets,
  "📈": LuTrendingUp,
  "🩺": LuStethoscope,
};

const BY_KEYWORD = [
  [/lasik|laser|refractive/i, LuSparkles],
  [/cataract|surgery/i, LuMicroscope],
  [/child|kid|pediatric/i, LuBaby],
  [/contact|lens/i, LuScanEye],
  [/dry/i, LuDroplets],
  [/glaucoma|pressure/i, LuTrendingUp],
  [/retina|macula|diabet/i, LuActivity],
  [/exam|check|vision/i, LuEye],
];

export function getServiceIcon(service) {
  const fromEmoji = BY_EMOJI[String(service?.icon ?? "").trim()];
  if (fromEmoji) return fromEmoji;
  const name = `${service?.name ?? ""} ${service?.slug ?? ""}`;
  const match = BY_KEYWORD.find(([pattern]) => pattern.test(name));
  return match ? match[1] : LuStethoscope;
}
