import type {
  CinemaFormat,
  CityName,
  Coupon,
  CustomerReview,
  FoodProduct,
  Movie,
  MovieCategory,
  MovieLanguage,
  ScreenConfig,
  Theatre,
} from './types';

// Exact generated visual asset paths (referenced as public URL strings, never imported as binary modules)
export const GENERATED_ASSETS = {
  heroThunderForce: '/src/assets/images/hero_thunder_force_1796554043775.jpg',
  heroGalaxy2099: '/src/assets/images/hero_galaxy_2099_1796554044578.jpg',
  heroAapnuGujarat: '/src/assets/images/hero_aapnu_gujarat_1796554044854.jpg',
  cinemaImaxHall: '/src/assets/images/cinema_imax_hall_1796554046305.jpg',
  foodCinemaCombo: '/src/assets/images/food_cinema_combo_1796554046862.jpg',
  posterShadowMission: '/src/assets/images/poster_shadow_mission_1796554048056.jpg',
} as const;

export const SUPPORTED_CITIES: CityName[] = ['Surat', 'Ahmedabad', 'Vadodara', 'Rajkot'];

export const MOVIE_CATEGORIES: MovieCategory[] = [
  'Action',
  'Comedy',
  'Adventure',
  'Science Fiction',
  'Horror',
  'Thriller & Mystery',
  'Animation',
  'Romance',
  'Family & Drama',
  'Gujarati Cinema',
];

export const SUPPORTED_LANGUAGES: MovieLanguage[] = [
  'Hindi',
  'English',
  'Gujarati',
  'Tamil',
  'Telugu',
];

export const CINEMA_FORMATS: CinemaFormat[] = ['2D', '3D', 'IMAX', '4DX'];

function toSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const DIRECTORS = [
  'Vikramaditya Mehta',
  'Ananya Deshmukh',
  'Rohan Kulkarni',
  'Siddharth Patel',
  'Meera Nair',
  'Kabir Malhotra',
  'Devansh Trivedi',
  'Priyanka Shah',
  'Arjun Subramanian',
  'Karanveer Gill',
];

const PRODUCERS = [
  'Aarav Studios',
  'Solaris Cinema Works',
  'Narmada Film Collective',
  'Vertex Motion Pictures',
  'Katha House India',
  'Monolith Entertainment',
];

const ACTORS = [
  'Aarav Sen',
  'Zoya Kapoor',
  'Raghav Joshi',
  'Ishaani Verma',
  'Pranav Desai',
  'Niharika Rao',
  'Devika Bhatt',
  'Kunal Rathod',
  'Tanvi Parekh',
  'Samarth Vyas',
  'Rhea Chatterjee',
  'Yashvardhan Jadeja',
];

const CATEGORY_CATALOG_SPEC: Array<{
  category: MovieCategory;
  titles: string[];
  defaultLang: MovieLanguage;
  extraLangs: MovieLanguage[];
  ageRating: Movie['ageRating'];
  formats: CinemaFormat[];
  synopsisTemplate: (title: string) => string;
}> = [
  {
    category: 'Action',
    titles: [
      'Thunder Force',
      'Shadow Mission',
      'Red Velocity',
      'Final Chase',
      'Operation Phoenix',
      'Iron Guardian',
      'Storm Rider',
      'Midnight Pursuit',
      'Black Horizon',
      'Mission Eclipse',
    ],
    defaultLang: 'Hindi',
    extraLangs: ['English', 'Tamil', 'Telugu'],
    ageRating: 'UA 16+',
    formats: ['2D', '3D', 'IMAX', '4DX'],
    synopsisTemplate: (t) =>
      `In ${t}, an elite tactical specialist races across fortified city skylines and covert command hubs to disarm an escalating syndicate plot before midnight. Demo listing created for CINEVORA 360.`,
  },
  {
    category: 'Comedy',
    titles: [
      'Crazy Weekend',
      'Funny Business',
      'Happy Trouble',
      'The Lost Wallet',
      'Wedding Confusion',
      'Office Madness',
      'Mr. Lazy',
      'Family Circus',
      'Double Trouble',
      'Holiday Chaos',
    ],
    defaultLang: 'Hindi',
    extraLangs: ['English', 'Gujarati'],
    ageRating: 'U',
    formats: ['2D'],
    synopsisTemplate: (t) =>
      `${t} turns a carefully planned weekend into a chain reaction of mistaken identities, sharp banter, and heartwarming chaos across bustling Indian neighbourhoods. Demo listing created for CINEVORA 360.`,
  },
  {
    category: 'Adventure',
    titles: [
      'Lost Kingdom',
      'Jungle Quest',
      'Golden Island',
      'Mountain Mystery',
      'Desert Journey',
      'Ocean Treasure',
      'Hidden Valley',
      'Beyond the Mountains',
      'The Ancient Map',
      'Secret of Atlantis',
    ],
    defaultLang: 'English',
    extraLangs: ['Hindi', 'Tamil', 'Telugu'],
    ageRating: 'UA 7+',
    formats: ['2D', '3D', 'IMAX'],
    synopsisTemplate: (t) =>
      `Guided by a weathered compass and an unfinished expedition journal, explorers in ${t} traverse uncharted canyons and sunken ruins to uncover a forgotten legacy. Demo listing created for CINEVORA 360.`,
  },
  {
    category: 'Science Fiction',
    titles: [
      'Beyond Earth',
      'Galaxy 2099',
      'Future Planet',
      'Time Portal',
      'Mars Colony',
      'Digital Universe',
      'Quantum World',
      'Alien Signal',
      'Space Horizon',
      'Infinity Code',
    ],
    defaultLang: 'English',
    extraLangs: ['Hindi', 'Tamil', 'Telugu'],
    ageRating: 'UA 13+',
    formats: ['2D', '3D', 'IMAX', '4DX'],
    synopsisTemplate: (t) =>
      `${t} unfolds aboard deep-space habitats and quantum relays where a crew of astrophysicists decodes an anomaly that could rewrite humanity's next century. Demo listing created for CINEVORA 360.`,
  },
  {
    category: 'Horror',
    titles: [
      'The Silent House',
      'Midnight Door',
      'Dark Village',
      'Haunted Forest',
      'The Forgotten Room',
      'Night Whispers',
      'Ghost Station',
      'The Last Candle',
      'Shadow Manor',
      'Mystery of Room 13',
    ],
    defaultLang: 'Hindi',
    extraLangs: ['English', 'Tamil'],
    ageRating: 'A',
    formats: ['2D', '4DX'],
    synopsisTemplate: (t) =>
      `When night falls in ${t}, an archivist uncovers eerie recordings echoing through candlelit corridors, forcing a desperate race to break a century-old silence. Demo listing created for CINEVORA 360.`,
  },
  {
    category: 'Thriller & Mystery',
    titles: [
      'Secret Identity',
      'The Missing File',
      'Silent Witness',
      'Hidden Truth',
      'The Unknown Caller',
      'City of Secrets',
      'Code 99',
      'The Last Evidence',
      'Dark Password',
      'Invisible Clue',
    ],
    defaultLang: 'Hindi',
    extraLangs: ['English', 'Telugu', 'Tamil'],
    ageRating: 'UA 16+',
    formats: ['2D', 'IMAX'],
    synopsisTemplate: (t) =>
      `A single encrypted clue launches an investigative profiler in ${t} through labyrinthine alibis, late-night interrogations, and razor-sharp twists until the final reel. Demo listing created for CINEVORA 360.`,
  },
  {
    category: 'Animation',
    titles: [
      'Magic World',
      'Little Panda',
      'Robot Friends',
      'Dino Adventure',
      'Animal Kingdom',
      'Flying Castle',
      'Rainbow Planet',
      'Penguin Party',
      'Tiny Heroes',
      'The Talking Tree',
    ],
    defaultLang: 'English',
    extraLangs: ['Hindi', 'Gujarati'],
    ageRating: 'U',
    formats: ['2D', '3D'],
    synopsisTemplate: (t) =>
      `Packed with hand-crafted colour and inventive visual charm, ${t} follows an unlikely band of spirited companions discovering courage, friendship, and wonder. Demo listing created for CINEVORA 360.`,
  },
  {
    category: 'Romance',
    titles: [
      'Forever Together',
      'Love in Paris',
      'A Beautiful Journey',
      'Letters of Love',
      'The First Meeting',
      'Endless Memories',
      'Heart Connection',
      'A Thousand Moments',
      'Rainy Days',
      'Our Little Story',
    ],
    defaultLang: 'Hindi',
    extraLangs: ['English', 'Gujarati'],
    ageRating: 'UA 7+',
    formats: ['2D'],
    synopsisTemplate: (t) =>
      `Set against monsoon-lit boulevards and soulful melodies, ${t} traces two dreamers whose chance encounter grows into a timeless story of patience and devotion. Demo listing created for CINEVORA 360.`,
  },
  {
    category: 'Family & Drama',
    titles: [
      'Family Dreams',
      "Father's Promise",
      'My Home',
      'New Beginning',
      'The School Journey',
      'Life Lessons',
      'Village Dreams',
      'Together Again',
      'Road to Success',
      'A Better Tomorrow',
    ],
    defaultLang: 'Hindi',
    extraLangs: ['Gujarati', 'Tamil', 'Telugu'],
    ageRating: 'U',
    formats: ['2D'],
    synopsisTemplate: (t) =>
      `Warm, grounded, and deeply moving, ${t} celebrates generational bonds, quiet resilience, and the everyday triumphs that bring a family back together. Demo listing created for CINEVORA 360.`,
  },
  {
    category: 'Gujarati Cinema',
    titles: [
      'Aapnu Gujarat',
      'Maru Sapnu',
      'Dil Thi Desi',
      'Majani Life',
      'Aapnu Parivar',
      'Gaam Ni Vaat',
      'Safar Gujarat No',
      'Mitro Ni Masti',
      'Rangilo Parivar',
      'Surati Superstar',
    ],
    defaultLang: 'Gujarati',
    extraLangs: ['Hindi'],
    ageRating: 'U',
    formats: ['2D', 'IMAX'],
    synopsisTemplate: (t) =>
      `Rooted in the vibrant culture, humour, and hospitality of Gujarat, ${t} blends festive music, sharp wit, and heartfelt family drama made for the big screen. Demo listing created for CINEVORA 360.`,
  },
];

export const NOW_SHOWING_MOVIES: Movie[] = (() => {
  const list: Movie[] = [];
  let idx = 0;

  for (const spec of CATEGORY_CATALOG_SPEC) {
    spec.titles.forEach((title, localIdx) => {
      idx += 1;
      const id = `mov-${String(idx).padStart(3, '0')}`;
      const slug = toSlug(title);
      const ratingRaw = 7.4 + ((idx * 7 + localIdx * 3) % 21) * 0.1;
      const rating = Math.round(ratingRaw * 10) / 10;
      const durationMins = 112 + ((idx * 11) % 52);
      const releaseDay = String(1 + ((idx * 3) % 27)).padStart(2, '0');
      const releaseMonth = String(9 + (idx % 3)).padStart(2, '0');

      const languages: MovieLanguage[] = [spec.defaultLang];
      for (const l of spec.extraLangs) {
        if (!languages.includes(l) && (idx + languages.length) % 2 === 0) {
          languages.push(l);
        }
      }
      if (languages.length < 2 && spec.extraLangs[0]) {
        languages.push(spec.extraLangs[0]);
      }

      const isThunder = title === 'Thunder Force';
      const isGalaxy = title === 'Galaxy 2099';
      const isGujarat = title === 'Aapnu Gujarat';
      const isShadow = title === 'Shadow Mission';

      let bannerImage: string | undefined;
      let posterImage: string | undefined;
      if (isThunder) {
        bannerImage = GENERATED_ASSETS.heroThunderForce;
      } else if (isGalaxy) {
        bannerImage = GENERATED_ASSETS.heroGalaxy2099;
      } else if (isGujarat) {
        bannerImage = GENERATED_ASSETS.heroAapnuGujarat;
      }
      if (isShadow) {
        posterImage = GENERATED_ASSETS.posterShadowMission;
      }

      list.push({
        id,
        slug,
        title,
        category: spec.category,
        status: 'now_showing',
        description: spec.synopsisTemplate(title),
        director: DIRECTORS[idx % DIRECTORS.length],
        producer: PRODUCERS[idx % PRODUCERS.length],
        cast: [
          { name: ACTORS[idx % ACTORS.length], role: 'Lead' },
          { name: ACTORS[(idx + 3) % ACTORS.length], role: 'Co-Lead' },
          { name: ACTORS[(idx + 6) % ACTORS.length], role: 'Supporting' },
          { name: ACTORS[(idx + 9) % ACTORS.length], role: 'Featured' },
        ],
        language: spec.defaultLang,
        languages,
        durationMins,
        ageRating: spec.ageRating,
        rating: isThunder ? 9.1 : isGalaxy ? 9.3 : isGujarat ? 9.0 : rating,
        votes: 1400 + idx * 317,
        releaseDate: `2026-${releaseMonth}-${releaseDay}`,
        formats: spec.formats,
        basePriceInr: 150,
        trending: localIdx === 0 || isShadow || title === 'Surati Superstar',
        recommended: localIdx === 1 || isThunder || isGalaxy || isGujarat,
        featuredHero: isThunder || isGalaxy || isGujarat,
        posterImage,
        bannerImage,
        posterSeed: idx * 37,
        hasTrailer: true,
        trailerTagline: `Official Theatrical Trailer — ${title} (Demo Preview)`,
        isDemo: true,
      });
    });
  }

  return list;
})();

const COMING_SOON_SPEC: Array<{
  title: string;
  category: MovieCategory;
  language: MovieLanguage;
  formats: CinemaFormat[];
  daysFromBase: number;
  description: string;
}> = [
  {
    title: 'Galaxy Empire',
    category: 'Science Fiction',
    language: 'English',
    formats: ['2D', '3D', 'IMAX', '4DX'],
    daysFromBase: 14,
    description:
      'Rival star fleets converge at the outer rim as a young navigator discovers the coordinates of an ancient sovereign citadel. Demo upcoming listing.',
  },
  {
    title: 'The Lost Empire',
    category: 'Adventure',
    language: 'Hindi',
    formats: ['2D', '3D', 'IMAX'],
    daysFromBase: 21,
    description:
      'An archaeological expedition beneath the Western Ghats reveals a colossal subterranean dynasty waiting to be awakened. Demo upcoming listing.',
  },
  {
    title: 'Speed Universe',
    category: 'Action',
    language: 'English',
    formats: ['2D', 'IMAX', '4DX'],
    daysFromBase: 28,
    description:
      'High-octane street circuits collide with cutting-edge electric prototypes in a transcontinental race against time. Demo upcoming listing.',
  },
  {
    title: 'Magic Planet',
    category: 'Animation',
    language: 'English',
    formats: ['2D', '3D'],
    daysFromBase: 35,
    description:
      'A curious stargazer tumbles onto a luminous floating world where music shapes the weather and every creature holds a spark. Demo upcoming listing.',
  },
  {
    title: 'Midnight Castle',
    category: 'Horror',
    language: 'Hindi',
    formats: ['2D', '4DX'],
    daysFromBase: 42,
    description:
      'Invited to restore a cliffside fortress during monsoon season, an art conservator discovers why no clock strikes past twelve. Demo upcoming listing.',
  },
  {
    title: 'AI Revolution',
    category: 'Science Fiction',
    language: 'English',
    formats: ['2D', 'IMAX'],
    daysFromBase: 49,
    description:
      'When an autonomous orbital grid begins composing its own directives, two systems architects must decide what humanity keeps in control. Demo upcoming listing.',
  },
  {
    title: 'Ocean Kingdom',
    category: 'Adventure',
    language: 'Tamil',
    formats: ['2D', '3D', 'IMAX'],
    daysFromBase: 56,
    description:
      'Deep-sea cartographers chart an uncharted trench in the Indian Ocean and uncover a bioluminescent reef sanctuary. Demo upcoming listing.',
  },
  {
    title: 'Crazy Family',
    category: 'Comedy',
    language: 'Hindi',
    formats: ['2D'],
    daysFromBase: 63,
    description:
      'Three generations share one beachside villa for a surprise anniversary, triggering non-stop laughter and affectionate mayhem. Demo upcoming listing.',
  },
  {
    title: 'Secret Mission',
    category: 'Thriller & Mystery',
    language: 'Telugu',
    formats: ['2D', 'IMAX'],
    daysFromBase: 70,
    description:
      'A retired intelligence analyst receives a single unmarked boarding pass that draws him back into an unsolved coastal conspiracy. Demo upcoming listing.',
  },
  {
    title: 'Gujarat Ni Shaan',
    category: 'Gujarati Cinema',
    language: 'Gujarati',
    formats: ['2D', 'IMAX'],
    daysFromBase: 77,
    description:
      'A grand celebration of craftsmanship, music, and hometown pride following an artisan troupe preparing for an international showcase. Demo upcoming listing.',
  },
];

function addDaysToIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export const COMING_SOON_MOVIES: Movie[] = COMING_SOON_SPEC.map((item, idx) => {
  const id = `cs-${String(idx + 1).padStart(2, '0')}`;
  return {
    id,
    slug: toSlug(item.title),
    title: item.title,
    category: item.category,
    status: 'coming_soon',
    description: item.description,
    director: DIRECTORS[(idx + 2) % DIRECTORS.length],
    producer: PRODUCERS[(idx + 1) % PRODUCERS.length],
    cast: [
      { name: ACTORS[(idx + 1) % ACTORS.length], role: 'Lead' },
      { name: ACTORS[(idx + 4) % ACTORS.length], role: 'Co-Lead' },
      { name: ACTORS[(idx + 7) % ACTORS.length], role: 'Supporting' },
    ],
    language: item.language,
    languages: item.language === 'English' ? ['English', 'Hindi'] : [item.language, 'Hindi'],
    durationMins: 128 + idx * 4,
    ageRating: item.category === 'Horror' ? 'UA 16+' : 'UA 13+',
    rating: 0,
    votes: 0,
    releaseDate: addDaysToIso('2026-12-10', item.daysFromBase),
    formats: item.formats,
    basePriceInr: 180,
    posterSeed: 500 + idx * 41,
    hasTrailer: true,
    trailerTagline: `Teaser Preview — ${item.title} (Coming Soon)`,
    isDemo: true,
  };
});

export const ALL_INITIAL_MOVIES: Movie[] = [...NOW_SHOWING_MOVIES, ...COMING_SOON_MOVIES];

// 20 Demo Theatres across Surat (5), Ahmedabad (5), Vadodara (5), Rajkot (5)
interface TheatreSeed {
  id: string;
  name: string;
  city: CityName;
  area: string;
  address: string;
  soundSystem: string;
  formats: CinemaFormat[];
  screenCount: 3 | 4 | 5;
  facilities: string[];
  rating: number;
}

const THEATRE_SEEDS: TheatreSeed[] = [
  // Surat (5)
  {
    id: 'th-srt-1',
    name: 'CINEVORA Flagship IMAX — Vesu',
    city: 'Surat',
    area: 'Vesu',
    address: 'Level 3, Galleria Promenade, VIP Road, Vesu, Surat, Gujarat 395007',
    soundSystem: 'IMAX 12-Channel Laser & Dolby Atmos',
    formats: ['2D', '3D', 'IMAX', '4DX'],
    screenCount: 5,
    facilities: ['Valet Parking', 'Wheelchair Access', 'VIP Lounge', 'Gourmet Kitchen', 'Laser Projection'],
    rating: 4.9,
  },
  {
    id: 'th-srt-2',
    name: 'CINEVORA Luxe — Piplod',
    city: 'Surat',
    area: 'Piplod',
    address: '4th Floor, Riverfront Pavilion, Dumas Road, Piplod, Surat 395007',
    soundSystem: 'Dolby Atmos 64-Channel',
    formats: ['2D', '3D', '4DX'],
    screenCount: 4,
    facilities: ['Covered Parking', 'Wheelchair Access', 'Recliner Lounges', 'Café Counter'],
    rating: 4.8,
  },
  {
    id: 'th-srt-3',
    name: 'CINEVORA Diamond — Adajan',
    city: 'Surat',
    area: 'Adajan',
    address: 'Star Arcade, LP Savani Road, Adajan, Surat 395009',
    soundSystem: 'DTS:X Spatial Audio',
    formats: ['2D', '3D'],
    screenCount: 3,
    facilities: ['Basement Parking', 'Wheelchair Access', 'Snack Bar', 'Family Seating'],
    rating: 4.6,
  },
  {
    id: 'th-srt-4',
    name: 'CINEVORA Prime — Varachha',
    city: 'Surat',
    area: 'Varachha',
    address: 'Skyline Plaza, Mini Bazaar Road, Varachha, Surat 395006',
    soundSystem: 'Dolby Digital 7.1 Surround',
    formats: ['2D', '3D'],
    screenCount: 4,
    facilities: ['Parking', 'Wheelchair Access', 'Express Kiosk', 'Food Court'],
    rating: 4.5,
  },
  {
    id: 'th-srt-5',
    name: 'CINEVORA Grand — Pal',
    city: 'Surat',
    area: 'Pal',
    address: 'Emerald Courtyard, Gaurav Path, Pal, Surat 395009',
    soundSystem: 'Dolby Atmos & 4K RGB Laser',
    formats: ['2D', '3D', 'IMAX'],
    screenCount: 4,
    facilities: ['Multi-Level Parking', 'Wheelchair Access', 'Artisan Popcorn Bar', 'VIP Entry'],
    rating: 4.7,
  },

  // Ahmedabad (5)
  {
    id: 'th-amd-1',
    name: 'CINEVORA Palladium IMAX — SG Highway',
    city: 'Ahmedabad',
    area: 'SG Highway',
    address: 'Level 4, Meridian Galleria, SG Highway, Ahmedabad 380054',
    soundSystem: 'IMAX Laser & Dolby Atmos',
    formats: ['2D', '3D', 'IMAX', '4DX'],
    screenCount: 5,
    facilities: ['Valet Parking', 'Wheelchair Access', 'Director Lounge', 'Fine Snacks', 'EV Charging'],
    rating: 4.9,
  },
  {
    id: 'th-amd-2',
    name: 'CINEVORA Sabarmati Luxe — Sindhu Bhavan',
    city: 'Ahmedabad',
    area: 'Sindhu Bhavan',
    address: 'SBR Courtyard, Sindhu Bhavan Marg, Bodakdev, Ahmedabad 380059',
    soundSystem: 'Dolby Atmos',
    formats: ['2D', '3D', '4DX'],
    screenCount: 4,
    facilities: ['Valet Parking', 'Wheelchair Access', 'Plush Recliners', 'Barista Bar'],
    rating: 4.8,
  },
  {
    id: 'th-amd-3',
    name: 'CINEVORA Heritage — Navrangpura',
    city: 'Ahmedabad',
    area: 'Navrangpura',
    address: 'CG Square Mall, CG Road, Navrangpura, Ahmedabad 380009',
    soundSystem: 'DTS:X Surround',
    formats: ['2D', '3D'],
    screenCount: 3,
    facilities: ['Basement Parking', 'Wheelchair Access', 'Student Lounge', 'Snack Bar'],
    rating: 4.6,
  },
  {
    id: 'th-amd-4',
    name: 'CINEVORA Horizon — Prahlad Nagar',
    city: 'Ahmedabad',
    area: 'Prahlad Nagar',
    address: 'Aurelia One, Corporate Road, Prahlad Nagar, Ahmedabad 380015',
    soundSystem: 'Dolby Atmos 4K Laser',
    formats: ['2D', '3D', 'IMAX'],
    screenCount: 4,
    facilities: ['Covered Parking', 'Wheelchair Access', 'VIP Recliners', 'Gourmet Kitchen'],
    rating: 4.7,
  },
  {
    id: 'th-amd-5',
    name: 'CINEVORA Metroplex — Maninagar',
    city: 'Ahmedabad',
    area: 'Maninagar',
    address: 'Kankaria Promenade, Rambaug, Maninagar, Ahmedabad 380008',
    soundSystem: 'Dolby Digital 7.1',
    formats: ['2D', '3D'],
    screenCount: 3,
    facilities: ['Parking', 'Wheelchair Access', 'Quick Ticket Kiosk', 'Food Counter'],
    rating: 4.5,
  },

  // Vadodara (5)
  {
    id: 'th-vdq-1',
    name: 'CINEVORA Royal IMAX — Alkapuri',
    city: 'Vadodara',
    area: 'Alkapuri',
    address: '3rd Floor, Crown Galleria, RC Dutt Road, Alkapuri, Vadodara 390007',
    soundSystem: 'IMAX Laser & Dolby Atmos',
    formats: ['2D', '3D', 'IMAX', '4DX'],
    screenCount: 5,
    facilities: ['Valet Parking', 'Wheelchair Access', 'VIP Lounge', 'Gourmet Snacks'],
    rating: 4.8,
  },
  {
    id: 'th-vdq-2',
    name: 'CINEVORA Studio — Fatehgunj',
    city: 'Vadodara',
    area: 'Fatehgunj',
    address: 'Emporio Centre, Fatehgunj Main Road, Vadodara 390002',
    soundSystem: 'Dolby Atmos',
    formats: ['2D', '3D'],
    screenCount: 3,
    facilities: ['Basement Parking', 'Wheelchair Access', 'Café Counter'],
    rating: 4.6,
  },
  {
    id: 'th-vdq-3',
    name: 'CINEVORA Crest — Gotri',
    city: 'Vadodara',
    area: 'Gotri',
    address: 'Nilamber Promenade, Gotri-Sevasi Road, Vadodara 390021',
    soundSystem: 'DTS:X Laser',
    formats: ['2D', '3D', '4DX'],
    screenCount: 4,
    facilities: ['Open & Covered Parking', 'Wheelchair Access', 'Recliner Rows', 'Snack Bar'],
    rating: 4.7,
  },
  {
    id: 'th-vdq-4',
    name: 'CINEVORA Vista — Manjalpur',
    city: 'Vadodara',
    area: 'Manjalpur',
    address: 'Eva Mall Avenue, Tulsidham Cross Road, Manjalpur, Vadodara 390011',
    soundSystem: 'Dolby Digital 7.1',
    formats: ['2D', '3D'],
    screenCount: 3,
    facilities: ['Parking', 'Wheelchair Access', 'Family Packs'],
    rating: 4.5,
  },
  {
    id: 'th-vdq-5',
    name: 'CINEVORA Pavilion — Vasna Bhayli',
    city: 'Vadodara',
    area: 'Vasna Bhayli',
    address: 'Westside Enclave, Vasna Bhayli Main Road, Vadodara 391410',
    soundSystem: 'Dolby Atmos',
    formats: ['2D', '3D', 'IMAX'],
    screenCount: 4,
    facilities: ['Multi-Level Parking', 'Wheelchair Access', 'Artisan Snacks', 'VIP Lounge'],
    rating: 4.7,
  },

  // Rajkot (5)
  {
    id: 'th-rjk-1',
    name: 'CINEVORA Imperial IMAX — Kalawad Road',
    city: 'Rajkot',
    area: 'Kalawad Road',
    address: 'Level 3, Crystal Promenade, Kalawad Road, Rajkot 360005',
    soundSystem: 'IMAX Laser & Dolby Atmos',
    formats: ['2D', '3D', 'IMAX', '4DX'],
    screenCount: 5,
    facilities: ['Valet Parking', 'Wheelchair Access', 'VIP Recliner Hall', 'Gourmet Kitchen'],
    rating: 4.8,
  },
  {
    id: 'th-rjk-2',
    name: 'CINEVORA Aura — 150 Feet Ring Road',
    city: 'Rajkot',
    area: '150 Ft Ring Road',
    address: 'Imperial Heights, 150 Feet Ring Road, Rajkot 360005',
    soundSystem: 'Dolby Atmos',
    formats: ['2D', '3D', '4DX'],
    screenCount: 4,
    facilities: ['Basement Parking', 'Wheelchair Access', 'Recliner Lounges', 'Snack Bar'],
    rating: 4.7,
  },
  {
    id: 'th-rjk-3',
    name: 'CINEVORA Classic — Yagnik Road',
    city: 'Rajkot',
    area: 'Yagnik Road',
    address: 'Jagnath Arcade, Dr. Yagnik Road, Rajkot 360001',
    soundSystem: 'DTS:X Surround',
    formats: ['2D', '3D'],
    screenCount: 3,
    facilities: ['Parking', 'Wheelchair Access', 'Express Kiosk'],
    rating: 4.6,
  },
  {
    id: 'th-rjk-4',
    name: 'CINEVORA Nexus — University Road',
    city: 'Rajkot',
    area: 'University Road',
    address: 'Avenue Plaza, University Road, Rajkot 360005',
    soundSystem: 'Dolby Digital 7.1',
    formats: ['2D', '3D'],
    screenCount: 3,
    facilities: ['Parking', 'Wheelchair Access', 'Student Deals', 'Food Counter'],
    rating: 4.5,
  },
  {
    id: 'th-rjk-5',
    name: 'CINEVORA Gold — Amin Marg',
    city: 'Rajkot',
    area: 'Amin Marg',
    address: 'Saffron Square, Amin Marg, Rajkot 360001',
    soundSystem: 'Dolby Atmos 4K Laser',
    formats: ['2D', '3D', 'IMAX'],
    screenCount: 4,
    facilities: ['Covered Parking', 'Wheelchair Access', 'VIP Entry', 'Café Counter'],
    rating: 4.7,
  },
];

function buildScreensForTheatre(seed: TheatreSeed): ScreenConfig[] {
  const screens: ScreenConfig[] = [];
  for (let i = 1; i <= seed.screenCount; i++) {
    const format: CinemaFormat =
      i === 1 && seed.formats.includes('IMAX')
        ? 'IMAX'
        : i === 2 && seed.formats.includes('4DX')
          ? '4DX'
          : i === 3 && seed.formats.includes('3D')
            ? '3D'
            : '2D';
    const layoutType =
      i === 1 ? 'standard_150' : i === 4 ? 'imax_180' : i === 5 ? 'boutique_120' : 'standard_150';
    const totalSeats = layoutType === 'imax_180' ? 180 : layoutType === 'boutique_120' ? 120 : 150;
    const formatBoost = format === 'IMAX' ? 60 : format === '4DX' ? 80 : format === '3D' ? 30 : 0;

    screens.push({
      id: `${seed.id}-sc-${i}`,
      theatreId: seed.id,
      screenNumber: i,
      name: `Screen ${i} · ${format === 'IMAX' ? 'IMAX Laser' : format === '4DX' ? '4DX Motion' : format === '3D' ? 'RealD 3D' : 'Dolby Laser'}`,
      format,
      soundSystem: seed.soundSystem,
      layoutType,
      totalSeats,
      pricing: {
        Silver: 150 + formatBoost,
        Gold: 250 + formatBoost,
        Platinum: 350 + formatBoost,
        'VIP Recliner': 450 + formatBoost,
      },
    });
  }
  return screens;
}

export const INITIAL_THEATRES: Theatre[] = THEATRE_SEEDS.map((seed) => ({
  id: seed.id,
  slug: toSlug(seed.name),
  name: seed.name,
  city: seed.city,
  address: seed.address,
  area: seed.area,
  soundSystem: seed.soundSystem,
  formats: seed.formats,
  facilities: seed.facilities,
  parkingAvailable: true,
  accessibleSeating: true,
  rating: seed.rating,
  screens: buildScreensForTheatre(seed),
  imageUrl: GENERATED_ASSETS.cinemaImaxHall,
  isDemo: true,
}));

// Exact 20 Food & Drinks Products across all 10 categories
export const INITIAL_FOOD_PRODUCTS: FoodProduct[] = [
  // Popcorn (3)
  {
    id: 'fd-01',
    name: 'Classic Popcorn',
    category: 'Popcorn',
    priceInr: 150,
    description: 'Freshly popped golden theatre kernels tossed in warm salted butter.',
    isVeg: true,
    inStock: true,
    calories: '380 kcal',
    imageUrl: GENERATED_ASSETS.foodCinemaCombo,
    accentTone: '#F5C518',
  },
  {
    id: 'fd-02',
    name: 'Cheese Popcorn',
    category: 'Popcorn',
    priceInr: 180,
    description: 'Crunchy jumbo popcorn dusted with rich aged white cheddar seasoning.',
    isVeg: true,
    inStock: true,
    calories: '420 kcal',
    accentTone: '#F59E0B',
  },
  {
    id: 'fd-03',
    name: 'Caramel Popcorn',
    category: 'Popcorn',
    priceInr: 200,
    description: 'Artisan kettle-glazed crisp popcorn coated in velvety amber caramel.',
    isVeg: true,
    inStock: true,
    calories: '460 kcal',
    accentTone: '#D97706',
  },
  // Beverages (3)
  {
    id: 'fd-04',
    name: 'Cold Drink',
    category: 'Beverages',
    priceInr: 90,
    description: 'Chilled 500ml sparkling cola served over crushed ice with fresh lime.',
    isVeg: true,
    inStock: true,
    calories: '180 kcal',
    accentTone: '#DC2626',
  },
  {
    id: 'fd-05',
    name: 'Iced Hazelnut Cold Coffee',
    category: 'Beverages',
    priceInr: 160,
    description: 'Slow-brewed Arabica espresso blended with chilled milk and roasted hazelnut.',
    isVeg: true,
    inStock: true,
    calories: '240 kcal',
    accentTone: '#92400E',
  },
  {
    id: 'fd-06',
    name: 'Fresh Mint Lemon Cooler',
    category: 'Beverages',
    priceInr: 110,
    description: 'Zesty hand-squeezed lime sparkling cooler infused with garden mint.',
    isVeg: true,
    inStock: true,
    calories: '95 kcal',
    accentTone: '#22C55E',
  },
  // Nachos (2)
  {
    id: 'fd-07',
    name: 'Cheese Nachos',
    category: 'Nachos',
    priceInr: 180,
    description: 'Crisp corn tortilla chips served with warm jalapeño cheddar sauce and salsa.',
    isVeg: true,
    inStock: true,
    calories: '410 kcal',
    accentTone: '#EA580C',
  },
  {
    id: 'fd-08',
    name: 'Loaded Mexican Nachos',
    category: 'Nachos',
    priceInr: 220,
    description: 'Layered tortilla chips topped with sour cream, olives, beans, and spicy salsa.',
    isVeg: true,
    inStock: true,
    calories: '490 kcal',
    accentTone: '#EF4444',
  },
  // Burgers (2)
  {
    id: 'fd-09',
    name: 'Burger',
    category: 'Burgers',
    priceInr: 150,
    description: 'Toasted brioche bun with crisp spiced herb patty, melted cheese, and house aioli.',
    isVeg: true,
    inStock: true,
    calories: '450 kcal',
    accentTone: '#B45309',
  },
  {
    id: 'fd-10',
    name: 'Smoky Paneer Crunch Burger',
    category: 'Burgers',
    priceInr: 210,
    description: 'Char-grilled cottage cheese slab with chipotle glaze and crunchy slaw.',
    isVeg: true,
    inStock: true,
    calories: '520 kcal',
    accentTone: '#C2410C',
  },
  // Sandwiches (2)
  {
    id: 'fd-11',
    name: 'Grilled Cheese Corn Sandwich',
    category: 'Sandwiches',
    priceInr: 160,
    description: 'Golden toasted sourdough packed with sweet corn, mozzarella, and herbs.',
    isVeg: true,
    inStock: true,
    calories: '370 kcal',
    accentTone: '#EAB308',
  },
  {
    id: 'fd-12',
    name: 'Bombay Masala Club Sandwich',
    category: 'Sandwiches',
    priceInr: 175,
    description: 'Triple-decker toasted sandwich with mint chutney, spiced potato, and cheddar.',
    isVeg: true,
    inStock: true,
    calories: '410 kcal',
    accentTone: '#16A34A',
  },
  // French Fries (2)
  {
    id: 'fd-13',
    name: 'French Fries',
    category: 'French Fries',
    priceInr: 120,
    description: 'Double-fried golden shoestring potato fries seasoned with sea salt.',
    isVeg: true,
    inStock: true,
    calories: '320 kcal',
    accentTone: '#CA8A04',
  },
  {
    id: 'fd-14',
    name: 'Peri-Peri Loaded Fries',
    category: 'French Fries',
    priceInr: 165,
    description: 'Crisp fries dusted with fiery peri-peri spice and drizzled with cheese dip.',
    isVeg: true,
    inStock: true,
    calories: '390 kcal',
    accentTone: '#E50914',
  },
  // Pizza (2)
  {
    id: 'fd-15',
    name: 'Artisan Margherita Personal Pizza',
    category: 'Pizza',
    priceInr: 240,
    description: 'Stone-baked 7-inch crust topped with San Marzano sauce, basil, and mozzarella.',
    isVeg: true,
    inStock: true,
    calories: '540 kcal',
    accentTone: '#DC2626',
  },
  {
    id: 'fd-16',
    name: 'Tandoori Paneer Flatbread Pizza',
    category: 'Pizza',
    priceInr: 270,
    description: 'Crisp thin-crust pizza layered with smoked paneer tikka and red paprika.',
    isVeg: true,
    inStock: true,
    calories: '590 kcal',
    accentTone: '#EA580C',
  },
  // Snacks (1)
  {
    id: 'fd-17',
    name: 'Crispy Punjabi Samosa Duo',
    category: 'Snacks',
    priceInr: 110,
    description: 'Two flaky golden samosas stuffed with spiced potatoes, served with tamarind chutney.',
    isVeg: true,
    inStock: true,
    calories: '340 kcal',
    accentTone: '#D97706',
  },
  // Combo Meals (2)
  {
    id: 'fd-18',
    name: 'Cinema Combo',
    category: 'Combo Meals',
    priceInr: 299,
    description: 'Large Classic Butter Popcorn + Cheese Nachos + 2 Chilled Cold Drinks.',
    isVeg: true,
    inStock: true,
    calories: '890 kcal',
    imageUrl: GENERATED_ASSETS.foodCinemaCombo,
    accentTone: '#E50914',
  },
  {
    id: 'fd-19',
    name: 'IMAX Couple Feast Combo',
    category: 'Combo Meals',
    priceInr: 499,
    description: 'Caramel & Cheese Split Popcorn Tub + 2 Burgers + Peri-Peri Fries + 2 Drinks.',
    isVeg: true,
    inStock: true,
    calories: '1420 kcal',
    imageUrl: GENERATED_ASSETS.foodCinemaCombo,
    accentTone: '#F5C518',
  },
  // Desserts (1)
  {
    id: 'fd-20',
    name: 'Warm Belgian Chocolate Brownie',
    category: 'Desserts',
    priceInr: 170,
    description: 'Fudgy dark chocolate walnut brownie drizzled with hot cocoa ganache.',
    isVeg: true,
    inStock: true,
    calories: '430 kcal',
    accentTone: '#78350F',
  },
];

export const INITIAL_COUPONS: Coupon[] = [
  {
    id: 'cp-01',
    code: 'FIRST100',
    title: 'First Booking Flat ₹100 Off',
    description: 'Instant ₹100 discount on your first CINEVORA 360 booking above ₹300.',
    category: 'First Booking Discount',
    discountType: 'flat',
    discountValue: 100,
    maxDiscountInr: 100,
    minBookingInr: 300,
    usageLimit: 5000,
    usedCount: 412,
    expiresAt: '2027-06-30',
    isActive: true,
  },
  {
    id: 'cp-02',
    code: 'WEEKEND20',
    title: 'Weekend Blockbuster 20% Off',
    description: 'Save 20% up to ₹200 on Gold, Platinum, and VIP Recliner bookings.',
    category: 'Weekend Offers',
    discountType: 'percent',
    discountValue: 20,
    maxDiscountInr: 200,
    minBookingInr: 400,
    usageLimit: 2500,
    usedCount: 689,
    expiresAt: '2027-03-31',
    isActive: true,
  },
  {
    id: 'cp-03',
    code: 'STUDENT15',
    title: 'Student Cinema Pass 15% Off',
    description: '15% savings up to ₹150 for college students on weekday shows.',
    category: 'Student Offers',
    discountType: 'percent',
    discountValue: 15,
    maxDiscountInr: 150,
    minBookingInr: 250,
    usageLimit: 3000,
    usedCount: 245,
    expiresAt: '2027-05-31',
    isActive: true,
  },
  {
    id: 'cp-04',
    code: 'SNACK50',
    title: 'Food Combo Instant ₹50 Off',
    description: 'Enjoy ₹50 off when you pre-order cinema snacks along with tickets.',
    category: 'Food Combo Offers',
    discountType: 'flat',
    discountValue: 50,
    maxDiscountInr: 50,
    minBookingInr: 350,
    usageLimit: 4000,
    usedCount: 910,
    expiresAt: '2027-04-30',
    isActive: true,
  },
  {
    id: 'cp-05',
    code: 'FESTIVE25',
    title: 'Gujarat Festival Special 25% Off',
    description: 'Celebrate cinema with 25% off up to ₹250 on bookings of ₹600 or more.',
    category: 'Festival Offers',
    discountType: 'percent',
    discountValue: 25,
    maxDiscountInr: 250,
    minBookingInr: 600,
    usageLimit: 1500,
    usedCount: 318,
    expiresAt: '2027-01-31',
    isActive: true,
  },
  {
    id: 'cp-06',
    code: 'VIP200',
    title: 'CINEVORA Loyalty ₹200 Reward',
    description: 'Exclusive ₹200 loyalty reward on premium IMAX, 4DX, or group bookings above ₹900.',
    category: 'Loyalty Rewards',
    discountType: 'flat',
    discountValue: 200,
    maxDiscountInr: 200,
    minBookingInr: 900,
    usageLimit: 1000,
    usedCount: 154,
    expiresAt: '2027-08-31',
    isActive: true,
  },
];

export const INITIAL_REVIEWS: CustomerReview[] = [
  {
    id: 'rev-01',
    movieId: 'mov-001',
    movieTitle: 'Thunder Force',
    authorName: 'Harshil Patel',
    authorCity: 'Surat',
    rating: 9,
    comment: 'Saw Thunder Force in IMAX Laser at Vesu — the sound mix and rooftop chase look unreal on the curved screen. Seat selection took ten seconds.',
    createdAt: '2026-12-03',
    isDemo: true,
  },
  {
    id: 'rev-02',
    movieId: 'mov-032',
    movieTitle: 'Galaxy 2099',
    authorName: 'Maitri Shah',
    authorCity: 'Ahmedabad',
    rating: 10,
    comment: 'Galaxy 2099 is pure big-screen spectacle. Pre-ordering the Caramel Popcorn combo saved us standing in the interval queue.',
    createdAt: '2026-12-04',
    isDemo: true,
  },
  {
    id: 'rev-03',
    movieId: 'mov-091',
    movieTitle: 'Aapnu Gujarat',
    authorName: 'Krunal Desai',
    authorCity: 'Vadodara',
    rating: 9,
    comment: 'Took the whole family to Alkapuri for Aapnu Gujarat. Heartfelt performances and instant QR ticket check-in at the gate.',
    createdAt: '2026-12-05',
    isDemo: true,
  },
  {
    id: 'rev-04',
    movieId: 'mov-002',
    movieTitle: 'Shadow Mission',
    authorName: 'Riddhi Jadeja',
    authorCity: 'Rajkot',
    rating: 9,
    comment: 'Tight pacing and crisp 3D preview helped us pick exact middle-row Gold seats at Kalawad Road. Zero hiccups during UPI checkout.',
    createdAt: '2026-12-05',
    isDemo: true,
  },
];

export const HOME_FAQS: Array<{ question: string; answer: string }> = [
  {
    question: 'How does the 5-minute seat lock work on CINEVORA 360?',
    answer:
      'Once you pick your seats and continue, CINEVORA temporarily locks those exact seats on the server for 5 minutes so no other guest can book them while you add snacks and complete checkout. If payment is not completed in time or fails, the seats release automatically.',
  },
  {
    question: 'How does the daily movie rotation schedule work across theatres?',
    answer:
      'Each CINEVORA theatre showcases 3 curated Now Showing movies per day across Screens 1 to 3, with 4 daily shows (10:00 AM, 02:00 PM, 06:00 PM, and 10:00 PM) generated in the Asia/Kolkata timezone for the next 7 days. Every new day rotates in one fresh movie sequentially without altering any confirmed bookings.',
  },
  {
    question: 'Can I book tickets for Coming Soon movies in advance?',
    answer:
      'Coming Soon titles are preview-only until officially enabled for theatrical booking. You can watch their teaser preview, save them to your Wishlist, and turn on Notify Me alerts for release day.',
  },
  {
    question: 'How do I download or verify my Digital QR Ticket?',
    answer:
      'Immediately after payment confirmation, CINEVORA generates a unique Digital Ticket with a scannable QR code. You can download it as a PDF, print it, or access it anytime under My Bookings. Theatre staff scan the QR once at entry to prevent duplicate check-ins.',
  },
  {
    question: 'What is the cancellation and refund policy?',
    answer:
      'Confirmed bookings can be cancelled from your Customer Dashboard before showtime. Once cancelled, your seats are immediately released and a refund record is automatically created and tracked under Refund Status.',
  },
];
