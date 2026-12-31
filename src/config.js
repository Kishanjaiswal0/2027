// =====================================================================
//  Sham ♥ Khushi — New Year 2027 Gift Configuration
//  Edit names, messages, captions, love notes, and file paths right here!
// =====================================================================

export const CONFIG = {
  names: {
    me: 'Sham',
    partner: 'Khushi',
    coupleLabel: 'Sham ♥ Khushi',
  },

  yearFrom: '2026',
  yearTo: '2027',

  // Media paths inside /public
  media: {
    guitar: '/guitar.mp3',
    music: '/music.mp3',
    door: '/door.mp3',
    musicVolume: 0.5,
    songCue: 41, // Jump to 41s with a short crossfade when "I love you bachcha" appears
  },

  // Photos 1-3 appear in the 2026 Gallery.
  // Photos 4-6 appear in the 2027 Cake Room.
  // ALL 11 photos (photo1.jpg - photo11.jpg) appear in the "Our Memories" gallery!
  // Every photo keeps its exact original width/height proportions without stretching or cropping.
  photos: [
    {
      id: 'photo1',
      scene: 'gallery',
      src: '/photo1.jpg',
      aspect: 461 / 1024,
      title: 'Golden Sky, Brightest Smile',
      date: 'Memory 01 • 2026',
      note: 'Even the sunset clouds stopped to admire how effortlessly you light up a quiet evening.',
    },
    {
      id: 'photo2',
      scene: 'gallery',
      src: '/photo2.jpg',
      aspect: 576 / 1024,
      title: 'My Favourite Soft Smile',
      date: 'Memory 02 • 2026',
      note: 'One look at this smile and every tired moment from my whole week disappears.',
    },
    {
      id: 'photo3',
      scene: 'gallery',
      src: '/photo3.jpg',
      aspect: 576 / 1024,
      title: 'Right Beside You',
      date: 'Memory 03 • 2026',
      note: 'No matter how busy the world gets, my favourite place in 2026 was always right next to you.',
    },
    {
      id: 'photo4',
      scene: 'room2027',
      src: '/photo4.jpg',
      aspect: 576 / 1024,
      title: 'Pure Sunshine',
      date: 'Memory 04 • Into 2027',
      note: 'Yellow, gold, and unstoppable grace — you make every ordinary day feel like a festival.',
    },
    {
      id: 'photo5',
      scene: 'room2027',
      src: '/photo5.jpg',
      aspect: 576 / 1024,
      title: 'Dancing Through Life',
      date: 'Memory 05 • Into 2027',
      note: 'I want a thousand more festive nights, silly laughs, and dances with you in 2027.',
    },
    {
      id: 'photo6',
      scene: 'room2027',
      src: '/photo6.jpg',
      aspect: 1024 / 576,
      title: 'Always Us',
      date: 'Memory 06 • Into 2027',
      note: 'Two hearts, one quiet little smile, and a brand-new year waiting just for us.',
    },
    {
      id: 'photo7',
      scene: 'memories',
      src: '/photo7.jpg',
      aspect: 1024 / 576,
      title: 'Close-Up Magic',
      date: 'Memory 07 • Our Memories',
      note: 'That soft sideways smile still steals my breath every single time I see it.',
    },
    {
      id: 'photo8',
      scene: 'memories',
      src: '/photo8.jpg',
      aspect: 576 / 1024,
      title: 'Playful Little Wink',
      date: 'Memory 08 • Our Memories',
      note: 'Nobody pulls off cute and mischievous quite as effortlessly as you do.',
    },
    {
      id: 'photo9',
      scene: 'memories',
      src: '/photo9.jpg',
      aspect: 576 / 1024,
      title: 'Festive Evening Glow',
      date: 'Memory 09 • Our Memories',
      note: 'Sparkling jewellery, festive sticks, and the brightest eyes in the whole courtyard.',
    },
    {
      id: 'photo10',
      scene: 'memories',
      src: '/photo10.jpg',
      aspect: 576 / 1024,
      title: 'My Favourite Goofball',
      date: 'Memory 10 • Our Memories',
      note: 'Promise me we will keep being silly together long after we both turn grey.',
    },
    {
      id: 'photo11',
      scene: 'memories',
      src: '/photo11.jpg',
      aspect: 1024 / 576,
      title: 'Peace in One Frame',
      date: 'Memory 11 • Our Memories',
      note: 'Your head resting close, quiet laughter, and everything I ever wished for right here.',
    },
    {
      id: 'photo12',
      scene: 'memories',
      src: '/photo12.jpg',
      aspect: 1024 / 576,
      title: 'Quiet Late-Night Smile',
      date: 'Memory 12 • Our Memories',
      note: 'Some moments need no noise at all — just you, me, and the warmth right beside us.',
    },
    {
      id: 'photo13',
      scene: 'memories',
      src: '/photo13.jpg',
      aspect: 1024 / 576,
      title: 'Our Silly Side',
      date: 'Memory 13 • Our Memories',
      note: 'I love how effortlessly we go from soft and sweet to total goofy chaos.',
    },
    {
      id: 'photo14',
      scene: 'memories',
      src: '/photo14.jpg',
      aspect: 576 / 1024,
      title: 'Hearts Around Us',
      date: 'Memory 14 • Our Memories',
      note: 'Honestly, the filter only showed what my heart is already doing whenever you are close.',
    },
    {
      id: 'photo15',
      scene: 'memories',
      src: '/photo15.jpg',
      aspect: 1024 / 576,
      title: 'Daydreaming With You',
      date: 'Memory 15 • Our Memories',
      note: 'Every chin-on-hand moment with you turns an ordinary afternoon into my favourite memory.',
    },
    {
      id: 'photo16',
      scene: 'memories',
      src: '/photo16.jpg',
      aspect: 576 / 1024,
      title: 'Pixels to Forever',
      date: 'Memory 16 • Our Memories',
      note: 'No matter how you frame it, my favourite view in every year is always us.',
    },
  ],

  // Short sweet sticky/framed love notes on the 2026 Gallery walls (easy to edit!)
  loveNotes: [
    'Thank you for being\nmy calm in 2026. ♥',
    'Your laugh is my\nfavourite song.',
    'Still falling for you,\nevery single day.',
    'Here is to more\nlate-night talks.',
    'You make home feel\nlike a person.',
    '2026 was sweet\nbecause of you.',
  ],

  // Editable love letter inside the sealed envelope in the 2027 Room
  letter: {
    title: 'A Little Letter for You',
    greeting: 'My dearest Khushi,',
    paragraphs: [
      'As 2026 gently closes its door, I wanted to build a tiny world just for the two of us — filled with your smile, the warmth of our memories, and every promise I want to keep in 2027.',
      'Thank you for the soft kindness you carry, the laughter that turns ordinary hours into treasures, and the way holding your hand makes everything feel right.',
      'I do not know every surprise the new year will bring, but I know the best part of it already: waking up to love you, cheer for you, annoy you a little, and choose you all over again.',
      'Happy New Year, my love. May 2027 be gentle, bright, and full of us.',
    ],
    signOff: 'Forever yours,',
    signature: 'Sham ♥',
  },

  // Copy shown across the four scenes
  copy: {
    loadingTitle: 'A New Year Gift',
    loadingSubtitle: 'For Khushi, from Sham',
    tapToBegin: 'Tap to Begin',

    islandCaption: 'Just you, me and the last hours of the year.',
    islandTitle: "Khushi's Island",
    villaDoorButton: 'Enter our villa',
    heartHeader: 'Sham ♥ Khushi',

    galleryTitle: '2026 — Our Little Gallery',
    galleryHint: 'Walk around to see our memories, then step through the blue door.',
    doorLabel: 'Almost midnight',
    doorButton: 'Almost midnight — Step out',

    countdownPrompt: 'Hold my hand. Count with me.',
    countdownCelebrate: 'Happy New Year Bachcha',
    countdownSub: 'Welcome to 2027, my love ♥',
    countdownNextButton: 'Enter 2027',

    roomTitle: '2027 — Just Us',
    roomHint: 'Check our photos, open the letter, and cut the cake!',
    memoriesDoorLabel: 'Our Memories',
    memoriesDoorButton: 'Enter Our Memories',
    memoriesTitle: 'Our Memories',
    rooftopDoorLabel: 'Rooftop Stars',
    rooftopDoorButton: 'Step onto the rooftop',
    portalButton: 'Step onto the rooftop',

    fireworksCaption: 'Eyes on the sky, Khushi',
    fireworksTextLines: ['I love', 'you', 'bachcha'],
    fireworksSolidLine1: 'I love you',
    fireworksSolidLine2: 'bachcha',

    photoButton: 'Look at this picture',
    letterButton: 'Read the letter',
    cakeButton: 'Cut the New Year cake',

    cakeLabel: 'Sham ♥ Khushi',
    cakeSteps: [
      {
        stage: 'blow',
        speaker: 'Sham',
        bubble: 'Make a wish first, Khushi! Blow the candles with me… 3, 2, 1… whoosh! 🕯️',
        caption: 'Wish made for 2027',
      },
      {
        stage: 'feed',
        speaker: 'Sham',
        bubble: 'First bite always goes to you, birthday-level royalty. Open up! 🍰',
        caption: 'Sharing the very first bite',
      },
      {
        stage: 'cream',
        speaker: 'Khushi',
        bubble: 'Hey! You put cream right on my nose! 😂♥',
        caption: 'Oops… a little cream on the nose',
      },
      {
        stage: 'done',
        speaker: 'Sham',
        bubble: 'Still the cutest thing I have ever seen. Happy 2027, my love! ♥',
        caption: 'Sweetest start to 2027',
      },
    ],

    balconyTitle: '2027 — Under the Sky',
    balconyFinalLine: 'Every day of 2027, I choose you.',
    balconySub: 'Happy New Year, Khushi ♥ — Sham',

    wishes: [
      'A thousand cozy sunsets with you in 2027 ✨',
      'More laughter, more food dates, more us ♥',
      'May every dream in your heart bloom brightly this year 🌸',
      'Safe travels, soft mornings, and endless hugs 🤍',
      'That we never stop dancing in the living room 💫',
    ],
  },

  // Button labels
  ui: {
    backTo2026: 'Back to 2026',
    exitHouse: 'Exit house',
    startAgain: 'Start again',
    playStory: 'Play our story',
    stopStory: 'Stop story',
    musicOn: 'Music on',
    musicOff: 'Music off',
    wish: 'Wish',
    hug: 'Hug',
    kiss: 'Kiss',
    dance: 'Dance',
    fireworks: 'Fireworks',
    back: 'Back',
  },
};
