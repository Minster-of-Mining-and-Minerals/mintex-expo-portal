/** Editions with their real photo URLs on mintexethiopia2025.et. */
const editions = [
  {
    id: "2025",
    name: "Mintex Ethiopia 2025",
    description: "MINTEX Ethiopia 2025 is set to be the most ambitious edition yet of Ethiopia’s Mining & Technology Expo. Organized by the Ministry of Mines, this year’s expo will showcase cutting-edge technologies, sustainable mining practices, and investment opportunities across the mineral value chain. The event will bring together local and international investors, technology providers, policymakers, and SMEs to explore collaboration, innovation, and transformative growth. Key features will include thematic forums, hands-on demonstrations, mineral displays, investor matchmaking, and sessions on mining policy and environmental stewardship.",
    images: [
      "https://mintexethiopia2025.et/files/photo_2025-10-15_19-28-51.jpg",
      "https://mintexethiopia2025.et/files/photo_2025-10-14_22-28-26.jpg",
      "https://mintexethiopia2025.et/files/photo_2025-10-14_22-28-28.jpg",
      "https://mintexethiopia2025.et/files/photo_2025-10-15_19-28-47.jpg",
      "https://mintexethiopia2025.et/files/coal-mining-process-special-pieces-equipment-open-pit-south-africa-207204303.webp",
      "https://mintexethiopia2025.et/files/mining-operations-6996487.webp",
      "https://mintexethiopia2025.et/files/istockphoto-1160758646-612x612.jpg",
      "https://mintexethiopia2025.et/files/depositphotos_2491860-stock-photo-big-mining-truck.jpg"
    ]
  },
  {
    id: "2024",
    name: "Mintex Ethiopia 2024",
    description: "The third edition of MINTEX Ethiopia focused on showcasing Ethiopia's rich mineral resources and attracting international investment. The expo featured a wide range of activities, including promoting minerals, creating market linkages for mineral products, showcasing and promoting technology, and holding various forums on the opportunities, challenges, solutions, and successes of the mining sector. President Taye Atske Selassie emphasized the government's commitment to unlocking the full potential of Ethiopia's vast mineral resources.",
    images: [
      "https://mintexethiopia2025.et/files/3.avif",
      "https://mintexethiopia2025.et/files/mwr_preview_7cb35756fb.webp",
      "https://mintexethiopia2025.et/files/istockphoto-1160758646-612x612.jpg",
      "https://mintexethiopia2025.et/files/coal-mining-processing-south-africa-open-pit-coal-mining-processing-south-africa-washing-storage-134497333.webp",
      "https://mintexethiopia2025.et/files/open-pit-mine-industry-work-large-yellow-excavator-loading-coal-mining-195444569.webp",
      "https://mintexethiopia2025.et/files/coal-mining-1-1024x683.jpg",
      "https://mintexethiopia2025.et/files/quarry-excavator-loading-sand-dump-truck-opencast-excavation-mineral-resources-work-special-mining-quarry-147235583.webp"
    ]
  },
  {
    id: "2023",
    name: "Mintex Ethiopia 2023",
    description: "The second edition of MINTEX Ethiopia expanded its scope, attracting a diverse array of stakeholders including miners, investors, and technology providers. The event featured a symposium on 'Investing in Ethiopia' and fostered direct industry engagements.",
    images: [
      "https://mintexethiopia2025.et/files/high-angle-view-trucks-construction-site_1048944-26237707.jpg",
      "https://mintexethiopia2025.et/files/stockpile-coking-coal-mining-industry-eastborneo-231266777.webp",
      "https://mintexethiopia2025.et/files/constract6765e4.png",
      "https://mintexethiopia2025.et/files/depositphotos_2491860-stock-photo-big-mining-truck.jpg",
      "https://mintexethiopia2025.et/files/pngtree-working-digger-in-a-quarry-produces-sand-large-supply-scoop-photo-image_22483354.jpg",
      "https://mintexethiopia2025.et/files/quarry-excavator-loading-sand-dump-truck-opencast-excavation-mineral-resources-work-special-mining-quarry-147235583.webp"
    ]
  },
  {
    id: "2022",
    name: "Mintex Ethiopia 2022",
    description: "The inaugural MINTEX Ethiopia expo aimed to position Ethiopia as a prominent hub for mining and technology in Africa. Over 270 local and international companies participated, showcasing innovations across the mining value chain. A highlight was the debut of the EthiopianMinerals.apk, a gemstone trading platform developed by Eagle-Lion Systems Plc, facilitating direct trades and auctions for gemstones like opal and minerals such as tantalum.",
    images: [
      "https://mintexethiopia2025.et/files/pexels-i-love-pixel-391111544-14747539.jpg",
      "https://mintexethiopia2025.et/files/image01(1).jpg",
      "https://mintexethiopia2025.et/files/istockphoto-108178148-612x612.jpg",
      "https://mintexethiopia2025.et/files/view.jpg",
      "https://mintexethiopia2025.et/files/coal-mining-process-special-pieces-equipment-open-pit-south-africa-207204303.webp",
      "https://mintexethiopia2025.et/files/mining-operations-6996487.webp"
    ]
  }
];

/**
 * Sample photos (public/gallery/sample) shown while the real ones on
 * mintexethiopia2025.et are unreachable. Set to false to use the real URLs above.
 */
const USE_SAMPLE_PHOTOS = true;

const SAMPLE_PHOTOS: Record<string, string[]> = {
  "2025": ["/gallery/sample/pit-a.webp", "/gallery/sample/hands-c.webp", "/gallery/sample/gems-b.webp", "/gallery/sample/black-a.webp", "/gallery/sample/stones-a.webp", "/gallery/sample/ore-c.webp", "/gallery/sample/trucks-c.webp", "/gallery/sample/stones-c.webp"],
  "2024": ["/gallery/sample/site-b.webp", "/gallery/sample/black-c.webp", "/gallery/sample/gems-c.webp", "/gallery/sample/ore-a.webp", "/gallery/sample/stones-b.webp", "/gallery/sample/hands-a.webp", "/gallery/sample/pit-c.webp"],
  "2023": ["/gallery/sample/hands-a.webp", "/gallery/sample/pit-c.webp", "/gallery/sample/stones-a.webp", "/gallery/sample/black-b.webp", "/gallery/sample/gems-b.webp", "/gallery/sample/ore-c.webp"],
  "2022": ["/gallery/sample/trucks-c.webp", "/gallery/sample/ore-a.webp", "/gallery/sample/black-a.webp", "/gallery/sample/gems-c.webp", "/gallery/sample/stones-b.webp", "/gallery/sample/hands-c.webp"],
};

export const galleryEvents = editions.map((e) =>
  USE_SAMPLE_PHOTOS && SAMPLE_PHOTOS[e.id] ? { ...e, images: SAMPLE_PHOTOS[e.id] } : e
);
