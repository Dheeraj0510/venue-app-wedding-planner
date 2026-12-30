const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const { z } = require("zod");
const connectToDatabase = require("./config/db");
const User = require("./models/User");
const Category = require("./models/Category");
const Venue = require("./models/Venue");
const Hall = require("./models/Hall");
const EventType = require("./models/EventType");
const DEFAULT_EVENT_TYPES = require("./data/defaultEventTypes");

const DEFAULT_CATEGORIES = [
  { name: "Marriage Hall", slug: "marriage-hall", icon: "Building2", active: true },
  { name: "Banquet Hall", slug: "banquet-hall", icon: "Sparkles", active: true },
  { name: "Wedding Lawn", slug: "wedding-lawn", icon: "Trees", active: true },
  { name: "Resort", slug: "resort", icon: "Palmtree", active: true },
  { name: "Farmhouse", slug: "farmhouse", icon: "Home", active: true }
];

const demoEnvSchema = z.object({
  DEMO_OWNER_NAME: z.string().trim().min(1),
  DEMO_OWNER_EMAIL: z.string().email().transform((email) => email.toLowerCase()),
  DEMO_OWNER_PASSWORD: z
    .string()
    .min(8)
    .refine((password) => Buffer.byteLength(password, "utf8") <= 72)
});

const DEMO_VENUES = [
  {
    name: "Sahyadri Mandap & Gardens",
    slug: "sahyadri-mandap-gardens-pune",
    category: "marriage-hall",
    suitableEvents: ["wedding", "reception", "engagement", "banquet"],
    description:
      "A serene teak-pillared marriage hall nestled in Kothrud with shaded mango trees and classic Maharashtrian hospitality.",
    address: "28 Paud Road, Near Karve Statue, Kothrud",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411038",
    coordinates: [73.8077, 18.5074],
    maxCapacity: 600,
    amenities: ["Valet Parking", "Bridal Suite", "Power Backup", "In-house Catering", "Wheelchair Accessible"],
    indoorOutdoor: "both",
    isFeatured: true,
    ratingAvg: 4.8,
    media: [
      {
        url: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80",
        publicId: "demo-kothrud-1",
        type: "image",
        isCover: true
      },
      {
        url: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1200&q=80",
        publicId: "demo-kothrud-2",
        type: "image",
        isCover: false
      }
    ],
    packages: [
      {
        name: "Traditional Wedding Feast",
        price: 1200,
        priceType: "per_plate",
        inclusions: ["Welcome drink", "Maharashtrian thali", "Stage lighting"]
      }
    ],
    terms: "Acoustic music permitted until 10:00 PM. Outside florists welcome with prior clearance.",
    cancellationPolicy: "75% refund 45 days prior; 50% refund 21 days prior.",
    halls: [
      { name: "Sahyadri Sabha Hall", type: "hall", capacity: 450, price: 85000, isAC: true },
      { name: "Champa Courtyard", type: "lawn", capacity: 250, price: 55000, isAC: false }
    ]
  },
  {
    name: "Baner Crest Velvet Banquet",
    slug: "baner-crest-velvet-banquet-pune",
    category: "banquet-hall",
    suitableEvents: ["wedding", "reception", "party", "birthday", "banquet"],
    description:
      "Glass-walled contemporary ballroom in Baner designed for candlelit sangeet nights and modern receptions.",
    address: "112 High Street, Baner Road, Baner",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411045",
    coordinates: [73.7868, 18.559],
    maxCapacity: 500,
    amenities: ["Valet Parking", "Bridal Suite", "DJ & Sound System", "Alcohol Permitted", "CCTV & Security"],
    indoorOutdoor: "indoor",
    isFeatured: true,
    ratingAvg: 4.7,
    media: [
      {
        url: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80",
        publicId: "demo-baner-1",
        type: "image",
        isCover: true
      },
      {
        url: "https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=1200&q=80",
        publicId: "demo-baner-2",
        type: "image",
        isCover: false
      }
    ],
    packages: [
      {
        name: "Sangeet & Cocktail Evening",
        price: 1850,
        priceType: "per_plate",
        inclusions: ["Valet service", "Live chaat counter", "DJ truss"]
      }
    ],
    terms: "Indoor sound permitted until 11:30 PM. Corkage applies on outside liquor.",
    cancellationPolicy: "Date reschedule allowed once up to 30 days before event.",
    halls: [
      { name: "Crest Grand Ballroom", type: "banquet", capacity: 500, price: 145000, isAC: true }
    ]
  },
  {
    name: "Hinjewadi Emerald Greens",
    slug: "hinjewadi-emerald-greens-pune",
    category: "wedding-lawn",
    suitableEvents: ["wedding", "engagement", "birthday", "party", "baby-shower", "photo-shoot"],
    description:
      "Expansive manicured lawns in Hinjewadi Phase 1 framed by bougainvillea pergolas for starlit pheras.",
    address: "Plot 9, Marunji Link Road, Hinjewadi",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411057",
    coordinates: [73.7389, 18.5913],
    maxCapacity: 1200,
    amenities: ["Valet Parking", "Power Backup", "Outside Catering Allowed", "Decor Allowed"],
    indoorOutdoor: "outdoor",
    isFeatured: false,
    ratingAvg: 4.5,
    media: [
      {
        url: "https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=1200&q=80",
        publicId: "demo-hinjewadi-1",
        type: "image",
        isCover: true
      }
    ],
    packages: [],
    terms: "Generator backup included for 8 hours. Open-air sound curfew at 10:00 PM.",
    cancellationPolicy: "50% advance refundable up to 60 days prior.",
    halls: [
      { name: "West Meadow Lawn", type: "lawn", capacity: 1200, price: 110000, isAC: false },
      { name: "Pavilion Hall", type: "hall", capacity: 300, price: 65000, isAC: true }
    ]
  },
  {
    name: "Hadapsar Heritage Courtyard",
    slug: "hadapsar-heritage-courtyard-pune",
    category: "marriage-hall",
    suitableEvents: ["wedding", "reception", "engagement", "baby-shower"],
    description:
      "Warm stone arches and spacious dining halls in Hadapsar tailored for multi-generational family weddings.",
    address: "45 Magarpatta Main Road, Hadapsar",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411028",
    coordinates: [73.926, 18.5089],
    maxCapacity: 750,
    amenities: ["Valet Parking", "Power Backup", "In-house Catering", "Guest Rooms", "Wheelchair Accessible"],
    indoorOutdoor: "both",
    isFeatured: false,
    ratingAvg: 4.4,
    media: [
      {
        url: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1200&q=80",
        publicId: "demo-hadapsar-1",
        type: "image",
        isCover: true
      }
    ],
    packages: [],
    terms: "Includes 6 bridal and family changing rooms. Vegetarian & Jain kitchen options.",
    cancellationPolicy: "Non-refundable within 15 days of wedding date.",
    halls: [
      { name: "Deccan Darbar Hall", type: "hall", capacity: 650, price: 75000, isAC: true },
      { name: "Tulsi Courtyard", type: "lawn", capacity: 350, price: 45000, isAC: false }
    ]
  },
  {
    name: "Wagholi Golden Meadows",
    slug: "wagholi-golden-meadows-pune",
    category: "wedding-lawn",
    suitableEvents: ["wedding", "engagement", "birthday", "party"],
    description:
      "Breezy eastern Pune celebration estate featuring wide bridal entryways, water fountains, and open-sky mandap decks.",
    address: "Kesnand Phata, Nagar Road, Wagholi",
    city: "Pune",
    state: "Maharashtra",
    pincode: "412207",
    coordinates: [73.9787, 18.5808],
    maxCapacity: 1500,
    amenities: ["Valet Parking", "Outside Catering Allowed", "Decor Allowed", "Power Backup"],
    indoorOutdoor: "outdoor",
    isFeatured: false,
    ratingAvg: 4.3,
    media: [
      {
        url: "https://images.unsplash.com/photo-1478146896981-b80fe463b330?auto=format&fit=crop&w=1200&q=80",
        publicId: "demo-wagholi-1",
        type: "image",
        isCover: true
      }
    ],
    packages: [],
    terms: "Firecrackers restricted to designated lawn zone. Security deposit required.",
    cancellationPolicy: "40% refund up to 30 days prior.",
    halls: [
      { name: "Surya Celebration Lawn", type: "lawn", capacity: 1500, price: 95000, isAC: false }
    ]
  },
  {
    name: "Kharadi Riverside Manor",
    slug: "kharadi-riverside-manor-pune",
    category: "banquet-hall",
    suitableEvents: ["meeting", "conference", "party", "reception", "banquet"],
    description:
      "Refined riverside banquet venue in Kharadi with crystal chandeliers, acoustic paneling, and boutique guest suites.",
    address: "Riverfront Boulevard, EON Free Zone Road, Kharadi",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411014",
    coordinates: [73.9417, 18.5514],
    maxCapacity: 420,
    amenities: ["Valet Parking", "Bridal Suite", "In-house Catering", "Guest Rooms", "DJ & Sound System", "CCTV & Security"],
    indoorOutdoor: "indoor",
    isFeatured: true,
    ratingAvg: 4.8,
    media: [
      {
        url: "https://images.unsplash.com/photo-1549488344-1f9b8d2bd1f3?auto=format&fit=crop&w=1200&q=80",
        publicId: "demo-kharadi-1",
        type: "image",
        isCover: true
      }
    ],
    packages: [
      {
        name: "Riverside Signature Reception",
        price: 2100,
        priceType: "per_plate",
        inclusions: ["7-course buffet", "2 bridal suites", "Floral stage"]
      }
    ],
    terms: "Exclusive in-house catering. Alcohol service allowed with valid permit.",
    cancellationPolicy: "Full credit note for alternate date within 6 months.",
    halls: [
      { name: "Mula Banquet Hall", type: "banquet", capacity: 420, price: 165000, isAC: true }
    ]
  },
  {
    name: "Pimpri Rajwada Palace Hall",
    slug: "pimpri-rajwada-palace-hall-pune",
    category: "marriage-hall",
    suitableEvents: ["wedding", "reception", "banquet", "meeting"],
    description:
      "Classic grand marriage hall in Pimpri offering seamless highway access, ample parking, and twin dining halls.",
    address: "Old Mumbai-Pune Highway, Near Empire Estate, Pimpri",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411018",
    coordinates: [73.7997, 18.6298],
    maxCapacity: 800,
    amenities: ["Valet Parking", "Power Backup", "Wheelchair Accessible", "In-house Catering"],
    indoorOutdoor: "indoor",
    isFeatured: false,
    ratingAvg: 4.4,
    media: [
      {
        url: "https://images.unsplash.com/photo-1587271407850-8d438ca9fdf2?auto=format&fit=crop&w=1200&q=80",
        publicId: "demo-pimpri-1",
        type: "image",
        isCover: true
      }
    ],
    packages: [],
    terms: "Morning and evening slots available. Decor must avoid nails on teak woodwork.",
    cancellationPolicy: "50% refund 30 days prior.",
    halls: [
      { name: "Rajwada Main Hall", type: "hall", capacity: 800, price: 70000, isAC: true },
      { name: "Peshwa Dining Hall", type: "banquet", capacity: 350, price: 48000, isAC: true }
    ]
  },
  {
    name: "Sinhagad Foothills Farmhouse",
    slug: "sinhagad-foothills-farmhouse-pune",
    category: "farmhouse",
    suitableEvents: ["birthday", "baby-shower", "party", "engagement", "photo-shoot"],
    description:
      "Intimate hillside farmhouse off Sinhagad Road surrounded by Sahyadri views for haldi mornings and sunset weddings.",
    address: "Khadakwasla Dam Road, Sinhagad Road",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411041",
    coordinates: [73.8226, 18.4727],
    maxCapacity: 220,
    amenities: ["Poolside", "Bridal Suite", "Outside Catering Allowed", "Decor Allowed", "Guest Rooms"],
    indoorOutdoor: "both",
    isFeatured: false,
    ratingAvg: 4.9,
    media: [
      {
        url: "https://images.unsplash.com/photo-1510076857177-7470076d4098?auto=format&fit=crop&w=1200&q=80",
        publicId: "demo-sinhagad-1",
        type: "image",
        isCover: true
      }
    ],
    packages: [],
    terms: "Ideal for boutique 2-day celebrations. Quiet hours after 10:30 PM.",
    cancellationPolicy: "60% refund 45 days before check-in.",
    halls: [
      { name: "Lakeview Poolside Lawn", type: "lawn", capacity: 220, price: 88000, isAC: false }
    ]
  },
  {
    name: "Lonavala Mist Valley Resort",
    slug: "lonavala-mist-valley-resort-lonavala",
    category: "resort",
    suitableEvents: ["wedding", "reception", "conference", "meeting", "banquet"],
    description:
      "Misty mountain destination wedding resort in Lonavala with 48 cottages, cliffside mandap lawn, and indoor ballroom.",
    address: "Tungarli Lake Road, Lonavala",
    city: "Lonavala",
    state: "Maharashtra",
    pincode: "410401",
    coordinates: [73.4062, 18.7557],
    maxCapacity: 450,
    amenities: ["Poolside", "Guest Rooms", "Bridal Suite", "Valet Parking", "Alcohol Permitted", "In-house Catering"],
    indoorOutdoor: "both",
    isFeatured: true,
    ratingAvg: 4.9,
    media: [
      {
        url: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80",
        publicId: "demo-lonavala-1",
        type: "image",
        isCover: true
      }
    ],
    packages: [
      {
        name: "2-Night Destination Buyout",
        price: 350000,
        priceType: "per_event",
        inclusions: ["Cliffside mandap lawn", "Poolside haldi deck", "Complimentary bridal villa"]
      }
    ],
    terms: "Minimum 30 room-nights required on peak winter weekends.",
    cancellationPolicy: "50% deposit refundable up to 90 days prior.",
    halls: [
      { name: "Sahyadri Cliff Lawn", type: "lawn", capacity: 450, price: 240000, isAC: false },
      { name: "Mist Glass Ballroom", type: "banquet", capacity: 250, price: 180000, isAC: true }
    ]
  },
  {
    name: "Juhu Seafront Pavilion",
    slug: "juhu-seafront-pavilion-mumbai",
    category: "resort",
    suitableEvents: ["event", "wedding", "reception", "party", "photo-shoot", "engagement"],
    description:
      "Coastal luxury wedding pavilion in Juhu offering Arabian Sea breezes, palm-lined lawns, and opulent indoor salons.",
    address: "Juhu Tara Road, Juhu",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400049",
    coordinates: [72.8265, 19.0988],
    maxCapacity: 650,
    amenities: ["Valet Parking", "Bridal Suite", "Alcohol Permitted", "In-house Catering", "CCTV & Security", "Poolside"],
    indoorOutdoor: "both",
    isFeatured: true,
    ratingAvg: 4.8,
    media: [
      {
        url: "https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=1200&q=80",
        publicId: "demo-mumbai-juhu-1",
        type: "image",
        isCover: true
      }
    ],
    packages: [
      {
        name: "Seafront Grand Gala",
        price: 3200,
        priceType: "per_plate",
        inclusions: ["Coastal gourmet menu", "Valet", "Dedicated concierge"]
      }
    ],
    terms: "Valet mandatory for events above 150 guests. Sound curfew at 10:00 PM outdoors.",
    cancellationPolicy: "Advance non-refundable within 45 days.",
    halls: [
      { name: "Arabian Sea Lawn", type: "lawn", capacity: 650, price: 320000, isAC: false },
      { name: "Coral Salon", type: "banquet", capacity: 320, price: 220000, isAC: true }
    ]
  },
  {
    name: "Powai Lakeside Grandeur",
    slug: "powai-lakeside-grandeur-mumbai",
    category: "banquet-hall",
    suitableEvents: ["conference", "meeting", "banquet", "birthday", "party"],
    description:
      "Upscale lakeside banquet hall in Powai featuring soaring ceilings, warm brass sconces, and seamless metro connectivity.",
    address: "Central Avenue, Hiranandani Gardens, Powai",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400076",
    coordinates: [72.9051, 19.1176],
    maxCapacity: 550,
    amenities: ["Valet Parking", "Bridal Suite", "DJ & Sound System", "Power Backup", "Wheelchair Accessible"],
    indoorOutdoor: "indoor",
    isFeatured: false,
    ratingAvg: 4.6,
    media: [
      {
        url: "https://images.unsplash.com/photo-1469371670807-013ccf25f16a?auto=format&fit=crop&w=1200&q=80",
        publicId: "demo-mumbai-powai-1",
        type: "image",
        isCover: true
      }
    ],
    packages: [],
    terms: "Empaneled decorators only. Setup access starts 6 hours prior.",
    cancellationPolicy: "Date change allowed once with 30 days notice.",
    halls: [
      { name: "Powai Imperial Hall", type: "banquet", capacity: 550, price: 210000, isAC: true }
    ]
  },
  {
    name: "Nashik Vineyard Estate",
    slug: "nashik-vineyard-estate-nashik",
    category: "farmhouse",
    suitableEvents: ["photo-shoot", "engagement", "wedding", "baby-shower", "birthday"],
    description:
      "Sun-drenched vineyard wedding estate on Gangapur Road in Nashik, perfect for intimate twilight ceremonies among the vines.",
    address: "Gangapur-Savargaon Road, Gangapur",
    city: "Nashik",
    state: "Maharashtra",
    pincode: "422013",
    coordinates: [73.7603, 20.0063],
    maxCapacity: 320,
    amenities: ["Guest Rooms", "Alcohol Permitted", "Poolside", "Decor Allowed", "Outside Catering Allowed"],
    indoorOutdoor: "outdoor",
    isFeatured: true,
    ratingAvg: 4.9,
    media: [
      {
        url: "https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?auto=format&fit=crop&w=1200&q=80",
        publicId: "demo-nashik-1",
        type: "image",
        isCover: true
      }
    ],
    packages: [],
    terms: "Vineyard photography included. No confetti cannons near grape rows.",
    cancellationPolicy: "70% refund 45 days prior.",
    halls: [
      { name: "Vineyard Amphitheatre Lawn", type: "lawn", capacity: 320, price: 125000, isAC: false }
    ]
  }
];

async function seedDemo() {
  const config = demoEnvSchema.safeParse(process.env);
  if (!config.success) {
    throw new Error(
      "Set DEMO_OWNER_NAME, a valid DEMO_OWNER_EMAIL, and DEMO_OWNER_PASSWORD (8-72 bytes) in api/.env."
    );
  }

  await connectToDatabase();

  for (const eventType of DEFAULT_EVENT_TYPES) {
    await EventType.updateOne(
      { slug: eventType.slug },
      { $setOnInsert: { ...eventType, active: true } },
      { upsert: true }
    );
  }

  for (const cat of DEFAULT_CATEGORIES) {
    await Category.updateOne({ slug: cat.slug }, { $set: cat }, { upsert: true });
  }

  const { DEMO_OWNER_NAME, DEMO_OWNER_EMAIL, DEMO_OWNER_PASSWORD } = config.data;
  const passwordHash = await bcrypt.hash(DEMO_OWNER_PASSWORD, 12);

  let owner = await User.findOne({ email: DEMO_OWNER_EMAIL });
  if (!owner) {
    owner = await User.create({
      name: DEMO_OWNER_NAME,
      email: DEMO_OWNER_EMAIL,
      passwordHash,
      role: "owner",
      isVerified: true
    });
  } else {
    if (owner.role !== "owner") {
      throw new Error("DEMO_OWNER_EMAIL already belongs to a non-owner account.");
    }
    owner.isVerified = true;
    await owner.save();
  }

  for (const item of DEMO_VENUES) {
    const { halls, coordinates, ...venueFields } = item;
    const prices = [
      ...halls.map((h) => h.price),
      ...(venueFields.packages || []).map((p) => p.price)
    ];
    const priceMin = prices.length > 0 ? Math.min(...prices) : undefined;

    const venue = await Venue.findOneAndUpdate(
      { slug: venueFields.slug },
      {
        $set: {
          ...venueFields,
          owner: owner._id,
          location: { type: "Point", coordinates },
          status: "approved",
          rejectionReason: undefined,
          priceMin
        }
      },
      { returnDocument: "after", upsert: true }
    );

    // Replace halls for this seeded demo venue cleanly so re-running stays idempotent.
    await Hall.deleteMany({ venue: venue._id });
    await Hall.insertMany(halls.map((hall) => ({ ...hall, venue: venue._id })));
  }

  console.log(`Demo owner verified (${owner.email}) and ${DEMO_VENUES.length} approved venues seeded.`);
}

seedDemo()
  .catch((error) => {
    console.error("Unable to run demo seed script.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
