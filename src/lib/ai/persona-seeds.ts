import type { Daypart } from "@/lib/time";

/**
 * The raw material every conversation partner is rolled from (see persona.ts).
 *
 * Why lists in code instead of asking the model for "a random person": language
 * models are bad at randomness. Asked for a random character again and again,
 * they collapse onto the same handful — the same names, the same 32-year-old
 * designer who loves hiking and coffee. So everything that makes two people
 * different is rolled here, with real randomness, and the model's only job is
 * to turn the roll into one believable human being.
 *
 * Adding entries is safe and is the way to get more variety. Each list is
 * written for the model, in plain English, except `Place.label` and the place
 * emoji, which the learner sees.
 */

/** Where the learner and the persona meet. */
export interface Place {
  id: string;
  emoji: string;
  /** Shown in the (Portuguese) UI: the header and the scene card. */
  label: string;
  /** What the model is told about the place. */
  en: string;
  /**
   * The learner's local parts of the day when it makes sense to be there, so a
   * conversation started at 11 pm doesn't open in a farmers market.
   */
  when: readonly Daypart[];
  /**
   * The scene shown when the model is unavailable: plain English an A2 learner
   * can read, and — like every scene — nothing about who the person is.
   */
  fallbackScene: string;
}

const ANY_TIME: readonly Daypart[] = ["morning", "afternoon", "evening", "night"];
const DAYTIME: readonly Daypart[] = ["morning", "afternoon"];
const AWAKE: readonly Daypart[] = ["morning", "afternoon", "evening"];
const AFTER_DARK: readonly Daypart[] = ["evening", "night"];

export const PLACES: readonly Place[] = [
  {
    id: "coffee_shop",
    emoji: "☕",
    label: "Cafeteria",
    en: "a busy coffee shop",
    when: DAYTIME,
    fallbackScene:
      "You are in a busy coffee shop. All the tables are full, so you sit down at a small table with someone.",
  },
  {
    id: "gym",
    emoji: "🏋️",
    label: "Academia",
    en: "a gym",
    when: AWAKE,
    fallbackScene:
      "You are at the gym. You want to use a machine, but someone is sitting on it and looking at their phone.",
  },
  {
    id: "airport",
    emoji: "✈️",
    label: "Aeroporto",
    en: "an airport gate, waiting for a delayed flight",
    when: ANY_TIME,
    fallbackScene:
      "You are at the airport. Your flight is late, and you sit down next to someone at the gate.",
  },
  {
    id: "plane",
    emoji: "🛫",
    label: "Avião",
    en: "a long flight, in the seats next to each other",
    when: ANY_TIME,
    fallbackScene:
      "You are on a long flight. The person in the seat next to you is awake, like you.",
  },
  {
    id: "train",
    emoji: "🚆",
    label: "Trem",
    en: "a long train ride, in the seats next to each other",
    when: AWAKE,
    fallbackScene:
      "You are on a long train trip. Someone sits down in the seat next to you.",
  },
  {
    id: "house_party",
    emoji: "🎉",
    label: "Festa",
    en: "a friend's house party, in the kitchen",
    when: AFTER_DARK,
    fallbackScene:
      "You are at a friend's party. You go to the kitchen to get a drink, and someone is there too.",
  },
  {
    id: "conference",
    emoji: "💼",
    label: "Evento de trabalho",
    en: "a work conference, during the coffee break",
    when: DAYTIME,
    fallbackScene:
      "You are at a work event. It's the coffee break, and you are standing next to someone.",
  },
  {
    id: "new_coworker",
    emoji: "🏢",
    label: "Trabalho",
    en: "the office kitchen at the learner's company, where the person has just started working",
    when: DAYTIME,
    fallbackScene:
      "It's a normal day at work. In the office kitchen, there is someone you don't know yet.",
  },
  {
    id: "coworking",
    emoji: "💻",
    label: "Coworking",
    en: "a coworking space, at a shared table",
    when: AWAKE,
    fallbackScene:
      "You are working at a coworking space. Someone with a laptop sits down at your table.",
  },
  {
    id: "park",
    emoji: "🌳",
    label: "Parque",
    en: "a bench in a park",
    when: DAYTIME,
    fallbackScene:
      "It's a nice day, and you are sitting on a bench in the park. Someone sits down on the same bench.",
  },
  {
    id: "dog_park",
    emoji: "🐕",
    label: "Parque de cachorros",
    en: "a dog park",
    when: AWAKE,
    fallbackScene:
      "You are at a dog park. A friendly dog runs to you, and its owner comes over.",
  },
  {
    id: "bookstore",
    emoji: "📚",
    label: "Livraria",
    en: "a bookstore",
    when: AWAKE,
    fallbackScene:
      "You are in a bookstore. You and someone else reach for the same book at the same time.",
  },
  {
    id: "supermarket",
    emoji: "🛒",
    label: "Supermercado",
    en: "a long line at the supermarket checkout",
    when: AWAKE,
    fallbackScene:
      "You are in a long line at the supermarket. The person in front of you turns around.",
  },
  {
    id: "hostel",
    emoji: "🎒",
    label: "Hostel",
    en: "the common room of a hostel, during a trip",
    when: ANY_TIME,
    fallbackScene:
      "You are on a trip, staying at a hostel. You sit down in the common room, and someone is there.",
  },
  {
    id: "hotel",
    emoji: "🏨",
    label: "Hotel",
    en: "a hotel lobby, during a trip",
    when: ["afternoon", "evening", "night"],
    fallbackScene:
      "You are in a hotel lobby on a trip. You are waiting, and so is the person next to you.",
  },
  {
    id: "beach",
    emoji: "🏖️",
    label: "Praia",
    en: "a beach, on the next towel",
    when: DAYTIME,
    fallbackScene: "You are at the beach. Someone puts their towel down next to yours.",
  },
  {
    id: "concert",
    emoji: "🎸",
    label: "Show",
    en: "a concert, waiting for the band to start",
    when: AFTER_DARK,
    fallbackScene:
      "You are at a concert. The band is late, and you are standing next to someone.",
  },
  {
    id: "museum",
    emoji: "🖼️",
    label: "Museu",
    en: "a museum, in front of the same painting",
    when: DAYTIME,
    fallbackScene:
      "You are at a museum. You and someone else are looking at the same painting.",
  },
  {
    id: "cooking_class",
    emoji: "🍳",
    label: "Aula de culinária",
    en: "a cooking class, sharing a table",
    when: ["afternoon", "evening"],
    fallbackScene: "You are at a cooking class, and you share a table with someone.",
  },
  {
    id: "wedding",
    emoji: "💍",
    label: "Casamento",
    en: "a wedding reception, at the same table",
    when: ["afternoon", "evening", "night"],
    fallbackScene:
      "You are at a wedding. You sit down at a table, and you don't know the person next to you.",
  },
  {
    id: "laundromat",
    emoji: "🧺",
    label: "Lavanderia",
    en: "a laundromat, waiting for the dryers",
    when: ANY_TIME,
    fallbackScene:
      "You are at a laundromat, waiting for your clothes. Someone is waiting too.",
  },
  {
    id: "bus_stop",
    emoji: "🚌",
    label: "Ponto de ônibus",
    en: "a bus stop, and the bus is late",
    when: AWAKE,
    fallbackScene: "You are at a bus stop. The bus is late, and someone is waiting with you.",
  },
  {
    id: "food_truck",
    emoji: "🌮",
    label: "Food truck",
    en: "the line at a popular food truck",
    when: ["afternoon", "evening", "night"],
    fallbackScene:
      "You are in line at a popular food truck. The person behind you is reading the menu.",
  },
  {
    id: "hiking_trail",
    emoji: "🥾",
    label: "Trilha",
    en: "a hiking trail, resting at a viewpoint",
    when: DAYTIME,
    fallbackScene:
      "You are on a hiking trail. You stop to rest at a beautiful view, and someone stops too.",
  },
  {
    id: "hair_salon",
    emoji: "💈",
    label: "Salão",
    en: "the waiting area of a hair salon",
    when: DAYTIME,
    fallbackScene: "You are waiting at a hair salon. Someone is waiting next to you.",
  },
  {
    id: "vet",
    emoji: "🐾",
    label: "Veterinário",
    en: "a vet's waiting room, each with their own pet",
    when: DAYTIME,
    fallbackScene:
      "You are in the waiting room at the vet. Someone sits next to you with their pet.",
  },
  {
    id: "farmers_market",
    emoji: "🥕",
    label: "Feira",
    en: "a farmers market",
    when: ["morning"],
    fallbackScene:
      "You are at a farmers market. You are looking at the fruit, and so is someone next to you.",
  },
  {
    id: "yoga_class",
    emoji: "🧘",
    label: "Aula de yoga",
    en: "a yoga class, just before it starts",
    when: ["morning", "evening"],
    fallbackScene:
      "You are at a yoga class. It starts in five minutes, and someone puts their mat next to yours.",
  },
  {
    id: "new_neighbor",
    emoji: "🏠",
    label: "Prédio",
    en: "the elevator of the learner's apartment building — the person has just moved in",
    when: ANY_TIME,
    fallbackScene:
      "You are in the elevator of your building. Someone gets in with a big box. They are new here.",
  },
  {
    id: "sports_bar",
    emoji: "🏟️",
    label: "Bar",
    en: "a sports bar during a big game",
    when: AFTER_DARK,
    fallbackScene:
      "You are at a sports bar. There is a big game on TV, and someone sits down next to you.",
  },
  {
    id: "diner",
    emoji: "🥞",
    label: "Lanchonete",
    en: "a 24-hour diner, late at night",
    when: ["night"],
    fallbackScene: "It's late, and you are at a diner. Someone sits at the counter next to you.",
  },
  {
    id: "ferry",
    emoji: "⛴️",
    label: "Balsa",
    en: "a ferry crossing, at the railing",
    when: DAYTIME,
    fallbackScene:
      "You are on a ferry, looking at the water. Someone is standing next to you.",
  },
  {
    id: "car_repair",
    emoji: "🔧",
    label: "Oficina",
    en: "the waiting room of a car repair shop",
    when: DAYTIME,
    fallbackScene:
      "You are waiting at a car repair shop. Someone is waiting for their car too.",
  },
];

/** Where the persona lives now. Where they grew up is the model's to invent. */
export interface Home {
  city: string;
  country: string;
}

const homes = (country: string, cities: string[]): Home[] =>
  cities.map((city) => ({ city, country }));

/**
 * Homes, by how often they come up.
 *
 * The persona speaks natural American English (the learner asked for it), so
 * half of them live in the US. Everyone else gets a reason in their story for
 * sounding American. Countries whose own English sounds clearly different
 * (UK, Ireland, Australia, New Zealand, South Africa) are left out for that
 * reason, and Brazil and Portugal are left out so the conversation never
 * drifts into the learner's own language.
 */
export const HOMES = {
  us: homes("USA", [
    "New York City, New York",
    "Buffalo, New York",
    "Chicago, Illinois",
    "Austin, Texas",
    "Houston, Texas",
    "San Antonio, Texas",
    "El Paso, Texas",
    "Seattle, Washington",
    "Spokane, Washington",
    "Denver, Colorado",
    "Miami, Florida",
    "Tampa, Florida",
    "Atlanta, Georgia",
    "Savannah, Georgia",
    "Boston, Massachusetts",
    "Nashville, Tennessee",
    "Memphis, Tennessee",
    "New Orleans, Louisiana",
    "Phoenix, Arizona",
    "Tucson, Arizona",
    "San Diego, California",
    "Los Angeles, California",
    "San Francisco, California",
    "Sacramento, California",
    "Fresno, California",
    "Minneapolis, Minnesota",
    "Detroit, Michigan",
    "Philadelphia, Pennsylvania",
    "Pittsburgh, Pennsylvania",
    "Salt Lake City, Utah",
    "Honolulu, Hawaii",
    "Anchorage, Alaska",
    "Kansas City, Missouri",
    "St. Louis, Missouri",
    "Charleston, South Carolina",
    "Albuquerque, New Mexico",
    "Santa Fe, New Mexico",
    "Las Vegas, Nevada",
    "Columbus, Ohio",
    "Cleveland, Ohio",
    "Milwaukee, Wisconsin",
    "Madison, Wisconsin",
    "Raleigh, North Carolina",
    "Asheville, North Carolina",
    "Portland, Oregon",
    "Baltimore, Maryland",
    "Boise, Idaho",
    "Omaha, Nebraska",
    "Burlington, Vermont",
    "Oklahoma City, Oklahoma",
    "Louisville, Kentucky",
    "Indianapolis, Indiana",
    "Richmond, Virginia",
    "Des Moines, Iowa",
    "Providence, Rhode Island",
  ]),
  canada: homes("Canada", [
    "Toronto, Ontario",
    "Ottawa, Ontario",
    "Vancouver, British Columbia",
    "Montreal, Quebec",
    "Calgary, Alberta",
    "Halifax, Nova Scotia",
    "Winnipeg, Manitoba",
  ]),
  world: [
    ...homes("Mexico", ["Mexico City", "Guadalajara", "Monterrey", "Oaxaca"]),
    ...homes("Japan", ["Osaka", "Tokyo", "Sapporo", "Fukuoka"]),
    ...homes("South Korea", ["Seoul", "Busan"]),
    ...homes("India", ["Bangalore", "Mumbai", "Pune"]),
    ...homes("the Philippines", ["Manila", "Cebu"]),
    ...homes("Germany", ["Berlin", "Munich", "Hamburg"]),
    ...homes("Italy", ["Naples", "Milan", "Bologna"]),
    ...homes("Spain", ["Barcelona", "Seville", "Valencia"]),
    ...homes("France", ["Lyon", "Marseille"]),
    ...homes("the Netherlands", ["Amsterdam", "Rotterdam"]),
    ...homes("Sweden", ["Stockholm"]),
    ...homes("Denmark", ["Copenhagen"]),
    ...homes("Norway", ["Bergen"]),
    ...homes("Finland", ["Helsinki"]),
    ...homes("Iceland", ["Reykjavík"]),
    ...homes("Poland", ["Kraków", "Warsaw"]),
    ...homes("the Czech Republic", ["Prague"]),
    ...homes("Austria", ["Vienna"]),
    ...homes("Hungary", ["Budapest"]),
    ...homes("Greece", ["Athens"]),
    ...homes("Turkey", ["Istanbul", "Izmir"]),
    ...homes("Egypt", ["Cairo"]),
    ...homes("Morocco", ["Marrakesh"]),
    ...homes("Nigeria", ["Lagos"]),
    ...homes("Ghana", ["Accra"]),
    ...homes("Kenya", ["Nairobi"]),
    ...homes("Argentina", ["Buenos Aires", "Córdoba"]),
    ...homes("Uruguay", ["Montevideo"]),
    ...homes("Chile", ["Santiago", "Valparaíso"]),
    ...homes("Colombia", ["Medellín", "Bogotá"]),
    ...homes("Peru", ["Lima"]),
    ...homes("Costa Rica", ["San José"]),
    ...homes("Panama", ["Panama City"]),
    ...homes("Vietnam", ["Hanoi", "Ho Chi Minh City"]),
    ...homes("Thailand", ["Bangkok", "Chiang Mai"]),
    ...homes("Taiwan", ["Taipei"]),
    ...homes("Indonesia", ["Jakarta"]),
    ...homes("Malaysia", ["Kuala Lumpur"]),
    ...homes("the United Arab Emirates", ["Dubai"]),
    ...homes("Israel", ["Tel Aviv"]),
  ],
} as const satisfies Record<string, readonly Home[]>;

/** How often each group of homes comes up. Must add up to 1. */
export const HOME_WEIGHTS = { us: 0.5, canada: 0.1, world: 0.4 } as const;

/**
 * What they do for a living. Gender-neutral on purpose, and ordinary on
 * purpose — the conversation is better with a dog groomer than a CEO.
 */
export const PROFESSIONS: readonly string[] = [
  "nurse",
  "elementary school teacher",
  "high school history teacher",
  "kindergarten teacher",
  "software developer",
  "IT support technician",
  "data analyst",
  "video game designer",
  "chef",
  "pastry chef",
  "baker",
  "bakery owner",
  "food truck owner",
  "bartender",
  "truck driver",
  "bus driver",
  "taxi driver",
  "mail carrier",
  "architect",
  "interior designer",
  "graphic designer",
  "dentist",
  "pharmacist",
  "optometrist",
  "physical therapist",
  "speech therapist",
  "ER doctor",
  "paramedic",
  "veterinarian",
  "dog groomer",
  "zookeeper",
  "firefighter",
  "police dispatcher",
  "electrician",
  "plumber",
  "carpenter",
  "furniture maker",
  "car mechanic",
  "aircraft mechanic",
  "airline pilot",
  "flight attendant",
  "travel agent",
  "tour guide",
  "hotel manager",
  "accountant",
  "insurance agent",
  "real estate agent",
  "HR manager",
  "sales manager",
  "marketing manager",
  "lawyer",
  "social worker",
  "librarian",
  "museum guide",
  "local news reporter",
  "radio host",
  "translator",
  "wedding photographer",
  "wedding planner",
  "event DJ",
  "sound engineer",
  "music teacher",
  "dance teacher",
  "yoga teacher",
  "personal trainer",
  "surf instructor",
  "park ranger",
  "marine biologist",
  "lab technician",
  "university chemistry professor",
  "nutritionist",
  "farmer",
  "beekeeper",
  "winemaker",
  "fishing boat captain",
  "florist",
  "butcher",
  "hairdresser",
  "tattoo artist",
  "bike shop owner",
  "construction manager",
];

/** Two of these are rolled; the model turns them into a whole personality. */
export const PERSONALITY_TRAITS: readonly string[] = [
  "funny",
  "curious",
  "shy",
  "outgoing",
  "sarcastic",
  "laid-back",
  "enthusiastic",
  "a bit dramatic",
  "nerdy",
  "blunt",
  "warm",
  "a little anxious",
  "very competitive",
  "a daydreamer",
  "practical",
  "chatty",
  "grumpy but kind",
  "optimistic",
  "skeptical",
  "adventurous",
  "nostalgic",
  "clumsy",
  "a perfectionist",
  "absent-minded",
  "very polite",
  "a bit rebellious",
  "calm",
  "impatient",
  "romantic",
  "superstitious",
  "very proud of their hometown",
  "obsessed with food",
  "a bit of a know-it-all",
  "easily excited",
  "sentimental",
  "stubborn",
  "generous",
  "always running late",
  "very organized",
];

/** Two of these are rolled as the persona's main hobbies. */
export const HOBBIES: readonly string[] = [
  "fishing",
  "baking bread",
  "salsa dancing",
  "rock climbing",
  "gardening",
  "collecting vinyl records",
  "playing chess",
  "running half marathons",
  "video games",
  "board games",
  "knitting",
  "birdwatching",
  "camping in national parks",
  "surfing",
  "cycling",
  "photography",
  "painting with watercolors",
  "playing the guitar",
  "playing the drums",
  "singing in a choir",
  "karaoke",
  "cooking very spicy food",
  "horror movies",
  "old Hollywood movies",
  "mystery novels",
  "true crime podcasts",
  "woodworking",
  "fixing old cars",
  "skateboarding",
  "yoga",
  "hiking",
  "kayaking",
  "ice hockey",
  "baseball",
  "basketball",
  "soccer",
  "tennis",
  "golf",
  "bowling",
  "pottery",
  "scuba diving",
  "traveling on a tight budget",
  "learning languages",
  "astronomy",
  "comic books",
  "anime",
  "fantasy football",
  "poker nights",
  "crossword puzzles",
  "jigsaw puzzles",
  "trivia nights",
  "brewing beer at home",
  "roasting coffee",
  "collecting sneakers",
  "thrift shopping",
  "volunteering at an animal shelter",
  "community theater",
  "stand-up comedy shows",
  "Formula 1",
  "motorcycles",
  "bonsai trees",
  "roller skating",
  "line dancing",
  "magic tricks",
  "sewing their own clothes",
  "drawing cartoons",
  "writing short stories",
  "reality TV shows",
  "swimming in cold water",
  "home repairs",
  "geocaching",
  "cross-country skiing",
];

/**
 * Initials the model is nudged toward when it picks a name. Names are where
 * models repeat themselves most; a rolled initial breaks that cheaply. Rare
 * initials are left out so the nudge never forces an odd name.
 */
export const NAME_INITIALS: readonly string[] = [..."ABCDEFGHIJKLMNOPRSTVW"];

/**
 * Names used only when the model is unavailable. Common across generations in
 * the US — the fallback persona's story says they grew up there.
 */
export const FALLBACK_NAMES: Record<"female" | "male", readonly string[]> = {
  female: [
    "Linda",
    "Denise",
    "Tamika",
    "Rosa",
    "Megan",
    "Ashley",
    "Hannah",
    "Grace",
    "Nicole",
    "Brenda",
    "Jasmine",
    "Erin",
    "Paula",
    "Monica",
    "Heather",
    "Tanya",
    "Carmen",
    "Diane",
    "Wendy",
    "Kelly",
  ],
  male: [
    "Gary",
    "Dennis",
    "Marcus",
    "Luis",
    "Kevin",
    "Derek",
    "Tyler",
    "Ethan",
    "Brandon",
    "Hector",
    "Omar",
    "Travis",
    "Wayne",
    "Jason",
    "Curtis",
    "Victor",
    "Andre",
    "Neil",
    "Russell",
    "Scott",
  ],
};
