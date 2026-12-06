export interface JournalChapter {
  title: string
  summary: string
  body: string[]
}

export interface JournalBook {
  id: string
  title: string
  location: string
  views: string
  readTime: string
  cover_image: string
  chapters: JournalChapter[]
}

export const JOURNAL_BOOKS: JournalBook[] = [
  {
    id: "book-1",
    title: "The Maasai Mara Chronicles",
    location: "Maasai Mara",
    views: "2,940",
    readTime: "7 min read",
    cover_image:
      "https://images.unsplash.com/photo-1516426122078-c23e76319801?w=800&q=80",
    chapters: [
      {
        title: "Ch 1: The Journey Begins",
        summary: "Dawn departure from Nairobi.",
        body: [
          "Leaving Nairobi before first light means watching the Rift Valley escarpment wake up under a ribbon of copper mist. By the time we descend toward Narok, the air shifts from crisp highland chill to warm savannah wind.",
          "Our local guide pointed out giraffe silhouettes moving quietly along the acacia ridge long before the park gates appeared—an unhurried reminder that the best moments in the Mara happen when you slow down to match its pace.",
        ],
      },
      {
        title: "Ch 2: Meeting the Locals",
        summary: "Stories around the Talek river.",
        body: [
          "Along the Talek River, conversations flow as naturally as the water after the short rains. Sitting with community elders and beadwork artisans, every pattern carries family history, seasonal memory, and pride.",
          "Sharing spiced chai beside the riverbanks turned a sightseeing stop into the most memorable afternoon of the entire trip.",
        ],
      },
      {
        title: "Ch 3: Sunset on the Plains",
        summary: "Golden hour with the pride.",
        body: [
          "At five-thirty, the savannah turns gold. A pride of lions stretched across a low termite mound while zebra herds grazed a safe distance away, unbothered as long as the breeze stayed steady.",
          "We turned off the engine for ten full minutes and listened only to wind through tall grass and distant crowned cranes calling across the valley.",
        ],
      },
    ],
  },
  {
    id: "book-2",
    title: "Diani Coastal Tides",
    location: "Diani & Lamu",
    views: "1,428",
    readTime: "6 min read",
    cover_image:
      "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=800&q=80",
    chapters: [
      {
        title: "Ch 1: Sunrise Over the Reef",
        summary: "Early boat out to Kisite.",
        body: [
          "At six in the morning, the coral-sand shore of Diani is cool underfoot and the Indian Ocean lies flat as glass. Wooden ngalawa outriggers slip past the inner reef as fishermen check their morning lines.",
          "By mid-morning, the turquoise shallows open up into clear coral gardens where parrotfish and sea turtles glide effortlessly beneath the hull.",
        ],
      },
      {
        title: "Ch 2: Swahili Spice Markets",
        summary: "Exploring local coastal flavors.",
        body: [
          "Back on land, the scent of cardamom, fresh coconut, and grilled red snapper drifts from roadside kitchens. Every coastal dish balances bright lime with slow-simmered spices.",
          "Learning to press fresh coconut milk with a traditional mbuzi grater made dinner taste twice as rewarding.",
        ],
      },
    ],
  },
  {
    id: "book-3",
    title: "Nairobi Wild & Urban",
    location: "Nairobi",
    views: "1,180",
    readTime: "5 min read",
    cover_image:
      "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=800&q=80",
    chapters: [
      {
        title: "Ch 1: Lions at Dawn",
        summary: "Morning game drive with skyline views.",
        body: [
          "Few cities on earth let you watch black rhinos and lions with glass office towers shimmering on the horizon. Nairobi National Park rewards early risers with quiet tracks and dramatic morning light.",
        ],
      },
      {
        title: "Ch 2: Karura Forest Trails",
        summary: "Waterfalls inside the city.",
        body: [
          "Twenty minutes north of downtown, Karura Forest trades matatu horns for bamboo shade, rushing waterfalls, and colobus monkeys leaping through high canopy branches.",
        ],
      },
      {
        title: "Ch 3: Rooftop Coffee Notes",
        summary: "Conversations with local creatives.",
        body: [
          "Single-origin AA pour-overs in Kilimani and Westlands come paired with lively conversations about Kenyan design, music, and weekend road trips.",
        ],
      },
    ],
  },
]
