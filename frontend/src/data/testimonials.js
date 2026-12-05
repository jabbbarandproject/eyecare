import { LuRotateCcw, LuShieldCheck, LuStethoscope, LuTruck } from "react-icons/lu";

export const TESTIMONIALS = [
  {
    id: "t1",
    quote:
      "I was terrified of the idea of eye surgery, but Dr. Chen and the team at Lumen walked me through every step. I can see the alarm clock across the room now — no glasses, no squinting.",
    name: "Marcus H.",
    context: "Cataract Surgery patient",
    rating: 5,
  },
  {
    id: "t2",
    quote:
      "Booked my daughter's first eye exam online in two minutes. Dr. Moreno was so patient with her — we found out she needed glasses a full year before her school screening would have caught it.",
    name: "Priya S.",
    context: "Parent, Pediatric Eye Care",
    rating: 5,
  },
  {
    id: "t3",
    quote:
      "Ordered prescription glasses online and they arrived exactly as fitted at my exam. The checkout was fast and the frames feel genuinely premium, not like a big-box store.",
    name: "Devon K.",
    context: "Online Shop customer",
    rating: 5,
  },
  {
    id: "t4",
    quote:
      "My dry eye symptoms had been dismissed for years elsewhere. Lumen's dry eye program actually diagnosed the root cause and I finally have relief.",
    name: "Isabelle R.",
    context: "Dry Eye Therapy patient",
    rating: 4,
  },
];

export const TRUST_BADGES = [
  { id: "b1", Icon: LuStethoscope, label: "Board-Certified Ophthalmologists", detail: "15+ years of clinical care" },
  { id: "b2", Icon: LuShieldCheck, label: "2-Year Frame Warranty", detail: "On every pair we sell" },
  { id: "b3", Icon: LuTruck, label: "Free 3–5 Day Delivery", detail: "On qualifying orders" },
  { id: "b4", Icon: LuRotateCcw, label: "30-Day Easy Returns", detail: "No questions asked" },
];
