import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client.js";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set. Check your .env file.");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const img = (seed: string, w = 600, h = 600) =>
  `https://picsum.photos/seed/${seed}/${w}/${h}`;

const slugify = (value: string) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const CATEGORIES = [
  {
    name: "Prescription Glasses",
    slug: "prescription-glasses",
    description: "Rx-ready frames for everyday wear.",
    sortOrder: 1,
  },
  {
    name: "Sunglasses",
    slug: "sunglasses",
    description: "Polarized and UV400 sunglasses.",
    sortOrder: 2,
  },
  {
    name: "Contact Lenses",
    slug: "contact-lenses",
    description: "Daily, monthly, and toric contact lenses.",
    sortOrder: 3,
  },
  {
    name: "Accessories",
    slug: "accessories",
    description: "Cases, cleaning kits, and eyewear care.",
    sortOrder: 4,
  },
];

const PRODUCTS = [
  {
    sku: "FRM-001",
    name: "Harbor Round — Tortoise",
    categorySlug: "prescription-glasses",
    frameShape: "Round",
    gender: "Unisex",
    price: 189,
    popularity: 98,
    rating: 4.8,
    reviewCount: 142,
    material: "Acetate",
    lensType: "Single Vision (Rx-ready)",
    size: "50-21-145mm",
    colorway: "Amber Tortoise",
    description:
      "A timeless round silhouette in warm tortoise acetate. Lightweight hinges and anti-reflective coating make the Harbor Round ideal for all-day desk work and reading.",
    images: [img("harbor-round-1"), img("harbor-round-2"), img("harbor-round-3")],
  },
  {
    sku: "FRM-002",
    name: "Meridian Rectangle — Slate",
    categorySlug: "prescription-glasses",
    frameShape: "Rectangle",
    gender: "Men",
    price: 165,
    popularity: 87,
    rating: 4.6,
    reviewCount: 98,
    material: "Titanium Alloy",
    lensType: "Blue-Light Filtering",
    size: "54-18-140mm",
    colorway: "Matte Slate",
    description:
      "Ultra-light titanium rectangle frame engineered for screen-heavy lifestyles. Includes blue-light filtering lenses to reduce digital eye strain.",
    images: [img("meridian-rect-1"), img("meridian-rect-2"), img("meridian-rect-3")],
  },
  {
    sku: "FRM-003",
    name: "Sorelle Cat-Eye — Blush",
    categorySlug: "prescription-glasses",
    frameShape: "Cat-Eye",
    gender: "Women",
    price: 198,
    popularity: 91,
    rating: 4.9,
    reviewCount: 211,
    material: "Acetate",
    lensType: "Single Vision (Rx-ready)",
    size: "52-17-138mm",
    colorway: "Blush Pink",
    description:
      "A soft cat-eye silhouette with a sculpted brow line, finished in a dusty blush acetate. Flattering on most face shapes, with spring hinges for comfort.",
    images: [img("sorelle-cat-1"), img("sorelle-cat-2"), img("sorelle-cat-3")],
  },
  {
    sku: "FRM-004",
    name: "Camden Square — Graphite",
    categorySlug: "prescription-glasses",
    frameShape: "Square",
    gender: "Men",
    price: 145,
    popularity: 76,
    rating: 4.5,
    reviewCount: 64,
    material: "TR-90 Polymer",
    lensType: "Progressive-ready",
    size: "55-19-148mm",
    colorway: "Graphite Grey",
    description:
      "Durable flex-memory polymer frame built for everyday wear. Progressive-lens compatible with a reinforced bridge for all-day comfort.",
    images: [img("camden-sq-1"), img("camden-sq-2"), img("camden-sq-3")],
  },
  {
    sku: "FRM-005",
    name: "Willow Round — Crystal Clear",
    categorySlug: "prescription-glasses",
    frameShape: "Round",
    gender: "Women",
    price: 159,
    popularity: 69,
    rating: 4.4,
    reviewCount: 57,
    material: "Acetate",
    lensType: "Single Vision (Rx-ready)",
    size: "48-20-140mm",
    colorway: "Crystal Clear",
    description:
      "Minimalist transparent acetate frame with a delicate keyhole bridge. A versatile everyday pair that pairs with any outfit.",
    images: [img("willow-round-1"), img("willow-round-2"), img("willow-round-3")],
  },
  {
    sku: "FRM-006",
    name: "Atlas Aviator — Gunmetal",
    categorySlug: "prescription-glasses",
    frameShape: "Aviator",
    gender: "Men",
    price: 175,
    popularity: 82,
    rating: 4.7,
    reviewCount: 119,
    material: "Stainless Steel",
    lensType: "Single Vision (Rx-ready)",
    size: "58-14-145mm",
    colorway: "Gunmetal",
    description:
      "Classic teardrop aviator reimagined for the optical frame, in brushed gunmetal steel with double bridge detailing.",
    images: [img("atlas-aviator-1"), img("atlas-aviator-2"), img("atlas-aviator-3")],
  },
  {
    sku: "SUN-001",
    name: "Coastline Aviator Sun — Gold/Green",
    categorySlug: "sunglasses",
    frameShape: "Aviator",
    gender: "Unisex",
    price: 139,
    popularity: 95,
    rating: 4.8,
    reviewCount: 173,
    material: "Stainless Steel",
    lensType: "Polarized UV400",
    size: "58-14-140mm",
    colorway: "Gold / G-15 Green",
    description:
      "The original pilot shape, finished in polished gold with polarized green lenses that cut glare without distorting color.",
    images: [img("coastline-sun-1"), img("coastline-sun-2"), img("coastline-sun-3")],
  },
  {
    sku: "SUN-002",
    name: "Riviera Cat-Eye Sun — Tortoise",
    categorySlug: "sunglasses",
    frameShape: "Cat-Eye",
    gender: "Women",
    price: 149,
    popularity: 88,
    rating: 4.7,
    reviewCount: 134,
    material: "Acetate",
    lensType: "Polarized UV400 Gradient",
    size: "54-16-140mm",
    colorway: "Honey Tortoise",
    description:
      "Glamorous oversized cat-eye sunglasses with a gradient polarized lens — full UV400 protection with unmistakable vacation energy.",
    images: [img("riviera-sun-1"), img("riviera-sun-2"), img("riviera-sun-3")],
  },
  {
    sku: "SUN-003",
    name: "Dune Square Sun — Matte Black",
    categorySlug: "sunglasses",
    frameShape: "Square",
    gender: "Men",
    price: 129,
    popularity: 79,
    rating: 4.5,
    reviewCount: 88,
    material: "TR-90 Polymer",
    lensType: "Polarized UV400",
    size: "56-18-145mm",
    colorway: "Matte Black",
    description:
      "Bold square sunglasses in a feather-light polymer build. Polarized smoke lenses handle everything from beach days to city driving.",
    images: [img("dune-sun-1"), img("dune-sun-2"), img("dune-sun-3")],
  },
  {
    sku: "SUN-004",
    name: "Horizon Round Sun — Rose Gold",
    categorySlug: "sunglasses",
    frameShape: "Round",
    gender: "Women",
    price: 119,
    popularity: 84,
    rating: 4.6,
    reviewCount: 102,
    material: "Metal Alloy",
    lensType: "UV400 Mirrored",
    size: "50-21-145mm",
    colorway: "Rose Gold / Pink Mirror",
    description:
      "Dreamy round sunglasses in rose gold with mirrored pink lenses — festival-ready with genuine UV400 protection underneath the shine.",
    images: [img("horizon-sun-1"), img("horizon-sun-2"), img("horizon-sun-3")],
  },
  {
    sku: "SUN-005",
    name: "Expedition Wrap Sun — Carbon",
    categorySlug: "sunglasses",
    frameShape: "Rectangle",
    gender: "Unisex",
    price: 159,
    popularity: 72,
    rating: 4.4,
    reviewCount: 61,
    material: "Nylon Composite",
    lensType: "Polarized UV400 Wrap",
    size: "60-16-130mm",
    colorway: "Carbon Black",
    description:
      "High-wrap sport sunglasses designed for running, cycling, and high-glare conditions. Rubberized grip and ventilated polarized lenses.",
    images: [img("expedition-sun-1"), img("expedition-sun-2"), img("expedition-sun-3")],
  },
  {
    sku: "CL-001",
    name: "ClearDay Daily Lenses (30-pack)",
    categorySlug: "contact-lenses",
    frameShape: "N/A",
    gender: "Unisex",
    price: 34,
    popularity: 90,
    rating: 4.7,
    reviewCount: 256,
    material: "Silicone Hydrogel",
    lensType: "Daily Disposable",
    size: "8.6mm BC / 14.2mm DIA",
    colorway: "Clear",
    description:
      "Ultra-breathable daily disposable lenses for all-day comfort. No cleaning required — just wear and toss. 30 lenses per box.",
    images: [img("cleardsay-1"), img("cleardsay-2")],
  },
  {
    sku: "CL-002",
    name: "FlexMoist Monthly Lenses (6-pack)",
    categorySlug: "contact-lenses",
    frameShape: "N/A",
    gender: "Unisex",
    price: 48,
    popularity: 71,
    rating: 4.5,
    reviewCount: 143,
    material: "Hydrogel",
    lensType: "Monthly Disposable",
    size: "8.7mm BC / 14.0mm DIA",
    colorway: "Clear",
    description:
      "A moisture-rich monthly lens with a smooth edge design, built for long wear-time comfort and consistently sharp vision.",
    images: [img("flexmoist-1"), img("flexmoist-2")],
  },
  {
    sku: "CL-003",
    name: "ToricFit Astigmatism Lenses (30-pack)",
    categorySlug: "contact-lenses",
    frameShape: "N/A",
    gender: "Unisex",
    price: 52,
    popularity: 58,
    rating: 4.6,
    reviewCount: 77,
    material: "Silicone Hydrogel",
    lensType: "Daily Toric (Astigmatism)",
    size: "8.6mm BC / 14.5mm DIA",
    colorway: "Clear",
    description:
      "Specially stabilized toric lenses that stay precisely oriented for astigmatism correction, in a comfortable daily disposable format.",
    images: [img("toricfit-1"), img("toricfit-2")],
  },
  {
    sku: "ACC-001",
    name: "Lumen Lens Cleaning Kit",
    categorySlug: "accessories",
    frameShape: "N/A",
    gender: "Unisex",
    price: 19,
    popularity: 65,
    rating: 4.8,
    reviewCount: 94,
    material: "Microfiber + Alcohol-free Spray",
    lensType: "N/A",
    size: "60ml spray + 2 cloths",
    colorway: "Navy",
    description:
      "Streak-free lens spray paired with two premium microfiber cloths — gentle on anti-reflective and blue-light coatings.",
    images: [img("cleaning-kit-1"), img("cleaning-kit-2")],
  },
  {
    sku: "ACC-002",
    name: "Hardshell Frame Case",
    categorySlug: "accessories",
    frameShape: "N/A",
    gender: "Unisex",
    price: 24,
    popularity: 60,
    rating: 4.6,
    reviewCount: 51,
    material: "EVA Shell + Velvet Interior",
    lensType: "N/A",
    size: "16.5 x 6.5 x 5.5cm",
    colorway: "Teal",
    description:
      "Crush-resistant hardshell case with a velvet-lined interior to keep your frames scratch-free on the go.",
    images: [img("frame-case-1"), img("frame-case-2")],
  },
];

const SERVICES = [
  {
    name: "Comprehensive Eye Exam",
    icon: "👁️",
    shortBlurb: "Full vision and eye-health assessment using advanced diagnostic imaging.",
    description:
      "Our comprehensive eye exam covers visual acuity, refraction, eye pressure (glaucoma screening), retinal imaging, and a full health check of the front and back of the eye. Recommended annually for all ages.",
    duration: "45 min",
    priceFrom: 89,
  },
  {
    name: "LASIK Consultation",
    icon: "✨",
    shortBlurb: "Find out if laser vision correction is right for you with a personalized consult.",
    description:
      "Meet with a fellowship-trained refractive surgeon to review your corneal mapping, prescription stability, and candidacy for LASIK, PRK, or implantable lens alternatives.",
    duration: "60 min",
    priceFrom: 150,
  },
  {
    name: "Cataract Care & Surgery",
    icon: "🔬",
    shortBlurb: "Advanced lens-replacement surgery with premium intraocular lens options.",
    description:
      "From early-stage monitoring to same-day cataract surgery with standard, multifocal, or toric intraocular lenses, our cataract program restores clear, vibrant vision with minimal downtime.",
    duration: "Consult: 45 min",
    priceFrom: 175,
  },
  {
    name: "Pediatric Eye Care",
    icon: "🧒",
    shortBlurb: "Gentle, kid-friendly vision screening and treatment for children of all ages.",
    description:
      "Specialized exams for amblyopia, strabismus, and developmental vision concerns, delivered in a calm, child-friendly environment by our pediatric ophthalmology team.",
    duration: "30 min",
    priceFrom: 75,
  },
  {
    name: "Contact Lens Fitting",
    icon: "🧿",
    shortBlurb: "Custom fitting for daily, monthly, toric, or specialty contact lenses.",
    description:
      "We measure corneal curvature and tear-film health to fit you with the most comfortable lens type for your lifestyle — including options for astigmatism and dry eyes.",
    duration: "40 min",
    priceFrom: 65,
  },
  {
    name: "Dry Eye Therapy",
    icon: "💧",
    shortBlurb: "Targeted treatment plans for chronic dry eye and ocular surface disease.",
    description:
      "Using in-office diagnostics and therapies such as thermal pulsation and prescription drops, we build a long-term plan to relieve dry-eye symptoms and protect your cornea.",
    duration: "35 min",
    priceFrom: 95,
  },
  {
    name: "Glaucoma Management",
    icon: "📈",
    shortBlurb: "Ongoing monitoring and treatment to protect your optic nerve and vision.",
    description:
      "Routine visual field testing, optical coherence tomography, and medication management to detect and slow glaucoma progression before it affects your sight.",
    duration: "45 min",
    priceFrom: 110,
  },
  {
    name: "Retina & Macula Care",
    icon: "🩺",
    shortBlurb: "Specialist diagnosis and treatment for retinal and macular conditions.",
    description:
      "Our retina specialists diagnose and manage conditions such as macular degeneration, diabetic retinopathy, and retinal tears using the latest imaging and treatment protocols.",
    duration: "50 min",
    priceFrom: 160,
  },
];

const DOCTORS = [
  {
    name: "Dr. Amara Chen, MD",
    title: "Lead Ophthalmologist & Surgical Director",
    specialties: ["Cataract Surgery", "LASIK", "General Ophthalmology"],
    credentials:
      "MD, Johns Hopkins School of Medicine · Board-Certified, American Board of Ophthalmology · 16 years in practice",
    bio: "Dr. Chen has performed over 8,000 cataract and refractive procedures and leads Lumen's surgical program. She trained at Johns Hopkins and completed her refractive surgery fellowship at the Wilmer Eye Institute.",
    photoUrl: img("doctor-chen", 400, 480),
  },
  {
    name: "Dr. Rohan Patel, MD",
    title: "Retina & Macular Specialist",
    specialties: ["Retina Care", "Diabetic Eye Disease", "Macular Degeneration"],
    credentials:
      "MD, University of Michigan · Fellowship in Vitreoretinal Surgery, Bascom Palmer Eye Institute · 11 years in practice",
    bio: "Dr. Patel focuses on preserving sight for patients with complex retinal conditions, combining advanced imaging with a calm, patient-first approach to long-term care.",
    photoUrl: img("doctor-patel", 400, 480),
  },
  {
    name: "Dr. Elena Moreno, OD",
    title: "Pediatric & Family Optometrist",
    specialties: ["Pediatric Eye Care", "Contact Lens Fitting", "Vision Therapy"],
    credentials:
      "OD, New England College of Optometry · Residency in Pediatric Optometry · 9 years in practice",
    bio: "Dr. Moreno brings a warm, kid-friendly approach to every exam, helping families navigate everything from first vision screenings to specialty contact lens fittings.",
    photoUrl: img("doctor-moreno", 400, 480),
  },
];

async function seed() {
  console.log("🌱 Seeding Lumen Eye Care database...");

  const passwordHash = await bcrypt.hash("Admin@12345", 12);
  const staffHash = await bcrypt.hash("Staff@12345", 12);
  const customerHash = await bcrypt.hash("Customer@12345", 12);

  await prisma.user.upsert({
    where: { email: "admin@lumeneyecare.test" },
    create: {
      firstName: "Amara",
      lastName: "Chen",
      email: "admin@lumeneyecare.test",
      passwordHash,
      role: "ADMIN",
    },
    update: { role: "ADMIN", isActive: true, passwordHash },
  });

  await prisma.user.upsert({
    where: { email: "staff@lumeneyecare.test" },
    create: {
      firstName: "Rohan",
      lastName: "Patel",
      email: "staff@lumeneyecare.test",
      passwordHash: staffHash,
      role: "STAFF",
    },
    update: { role: "STAFF", isActive: true, passwordHash: staffHash },
  });

  await prisma.user.upsert({
    where: { email: "customer@example.com" },
    create: {
      firstName: "Demo",
      lastName: "Customer",
      email: "customer@example.com",
      passwordHash: customerHash,
      role: "CUSTOMER",
    },
    update: { role: "CUSTOMER", isActive: true, passwordHash: customerHash },
  });

  const categoryBySlug = new Map<string, string>();

  for (const category of CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { slug: category.slug },
      create: {
        name: category.name,
        slug: category.slug,
        description: category.description,
        sortOrder: category.sortOrder,
        isActive: true,
      },
      update: {
        name: category.name,
        description: category.description,
        sortOrder: category.sortOrder,
        isActive: true,
      },
    });
    categoryBySlug.set(record.slug, record.id);
  }

  for (const product of PRODUCTS) {
    const categoryId = categoryBySlug.get(product.categorySlug);
    if (!categoryId) throw new Error(`Missing category: ${product.categorySlug}`);

    const slug = slugify(product.name);

    await prisma.product.upsert({
      where: { sku: product.sku },
      create: {
        sku: product.sku,
        name: product.name,
        slug,
        description: product.description,
        categoryId,
        price: product.price,
        frameShape: product.frameShape,
        gender: product.gender,
        material: product.material,
        lensType: product.lensType,
        size: product.size,
        colorway: product.colorway,
        stock: 50,
        popularity: product.popularity,
        ratingAvg: product.rating,
        ratingCount: product.reviewCount,
        isFeatured: product.popularity >= 82,
        status: "ACTIVE",
        images: {
          create: product.images.map((url, index) => ({
            url,
            alt: product.name,
            sortOrder: index,
          })),
        },
      },
      update: {
        name: product.name,
        slug,
        description: product.description,
        categoryId,
        price: product.price,
        frameShape: product.frameShape,
        gender: product.gender,
        material: product.material,
        lensType: product.lensType,
        size: product.size,
        colorway: product.colorway,
        popularity: product.popularity,
        ratingAvg: product.rating,
        ratingCount: product.reviewCount,
        isFeatured: product.popularity >= 82,
        status: "ACTIVE",
        images: {
          deleteMany: {},
          create: product.images.map((url, index) => ({
            url,
            alt: product.name,
            sortOrder: index,
          })),
        },
      },
    });
  }

  for (const [index, service] of SERVICES.entries()) {
    await prisma.service.upsert({
      where: { slug: slugify(service.name) },
      create: {
        ...service,
        slug: slugify(service.name),
        sortOrder: index,
        isActive: true,
      },
      update: {
        ...service,
        sortOrder: index,
        isActive: true,
      },
    });
  }

  for (const [index, doctor] of DOCTORS.entries()) {
    await prisma.doctor.upsert({
      where: { slug: slugify(doctor.name) },
      create: {
        ...doctor,
        slug: slugify(doctor.name),
        sortOrder: index,
        isActive: true,
        isBookable: true,
      },
      update: {
        ...doctor,
        sortOrder: index,
        isActive: true,
        isBookable: true,
      },
    });
  }

  for (const promo of [
    {
      code: "EYECARE10",
      description: "10% off your order",
      type: "PERCENTAGE" as const,
      value: 10,
    },
    {
      code: "LUMEN20",
      description: "20% off your order",
      type: "PERCENTAGE" as const,
      value: 20,
    },
  ]) {
    await prisma.promoCode.upsert({
      where: { code: promo.code },
      create: { ...promo, isActive: true },
      update: { ...promo, isActive: true },
    });
  }

  const settings: Record<string, unknown> = {
    store: {
      name: "Lumen Eye Care",
      email: "hello@lumeneyecare.example",
      phone: "(888) 555-1234",
      address: "128 Harbor View Avenue, Suite 300, Seacliff, CA 94920",
      hours: "Mon–Fri: 8am – 6pm · Sat: 9am – 3pm · Sun: Closed",
    },
    shipping: {
      freeThreshold: 150,
      fee: 9.95,
    },
    tax: {
      percent: 0,
    },
    social: {
      instagram: "",
      facebook: "",
      linkedin: "",
    },
    payment: {
      cardEnabled: true,
      codEnabled: true,
    },
  };

  for (const [key, value] of Object.entries(settings)) {
    await prisma.setting.upsert({
      where: { key },
      create: { key, value: value as object },
      update: { value: value as object },
    });
  }

  console.log("✅ Seed complete.");
  console.log("   Admin:    admin@lumeneyecare.test / Admin@12345");
  console.log("   Staff:    staff@lumeneyecare.test / Staff@12345");
  console.log("   Customer: customer@example.com / Customer@12345");
}

seed()
  .catch((error) => {
    console.error("❌ Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
