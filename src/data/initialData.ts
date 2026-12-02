import type { SiteData } from '../types/index.ts';

export const INITIAL_SITE_DATA: SiteData = {
  author: {
    name: "Ali Hazelwood",
    subtitle: "NYT BESTSELLING AUTHOR",
    brushColor: "#7BB8C9",
    accentColor: "#DF6C81",
    photoUrl: "/src/assets/images/author_portrait_1793976661045.jpg",
    photoCaption: "Photo by Chandra Wicke. Professional author headshot in study.",
    shortBio: "#1 New York Times bestselling author of contemporary STEM romances and dark paranormal fantasies. Neuroscience Ph.D., former professor, and unapologetic champion of women in science who fall for brooding grumps.",
    bioParagraphs: [
      "I'm originally from Italy, lived in Japan and Germany, and eventually moved to the US to pursue a Ph.D. in Neuroscience. I was a professor for about three years, but in 2022 I quit to write full time.",
      "When I'm not writing, you can find me prowling around AO3, binge-watching shows with my three feline overlords (and my almost equally feline husband), crocheting, running, or eating candy.",
      "I believe love is the best scientific experiment of all, best served with fierce heroines in STEM, brooding academic rivals who fall first, and happily-ever-afters that defy the odds."
    ],
    fastFacts: [
      { id: "ff-1", label: "Occupation", value: "Author, Novelist, Neuroscientist" },
      { id: "ff-2", label: "Education", value: "Ph.D. in Neuroscience" },
      { id: "ff-3", label: "Genres", value: "STEM Romance, Fantasy" },
      { id: "ff-4", label: "Notable Works", value: "The Love Hypothesis, Bride" },
      { id: "ff-5", label: "Publisher", value: "Berkley / Penguin Random House" }
    ],
    education: [
      {
        id: "edu-1",
        degree: "Ph.D.",
        field: "Cognitive Neuroscience",
        institution: "University Doctoral Program",
        location: "United States",
        year: "2018"
      }
    ],
    parents: {
      fatherName: "",
      motherName: "",
      familyLocation: "Italy",
      familyNote: ""
    },
    birthPlace: "Italy",
    nationality: "Italian-American",
    authorityLinks: [],
    representation: {
      agentName: "Thao Le",
      agency: "Sandra Dijkstra Literary Agency",
      agencyUrl: "https://www.dijkstraagency.com/agent-page.php?agent_id=Le",
      filmAgent: "Mary Pender-Coplan",
      filmAgency: "United Talent Agency (UTA)"
    },
    socials: {
      instagram: "https://www.instagram.com/alihazelwood/",
      tiktok: "https://www.tiktok.com/@alihazelwood",
      goodreads: "https://www.goodreads.com/author/show/21171801.Ali_Hazelwood",
      facebook: "https://www.facebook.com/alihazelwood",
      spotify: "https://open.spotify.com/user/alihazelwood"
    },
    newsletterHeading: "SUBSCRIBE TO ALI'S NEWSLETTER FOR EXCLUSIVE CONTENT AND EARLY UPDATES",
    newsletterSubtext: "Receive exclusive bonus chapters, cover reveals, deleted scenes, and tour updates straight to your inbox.",
    themePreset: 'editorial'
  },
  hero: {
    kicker: "#1 NEW YORK TIMES BESTSELLING AUTHOR",
    headline: "Stories of Love, Science & Unlikely Alliances",
    subheadline: "Exploring contemporary STEM romance, dark paranormal worlds, and reader-driven literacy campaigns from the desk of a former neuroscientist.",
    primaryCtaLabel: "Explore Books",
    primaryCtaPage: "books",
    secondaryCtaLabel: "About & Biography",
    secondaryCtaPage: "about",
    heroImage: "/src/assets/images/author_portrait_1793976661045.jpg",
    heroImageCaption: "Official Author Portrait · Neuroscience Ph.D. & Novelist",
    stats: [
      { id: "stat-1", value: "4M+", label: "Copies in Print" },
      { id: "stat-2", value: "52+", label: "Weeks on NYT List" },
      { id: "stat-3", value: "38", label: "Languages" },
      { id: "stat-4", value: "120+", label: "Bookstore Events" }
    ]
  },
  categories: [
    {
      id: "contemporary-novels",
      name: "CONTEMPORARY NOVELS",
      type: "novel",
      description: "Full-length STEM romantic comedies featuring quirky scientists, high stakes, and high heat."
    },
    {
      id: "paranormal-novels",
      name: "PARANORMAL NOVELS",
      type: "novel",
      description: "Dark, atmospheric urban fantasies packed with dangerous werewolves, vampires, and arranged marriages."
    },
    {
      id: "contemporary-novellas",
      name: "CONTEMPORARY NOVELLAS",
      type: "novella",
      description: "Bite-sized romantic audio and print novellas celebrating rivalries, snowed-in cabins, and tight spaces."
    },
    {
      id: "paranormal-novellas",
      name: "PARANORMAL NOVELLAS",
      type: "novella",
      description: "Short, steamy tales of magical bonds and fated mates."
    }
  ],
  books: [
    {
      id: "the-love-hypothesis",
      categoryId: "contemporary-novels",
      title: "The Love Hypothesis",
      series: "The STEM Romance Universe #1",
      genre: "Contemporary STEM Romance",
      coverImage: "/src/assets/images/book_cover_hypothesis_1793976660929.jpg",
      tagline: "When a fake relationship between scientists meets the irresistible force of attraction, it throws one woman's carefully calculated theories on love into chaos.",
      synopsis: [
        "As a third-year Ph.D. candidate, Olive Smith doesn't believe in lasting romantic relationships—but her best friend does, and that's what got her into this situation. Convincing Anh that Olive is dating and well on her way to a happily ever after was always going to take more than hand-wavy Jedi mind tricks: Scientists require proof.",
        "So, like any self-respecting biologist, Olive panics and kisses the first man she sees. That man is none other than Adam Carlsen, a young hotshot professor—and well-known lab tyrant.",
        "Which is why Olive is positively floored when Stanford's reigning terror agrees to keep her charade a secret and be her fake boyfriend. Suddenly their little experiment feels dangerously close to combustion."
      ],
      releaseDate: "September 14, 2021",
      format: "novel",
      isbn: "978-0593336823",
      publisherInfo: {
        name: "Berkley",
        parentCompany: "Penguin Random House LLC",
        url: "https://www.penguinrandomhouse.com/books/673155/the-love-hypothesis-by-ali-hazelwood/",
        imprint: "Berkley Romance",
        isbn13: "978-0593336823",
        publicationCity: "New York"
      },
      contentWarnings: [
        "Sexual content / open door scenes",
        "Loss of a parent (past)",
        "Workplace sexism and academic misconduct by a secondary character",
        "Impostor syndrome & anxiety"
      ],
      praise: [
        {
          quote: "A pure delight from start to finish! Smart, sexy, and utterly hilarious.",
          source: "New York Times Book Review"
        },
        {
          quote: "Contemporary romance at its best. Olive and Adam will steal your heart.",
          source: "Entertainment Weekly"
        }
      ],
      buyLinks: [
        { retailer: "Amazon", url: "https://amazon.com", isPrimary: true },
        { retailer: "Barnes & Noble", url: "https://barnesandnoble.com" },
        { retailer: "Kobo", url: "https://kobo.com" },
        { retailer: "Bookshop.org", url: "https://bookshop.org" },
        { retailer: "Apple Books", url: "https://books.apple.com" }
      ],
      excerpt: {
        title: "Chapter 1: The Hypothesis",
        content: "Hypothesis: As a general rule, the more academically accomplished a person is, the less likely they are to have their life together.\n\nOlive had six minutes before her panel discussion, precisely zero clean lab coats, and a cold brew coffee stain on her favorite blouse that uncannily resembled the state of Idaho. She closed her eyes against the fluorescent hum of the Stanford Biology department and reminded herself of one undeniable truth: Anh was happy, and happiness was statistically significant."
      }
    },
    {
      id: "bride",
      categoryId: "paranormal-novels",
      title: "Bride",
      series: "Vampires & Werewolves #1",
      genre: "Paranormal Fantasy Romance",
      coverImage: "/src/assets/images/book_cover_bride_1793976661647.jpg",
      tagline: "A dangerous alliance between a Vampyre bride and an Alpha Werewolf leads to an irresistible, primal spark.",
      synopsis: [
        "Misery Lark, the only daughter of the most powerful Vampyre councilman of the Southwest, is an outcast—again. Her days of living in obscurity among the humans are over: she has been called upon to uphold a historic peacekeeping alliance between the Vampyres and their mortal enemies, the Weres, and she sees little choice but to surrender herself to the exchange.",
        "Lowe Moreland is the Were Alpha of the Southwest Pack. Ruthless, protective, and grieving the mysterious death of his mate, he is disgusted by the thought of taking a Vampyre bride into his compound.",
        "Yet under the harsh desert moon, Misery holds secrets that could shatter both species—and Lowe is about to discover that his bride is far more dangerous than she appears."
      ],
      releaseDate: "February 6, 2024",
      format: "novel",
      isbn: "978-0593550403",
      publisherInfo: {
        name: "Berkley",
        parentCompany: "Penguin Random House LLC",
        url: "https://www.penguinrandomhouse.com/books/734685/bride-by-ali-hazelwood/",
        imprint: "Berkley Fantasy",
        isbn13: "978-0593550403",
        publicationCity: "New York"
      },
      contentWarnings: [
        "Explicit fantasy violence & blood drinking",
        "Explicit sexual content",
        "Abduction and political hostage scenarios (fictional fantasy)"
      ],
      praise: [
        {
          quote: "Hazelwood's paranormal debut is sharp, witty, and unapologetically swoon-worthy.",
          source: "Ruby Dixon, bestselling author of Ice Planet Barbarians"
        },
        {
          quote: "Deliciously dark, feral, and sexy. Hazelwood proves her mastery across genres.",
          source: "Booklist (Starred Review)"
        }
      ],
      buyLinks: [
        { retailer: "Amazon", url: "https://amazon.com", isPrimary: true },
        { retailer: "Barnes & Noble", url: "https://barnesandnoble.com" },
        { retailer: "Kobo", url: "https://kobo.com" },
        { retailer: "Bookshop.org", url: "https://bookshop.org" }
      ],
      excerpt: {
        title: "Chapter 1: The Treaty",
        content: "Vampyres do not bleed easily. That was the first lesson Misery's father taught her, right before he locked her inside a reinforced subterranean vault with thirty-two days worth of protein rations.\n\nTwelve years later, she stood at the threshold of Pack territory with a suitcase full of oversized cardigans and a loaded secret."
      }
    },
    {
      id: "love-on-the-brain",
      categoryId: "contemporary-novels",
      title: "Love on the Brain",
      series: "The STEM Romance Universe #2",
      genre: "Romantic Comedy / STEM",
      coverImage: "/src/assets/images/book_cover_brain_1793976662195.jpg",
      tagline: "From the New York Times bestselling author of The Love Hypothesis comes a new STEMinist rom-com in which a scientist is forced to work on a NASA project with her nemesis.",
      synopsis: [
        "Bee Königswasser lives by a simple code: What would Marie Curie do? If NASA offered her the lead on a neuroengineering project—a literal dream come true after years of scraping by on postdoctoral pennies—Marie would accept without hesitation.",
        "Duh. But the mother of modern physics never had to co-lead with Levi Ward.",
        "Sure, Levi is attractive in a tall, dark, and piercing-eyes kind of way. And sure, he caught her in his powerfully corded arms like a romance novel hero when she accidentally fainted in the NASA lobby. But Levi made his feelings toward Bee very clear in grad school: archenemies work best on opposite ends of the galaxy."
      ],
      releaseDate: "August 23, 2022",
      format: "novel",
      isbn: "978-0593336847",
      publisherInfo: {
        name: "Berkley",
        parentCompany: "Penguin Random House LLC",
        url: "https://www.penguinrandomhouse.com/books/673156/love-on-the-brain-by-ali-hazelwood/",
        imprint: "Berkley Romance",
        isbn13: "978-0593336847",
        publicationCity: "New York"
      },
      contentWarnings: [
        "Workplace sabotage and academic bias",
        "Sexually explicit scenes",
        "Past panic attacks and family estrangement"
      ],
      praise: [
        {
          quote: "Smart, delightfully nerdy, and wildly romantic. Hazelwood hits another home run.",
          source: "Jodi Picoult, #1 New York Times bestselling author"
        }
      ],
      buyLinks: [
        { retailer: "Amazon", url: "https://amazon.com", isPrimary: true },
        { retailer: "Barnes & Noble", url: "https://barnesandnoble.com" },
        { retailer: "Kobo", url: "https://kobo.com" },
        { retailer: "Bookshop.org", url: "https://bookshop.org" }
      ],
      excerpt: {
        title: "Chapter 1: Marie Curie & NASA",
        content: "Marie Curie died of aplastic anemia after carrying vials of radium in her pocket because she thought they glowed pretty. I, on the other hand, was currently in danger of dying from caffeine toxicity inside a government-mandated security checkpoint."
      }
    },
    {
      id: "below-zero",
      categoryId: "contemporary-novellas",
      title: "Below Zero",
      series: "The STEMinist Novellas #3",
      genre: "Winter Forced-Proximity Novella",
      coverImage: "/src/assets/images/book_cover_novella_1793976662222.jpg",
      tagline: "It will take the frosty temperatures of Antarctica to warm up these longtime rivals.",
      synopsis: [
        "Hannah, a NASA aerospace engineer, gets stranded in a remote Arctic station during a polar storm. When the distress signal is answered by her longtime academic rival Ian, forced proximity in a tiny research shelter melts old wounds into undeniable heat."
      ],
      releaseDate: "April 5, 2022",
      format: "novella",
      isbn: "978-0593556276",
      publisherInfo: {
        name: "Penguin Audio / Berkley",
        parentCompany: "Penguin Random House LLC",
        url: "https://www.penguinrandomhouse.com/books/709848/below-zero-by-ali-hazelwood/",
        imprint: "Berkley / Penguin Audio",
        isbn13: "978-0593556276",
        publicationCity: "New York"
      },
      contentWarnings: ["Extreme cold & hypothermia danger (fictional)", "Open door sexual content"],
      praise: [
        {
          quote: "The STEMinist novellas are pure comfort reading. Cozy, fast-paced, and hilarious.",
          source: "Publishers Weekly"
        }
      ],
      buyLinks: [
        { retailer: "Amazon", url: "https://amazon.com", isPrimary: true },
        { retailer: "Barnes & Noble", url: "https://barnesandnoble.com" },
        { retailer: "Kobo", url: "https://kobo.com" },
        { retailer: "Audible & Penguin Audio", url: "https://audible.com" }
      ],
      excerpt: {
        title: "Chapter 1: Freezing Point",
        content: "There are approximately four hundred ways to freeze to death in Antarctica, and Hannah had spent the last twenty minutes calculating the probability of each one."
      }
    }
  ],
  campaigns: [
    {
      id: "camp-stem-literacy",
      title: "Women in STEM Reading & Mentorship Fund",
      category: "STEM Advocacy",
      year: "2024–Present",
      status: "Active",
      summary: "Partnering with university science clubs and high school libraries to place relatable STEM fiction and mentorship guides directly into students' hands.",
      description: "Representation in fiction shapes what young researchers imagine for themselves. Through annual book grants and campus Q&As, this initiative supplies public libraries and undergraduate science societies with curated STEM literature and graduate school survival toolkits.",
      imageUrl: "/src/assets/images/campaign_stem_literacy_1795781239631.jpg",
      impactStat: "12,500+ books donated to campus libraries",
      linkUrl: "https://bookshop.org",
      linkLabel: "Support Partner Bookstores"
    },
    {
      id: "camp-indie-tour",
      title: "Independent Bookstores First Initiative",
      category: "Indie Bookstores",
      year: "2023–Present",
      status: "Ongoing",
      summary: "Directing launch week signed editions, exclusive art prints, and live reading events exclusively through neighborhood independent bookshops.",
      description: "Independent booksellers are the heartbeat of literary communities. Every new release cycle begins with signed bookplates, custom STEM bookmarks, and tour stops hosted with local bookshops across North America and Europe.",
      imageUrl: "/src/assets/images/gallery_bookstore_signing_1795781238514.jpg",
      impactStat: "48 partner independent bookshops nationwide",
      linkUrl: "https://bookshop.org",
      linkLabel: "Find a Local Bookshop"
    },
    {
      id: "camp-debut-voices",
      title: "Debut Academic & Science Writers Collective",
      category: "Mentorship",
      year: "2025",
      status: "Active",
      summary: "Quarterly open manuscript workshops and publishing demystification sessions for researchers transitioning into creative fiction.",
      description: "Moving from academic peer review to commercial storytelling is a leap few scientists have a roadmap for. This collective pairs aspiring STEM novelists with editors, literary agents, and craft workshops.",
      imageUrl: "/src/assets/images/gallery_writing_desk_1795781238952.jpg",
      impactStat: "320+ aspiring writers mentored"
    }
  ],
  activities: [
    {
      id: "act-boston-panel",
      title: "Keynote Conversation: Science, Humor & Modern Romance",
      category: "Speaking Panel",
      date: "October 24, 2026",
      location: "Brookline Booksmith, Boston MA",
      description: "An evening conversation on weaving authentic laboratory research, academic rivalries, and joyful optimism into contemporary fiction, followed by audience Q&A and book signing.",
      imageUrl: "/src/assets/images/activity_literary_panel_1795781240256.jpg"
    },
    {
      id: "act-campus-symposium",
      title: "Neuroscience to Narrative: Storytelling for Scientists",
      category: "University Lecture",
      date: "September 12, 2026",
      location: "Stanford Humanities Center",
      description: "Interactive craft seminar for doctoral candidates and faculty exploring narrative pacing, character motivation, and translating technical passion for general readers.",
      imageUrl: "/src/assets/images/campaign_stem_literacy_1795781239631.jpg"
    },
    {
      id: "act-virtual-club",
      title: "Global Reader Book Club & Live Q&A",
      category: "Virtual Event",
      date: "August 15, 2026",
      location: "Online Livestream",
      description: "International reader gathering discussing Bride, upcoming paranormal sequels, and behind-the-scenes deleted scenes with live listener questions.",
      imageUrl: "/src/assets/images/gallery_writing_desk_1795781238952.jpg"
    }
  ],
  gallery: [
    {
      id: "gal-1",
      title: "Evening Signing at Brookline Booksmith",
      category: "Book Tours",
      date: "October 2026",
      caption: "Meeting readers and signing stacks of hardcover editions before the Boston conversation.",
      imageUrl: "/src/assets/images/gallery_bookstore_signing_1795781238514.jpg"
    },
    {
      id: "gal-2",
      title: "Morning Manuscript Desk & Cold Brew",
      category: "Studio",
      date: "September 2026",
      caption: "Where 1,500 morning words come together—notebooks, fountain pens, and warm studio light.",
      imageUrl: "/src/assets/images/gallery_writing_desk_1795781238952.jpg"
    },
    {
      id: "gal-3",
      title: "Keynote Stage & Audience Q&A",
      category: "Events",
      date: "August 2026",
      caption: "Speaking on the craft of blending STEM authenticity with romantic comedy.",
      imageUrl: "/src/assets/images/activity_literary_panel_1795781240256.jpg"
    },
    {
      id: "gal-4",
      title: "STEM Campus Literacy Workshop",
      category: "Events",
      date: "July 2026",
      caption: "Unboxing new donated paperbacks with undergraduate women in engineering and biology.",
      imageUrl: "/src/assets/images/campaign_stem_literacy_1795781239631.jpg"
    },
    {
      id: "gal-5",
      title: "Official Author Portrait Session",
      category: "Studio",
      date: "June 2026",
      caption: "Portrait in the study for the 2026 international press kit.",
      imageUrl: "/src/assets/images/author_portrait_1793976661045.jpg"
    }
  ],
  principles: [
    {
      id: "prin-1",
      number: "01",
      title: "Curiosity Over Perfection",
      description: "First drafts—much like laboratory experiments—are meant to be messy hypotheses. Great stories emerge when we allow characters and sentences to fail bravely before revising."
    },
    {
      id: "prin-2",
      number: "02",
      title: "Women Belong in Every Lab & Story",
      description: "Brilliant scientists do not have to choose between intellect, humor, vulnerability, and joy. Heroines in STEM deserve messy friendships, ambitious careers, and swoon-worthy endings."
    },
    {
      id: "prin-3",
      number: "03",
      title: "Joy Is Serious Literature",
      description: "Writing stories that comfort, delight, and affirm human connection is deeply meaningful work. Humor and warmth are powerful lenses for exploring real resilience."
    },
    {
      id: "prin-4",
      number: "04",
      title: "Independent Readers & Bookshops First",
      description: "Books thrive through word-of-mouth communities, librarians, and neighborhood booksellers who match each reader with the exact story they needed."
    }
  ],
  inspirations: [
    {
      id: "insp-1",
      name: "Marie Curie",
      role: "Physicist & Two-Time Nobel Laureate",
      summary: "Relentless scientific curiosity paired with quiet resilience in the face of institutional skepticism—an enduring North Star for every STEM heroine."
    },
    {
      id: "insp-2",
      name: "Jane Austen",
      role: "Novelist & Social Satirist",
      summary: "Unmatched mastery of witty banter, slow-burn tension, and sharp social observation wrapped inside unforgettable love stories."
    },
    {
      id: "insp-3",
      name: "Rosalind Franklin",
      role: "Chemist & X-Ray Crystallographer",
      summary: "A reminder of why telling stories about women's persistence and intellectual rigor in the laboratory matters."
    },
    {
      id: "insp-4",
      name: "Nora Ephron",
      role: "Screenwriter & Essayist",
      summary: "Fearless comedic timing, razor-sharp dialogue, and the conviction that everyday neurotic moments make the richest romance."
    }
  ],
  testimonials: [
    {
      id: "test-1",
      quote: "A pure delight from start to finish! Smart, sexy, and utterly hilarious—Hazelwood turns academic rivalry into pure gold.",
      authorName: "New York Times Book Review",
      role: "Editorial Review",
      organization: "The New York Times",
      rating: 5
    },
    {
      id: "test-2",
      quote: "Smart, delightfully nerdy, and wildly romantic. Hazelwood hits another home run with unforgettable chemistry and razor-sharp wit.",
      authorName: "Jodi Picoult",
      role: "#1 NYT Bestselling Author",
      organization: "Author Endorsement",
      rating: 5
    },
    {
      id: "test-3",
      quote: "Deliciously dark, feral, and witty. Hazelwood proves her effortless mastery across genres from STEM comedy to fantasy.",
      authorName: "Booklist Starred Review",
      role: "Literary Critic",
      organization: "American Library Association",
      rating: 5
    }
  ],
  reviews: [
    {
      id: "rev-1",
      bookId: "the-love-hypothesis",
      bookTitle: "The Love Hypothesis",
      authorName: "Dr. Clara Hensley",
      rating: 5,
      reviewTitle: "The ultimate comfort STEM romance",
      content: "As someone who actually survived a biology Ph.D. defense, Olive and Adam's dynamic made me laugh aloud while kicking my feet. The academic politics are spot-on, and Adam Carlsen is the gold standard for brooding professors who fall first.",
      date: "November 5, 2026",
      verifiedReader: true
    },
    {
      id: "rev-2",
      bookId: "bride",
      bookTitle: "Bride",
      authorName: "Maya Lin",
      rating: 5,
      reviewTitle: "Feral, hilarious, and utterly addictive",
      content: "Misery Lark is one of my favorite romance heroines ever. Her dry humor and sarcasm contrast so gorgeously with Lowe's fiercely protective Alpha werewolf energy. The arranged marriage trope at its absolute finest!",
      date: "October 29, 2026",
      verifiedReader: true
    },
    {
      id: "rev-3",
      bookId: "love-on-the-brain",
      bookTitle: "Love on the Brain",
      authorName: "Elena V.",
      rating: 5,
      reviewTitle: "NASA enemies-to-lovers perfection",
      content: "Bee Königswasser's love for Marie Curie and her cat-loving soul spoke straight to my heart. Levi Ward's secret devotion had me clutching my kindle at 2 AM. An unforgettable read!",
      date: "October 14, 2026",
      verifiedReader: true
    },
    {
      id: "rev-4",
      bookId: "below-zero",
      bookTitle: "Below Zero",
      authorName: "Thomas Wright",
      rating: 4,
      reviewTitle: "Short, punchy, and wildly cozy",
      content: "Forced proximity in Antarctica with your longtime rival who braved a blizzard to rescue you? Sign me up. The banter is razor-sharp and the pacing is effortless.",
      date: "September 18, 2026",
      verifiedReader: true
    }
  ],
  faqs: [
    {
      id: "faq-publisher",
      category: "publishing",
      question: "Who publishes Ali Hazelwood's books?",
      answer: "Ali Hazelwood's novels and novellas are published by Berkley, a major division and imprint of Penguin Random House LLC. Her audiobooks are co-published with Penguin Audio."
    },
    {
      id: "faq-reading-order",
      category: "reading-order",
      question: "What is the recommended reading order for Ali Hazelwood books?",
      answer: "Most of Ali Hazelwood's contemporary STEM novels are standalone romances set within the shared STEM Romance Universe. You can read them in publication order: The Love Hypothesis (2021), Love on the Brain (2022), Love, Theoretically (2023), and Not in Love (2024). Her paranormal romance Bride (2024) is the start of an independent fantasy series."
    },
    {
      id: "faq-bio-phd",
      category: "biography",
      question: "Is Ali Hazelwood a real neuroscientist?",
      answer: "Yes! Ali Hazelwood holds a Ph.D. in Neuroscience and worked as a university professor for approximately three years conducting cognitive neuroscience research before transitioning to write full-time in 2022."
    },
    {
      id: "faq-where-to-buy",
      category: "books",
      question: "Where can readers buy official and signed copies of Ali Hazelwood books?",
      answer: "Official paperback, hardcover, ebook, and audiobook editions are available through major retailers including Amazon, Barnes & Noble, Kobo, Bookshop.org, Apple Books, and independent bookstores. Signed copies and bookplates are distributed during official indie bookstore tours."
    }
  ],
  blogPosts: [
    {
      id: "post-cover-reveal-2027",
      title: "Title & Cover Reveal: When Science & Magic Collide!",
      category: "Cover Reveal",
      date: "November 4, 2026",
      authorByline: "Ali Hazelwood",
      readTime: "3 min read",
      excerpt: "I am vibrating with excitement to finally unveil the official illustrated cover and title of my upcoming 2027 novel! Here is the inspiration behind the art and couple.",
      content: [
        "I have been keeping this secret bottled up inside my laboratory for eighteen whole months, and today my publisher finally gave me the green light to scream about it on the internet!",
        "My next full-length book is officially titled 'The Resonance Equation,' featuring a grumpy materials physicist and an eccentric architectural botanist who accidentally share a greenhouse in the Pacific Northwest.",
        "The illustrated jacket art was created by the genius Lilith Drake, complete with blooming bioluminescent ferns, beaker mugs, and a brooding six-foot-four hero who looks like he has not slept since 2019. Pre-orders are now officially live at all major retailers!"
      ],
      comments: [
        {
          id: "c-1",
          author: "Maya Chen",
          date: "November 4, 2026 at 2:15 PM",
          content: "The cover illustration is breathtaking!! Immediately pre-ordering on Bookshop.org!"
        },
        {
          id: "c-2",
          author: "Elena Rostova",
          date: "November 4, 2026 at 4:40 PM",
          content: "A grumpy materials physicist? You already know this is going to be my entire personality in 2027."
        }
      ]
    },
    {
      id: "post-writing-routine",
      title: "Behind the Desk: Coffee, Cats, and Battling Word Counts",
      category: "Writing Diary",
      date: "October 18, 2026",
      authorByline: "Ali Hazelwood",
      readTime: "5 min read",
      excerpt: "People often ask how I transitioned from running neuroscience neuro-imaging experiments to drafting 90,000-word romantic manuscripts. Here is my candid daily routine.",
      content: [
        "There is a widespread myth that full-time writing consists of sitting elegantly at a mahogany desk while sipping chamomile tea and waiting for divine inspiration to strike. In reality, my process involves drinking aggressive amounts of cold brew, getting trapped beneath a sleeping 14-pound tuxedo cat, and staring at a blank screen questioning every life choice since 2011.",
        "My golden rule is 'drafting without judgment.' If I let my inner academic peer-reviewer into the room while writing the first draft, Chapter 1 would never be finished. I aim for 1,500 words before noon, take a midday run, and spend evenings reading fanfiction or crocheting.",
        "To everyone working on their own manuscripts or thesis papers right now: keep putting words on the page. The messy first draft is the hardest part, but you can edit anything except a blank page."
      ],
      comments: [
        {
          id: "c-3",
          author: "Samira R.",
          date: "October 19, 2026 at 11:20 AM",
          content: "'You can edit anything except a blank page'—I needed to hear this today. Thank you Ali!"
        }
      ]
    },
    {
      id: "post-tour-announcement",
      title: "Fall Indie Bookstore Tour & Virtual Book Club Q&A",
      category: "Tour & Events",
      date: "September 28, 2026",
      authorByline: "Ali Hazelwood",
      readTime: "2 min read",
      excerpt: "Pack your tote bags! I am heading on a 6-city tour of independent bookstores across the Northeast and Midwest, with signed bookplates and exclusive swag.",
      content: [
        "I could not be more thrilled to announce my in-person bookstore appearances this fall! Getting to meet readers, sign your dog-eared paperbacks, and chat about our favorite brooding heroes is hands-down the highlight of author life.",
        "Tour stops will include Boston (Brookline Booksmith), New York (The Strand), Chicago (Women & Children First), and Minneapolis (Magers & Quinn). Every ticket includes a hardcover copy and a custom STEM art print.",
        "For international readers and those who cannot make the in-person dates, we are also hosting a global virtual livestream book club on Crowdcast with live Q&A. See you there!"
      ],
      comments: []
    }
  ],
  extras: [
    {
      id: "bonus-tlh-pov",
      title: "The Love Hypothesis: Adam's POV of Chapter 16",
      category: "Bonus Chapter",
      description: "Experience the pivotal hotel conference scene entirely from Adam Carlsen's perspective.",
      readTime: "8 min read",
      content: "Adam Carlsen had prepared for almost every contingency in his academic life: failed grants, stubborn peer reviewers, and statistical anomalies. What he had not prepared for was sharing a king-sized hotel bed with Olive Smith while pretending to be asleep."
    },
    {
      id: "stem-playlist",
      title: "Official STEM Romance Writing Playlist",
      category: "Playlist",
      description: "The moody indie pop and Taylor Swift tracks that sound-tracked the writing of The Love Hypothesis and Love on the Brain.",
      readTime: "45 tracks",
      content: "1. The 1 - Taylor Swift\n2. Ribs - Lorde\n3. Scientists in Love - Florence & The Machine\n4. Electric - Alina Baraz\n5. Supercut - Lorde\n6. Daylight - Taylor Swift"
    },
    {
      id: "book-club-guide",
      title: "Book Club Kit & Discussion Questions",
      category: "Book Club",
      description: "Ten conversation starters, themed cocktail recipes (The Bunsen Burner & The Alpha Werewolf), and printable bookmarks.",
      readTime: "PDF printable",
      content: "Discussion Questions:\n1. How does Olive's fear of abandonment shape her choices in Stanford's lab?\n2. In what ways does Adam challenge traditional academic hierarchy?\n3. Which scientific metaphor resonated most with your own life?"
    }
  ],
  contactSettings: {
    email: "studio@alihazelwood.com",
    publicityName: "Penguin Random House Publicity",
    publicityEmail: "publicity@penguinrandomhouse.com",
    officeHours: "Mon – Fri · 10:00 AM – 5:00 PM EST",
    location: "New York & Writing Studio",
    clubNote: "Virtual visits and Q&A sessions are scheduled subject to author writing deadlines. Please specify your club dates in the message form.",
    publisherNote: "Ali Hazelwood's catalog is officially published worldwide by Berkley, an imprint of Penguin Random House LLC. Audiobooks are produced and distributed by Penguin Audio.",
    principlesIntro: "Every story begins with a set of convictions about curiosity, empathy, and the communities built around books.",
    copyrightText: "Ali Hazelwood. All rights reserved.",
    termsText: "All literary works, book descriptions, character excerpts, and cover imagery featured on this website are protected under copyright by the author and respective publishing houses.\n\nReproduction or distribution of text excerpts or downloadable extras without authorization is prohibited.",
    privacyText: "If you subscribe to the author newsletter or leave a reader review, your details are used solely for displaying community feedback and delivering announcements. We never sell or share reader details with third parties."
  },
  pageCopy: {
    exploreKicker: "Explore Pages",
    exploreHeading: "Inside the Author Studio",
    exploreTestimonialsLink: "Explore Photo Gallery",
    exploreAboutLabel: "About, Education & Family",
    exploreAboutSubtitle: "Official biography, notable works, academic background & family.",
    exploreBooksLabel: "Books & Catalog",
    exploreBooksSubtitle: "Published novels, publisher editions, ISBNs & reader reviews.",
    exploreGalleryLabel: "Gallery",
    exploreGallerySubtitle: "Moments from book tours, studio mornings & official portraits.",
    exploreContactLabel: "Contact & Press",
    exploreContactSubtitle: "Media inquiries, literary rights & book club invitations.",
    aboutKicker: "Biography",
    aboutHeading: "About Ali Hazelwood",
    aboutFactsHeading: "Fast Facts & Reference",
    aboutEduKicker: "Credentials & Heritage",
    aboutEduHeading: "Education & Parents",
    aboutAuthorityHeading: "Notable Works, Publishers & Topics",
    aboutInspKicker: "Creative Roots",
    aboutInspHeading: "My Inspirations",
    booksKicker: "Bibliography",
    booksHeading: "Books & Stories",
    booksSubtext: "Contemporary STEM romantic comedies and dark paranormal urban fantasies featuring fierce women in science, brooding academic rivals, and happily-ever-afters.",
    newsletterKicker: "Newsletter",
    newsletterDisclaimer: "No spam. Unsubscribe anytime.",
    reviewsKicker: "Reader Community",
    reviewsHeading: "Reader Reviews & Ratings",
    reviewsSubtext: "Authentic reviews and thoughts from readers worldwide. Anyone can leave a rating—no account or login required.",
    reviewsCountNote: "Public submissions open to all readers worldwide.",
    blogsKicker: "Journal & Blogs",
    blogsHeading: "From the Writing Desk",
    campaignsKicker: "Advocacy & Community",
    campaignsHeading: "Campaigns & Initiatives",
    campaignsSubtext: "Author-led literacy initiatives, independent bookstore collaborations, and mentorship programs supporting women in science and debut writers.",
    activitiesKicker: "Appearances & Talks",
    activitiesHeading: "Activities, Panels & Workshops",
    activitiesSubtext: "Recent speaking engagements, campus STEM lectures, bookstore conversations, and international reader events.",
    galleryKicker: "Memories & Moments",
    galleryHeading: "Photo Gallery",
    gallerySubtext: "Snapshots from bookstore signings, quiet mornings at the writing desk, campus literacy drives, and speaking panels.",
    principlesKicker: "Creative Philosophy",
    principlesHeading: "Guiding Principles",
    principlesInspKicker: "Mentors & Influences",
    principlesInspHeading: "My Inspirations",
    testimonialsKicker: "Praise & Endorsements",
    testimonialsHeading: "Testimonials & Critical Acclaim",
    testimonialsSubtext: "Reflections from fellow novelists, literary critics, and readers worldwide.",
    extrasKicker: "Reader Hub",
    extrasHeading: "Bonus Content & Extras",
    faqHeading: "Frequently Asked Questions",
    faqPublisherHeading: "Official Editions & Publisher",
    contactKicker: "Inquiries",
    contactHeading: "Get in Touch",
    contactDeskLabel: "Studio & General Desk",
    contactRepLabel: "Literary Representation",
    contactPublicityLabel: "Publicity & Media",
    contactClubsLabel: "Book Clubs & Events"
  }
};
