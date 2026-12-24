import { BirthdayConfig, MemoryCategory, MemoryItem, MemoryLayout } from '../types/birthday';

/**
 * CENTRAL BIRTHDAY PERSONALIZATION CONFIG
 * ----------------------------------------
 * Edit names, messages, captions, story chapters, reasons, or letter lines here,
 * OR use the in-browser "Customize" studio button in the bottom-left corner!
 *
 * To replace photos without editing code:
 * Drop your images into `/public/images/memories/` as `memory-01.jpg` ... `memory-30.jpg`
 * (or edit `/public/images/memories/manifest.json` to add 30, 40, or more photos).
 */

const DEFAULT_MEMORY_CAPTIONS: Array<{
  caption: string;
  dateLabel: string;
  category: MemoryCategory;
  layout: MemoryLayout;
  favorite?: boolean;
  focusX?: number;
  focusY?: number;
}> = [
  { caption: 'Walking hand in hand beneath sunlit garden roses—where our story quietly began.', dateLabel: 'First Walk', category: 'Milestones', layout: 'portrait', favorite: true, focusX: 50, focusY: 26 },
  { caption: 'Toasting together on a warm evening terrace overlooking coastal twilight lights.', dateLabel: 'Balcony Toast', category: 'Cozy Dates', layout: 'portrait', favorite: true, focusX: 52, focusY: 28 },
  { caption: 'Sharing iced lattes and effortless laughter beside a rainy cafe window.', dateLabel: 'First Conversation', category: 'Cozy Dates', layout: 'portrait', favorite: true, focusX: 50, focusY: 32 },
  { caption: 'A thousand glowing lanterns rising softly into the night beside calm water.', dateLabel: 'Lantern Night', category: 'Adventures', layout: 'wide', favorite: true, focusX: 50, focusY: 38 },
  { caption: 'Resting forehead to forehead beneath warm string lights where the world goes quiet.', dateLabel: 'Quiet Magic', category: 'Little Moments', layout: 'portrait', favorite: true, focusX: 50, focusY: 28 },
  { caption: 'Warm hands intertwined in golden evening sunlight—my safest place to stay.', dateLabel: 'Always Us', category: 'Little Moments', layout: 'landscape', favorite: true, focusX: 50, focusY: 48 },
  { caption: 'Tucked under fairy lights with warm cocoa and calm laughter after dusk.', dateLabel: 'Starlit Picnic', category: 'Cozy Dates', layout: 'landscape', favorite: true, focusX: 48, focusY: 28 },
  { caption: 'City carnival lights spinning softly beneath lavender twilight skies.', dateLabel: 'Twilight Lights', category: 'Adventures', layout: 'portrait', focusX: 50, focusY: 36 },
  { caption: 'Your smile glowing brighter than the sparkler in warm twilight bokeh.', dateLabel: 'Radiant Smile', category: 'Milestones', layout: 'portrait', favorite: true, focusX: 46, focusY: 28 },
  { caption: 'Sharing one umbrella on glistening cobblestones during gentle evening rain.', dateLabel: 'Rainy Stroll', category: 'Cozy Dates', layout: 'portrait', favorite: true, focusX: 50, focusY: 26 },
  { caption: 'Dancing barefoot under warm terrace string lights overlooking the moonlit bay.', dateLabel: 'Slow Dance', category: 'Milestones', layout: 'wide', favorite: true, focusX: 54, focusY: 28 },
  { caption: 'Golden hour light catching your natural warmth and gentle sunlit smile.', dateLabel: 'Sunlit Hour', category: 'Little Moments', layout: 'portrait', favorite: true, focusX: 48, focusY: 26 },
  { caption: 'Laughing together in gentle pastel surf looking ahead at every tomorrow.', dateLabel: 'Horizon Ahead', category: 'Milestones', layout: 'portrait', favorite: true, focusX: 50, focusY: 26 },
  { caption: 'Effortless joyful laughter amidst blooming soft blush garden roses.', dateLabel: 'Rose Garden', category: 'Little Moments', layout: 'portrait', favorite: true, focusX: 50, focusY: 28 },
  { caption: 'Golden sunset road trip along the coast with warm sunbeams on your face.', dateLabel: 'Coastal Drive', category: 'Adventures', layout: 'landscape', favorite: true, focusX: 50, focusY: 30 },
  { caption: 'Soft morning sunlight by the linen window cradling fresh blush and ivory roses.', dateLabel: 'Morning Roses', category: 'Milestones', layout: 'portrait', favorite: true, focusX: 50, focusY: 24 },
  { caption: 'Pink twilight painting the shore while we walked side by side without rushing.', dateLabel: 'Pastel Shore', category: 'Adventures', layout: 'landscape', focusX: 50, focusY: 44 },
  { caption: 'Beneath drifting petals along our favourite quiet blossom path.', dateLabel: 'Blossom Arch', category: 'Little Moments', layout: 'portrait', focusX: 50, focusY: 35 },
  { caption: 'A soft blanket beneath endless evening stars and warm fairy lights.', dateLabel: 'Night Sky', category: 'Adventures', layout: 'landscape', focusX: 50, focusY: 55 },
  { caption: 'Two iced lattes and warm croissants while watching raindrops trace the glass.', dateLabel: 'Morning Table', category: 'Cozy Dates', layout: 'square', focusX: 50, focusY: 50 },
  { caption: 'Soft candlelight and city twilight waiting just for the two of us.', dateLabel: 'Candlelit Table', category: 'Cozy Dates', layout: 'portrait', focusX: 50, focusY: 55 },
  { caption: 'Late-night city rain bokeh glowing softly past the windshield beside you.', dateLabel: 'Midnight Drive', category: 'Cozy Dates', layout: 'landscape', focusX: 50, focusY: 48 },
  { caption: 'Golden sparks dancing through warm evening air on one of our favourite nights.', dateLabel: 'Evening Sparks', category: 'Milestones', layout: 'portrait', focusX: 46, focusY: 28 },
  { caption: 'Smiling together beneath blooming white and pink garden vines.', dateLabel: 'Garden Stroll', category: 'Little Moments', layout: 'portrait', focusX: 50, focusY: 32 },
  { caption: 'Warm conversation across the cafe table where hours melted into minutes.', dateLabel: 'Cafe Laughter', category: 'Cozy Dates', layout: 'landscape', focusX: 50, focusY: 34 },
  { caption: 'Closer still as soft ocean waves hush beneath rose-tinted clouds.', dateLabel: 'Sunset Embrace', category: 'Adventures', layout: 'portrait', focusX: 50, focusY: 26 },
  { caption: 'Morning grace, soft linen light, and sweet roses held close.', dateLabel: 'Gentle Light', category: 'Little Moments', layout: 'portrait', focusX: 50, focusY: 28 },
  { caption: 'Warm eyes meeting across candlelight with the calm bay twinkling below.', dateLabel: 'Evening Gaze', category: 'Cozy Dates', layout: 'portrait', focusX: 50, focusY: 30 },
  { caption: 'Soft whispers and peaceful smiles underneath glowing amber bulbs.', dateLabel: 'Amber Glow', category: 'Little Moments', layout: 'portrait', focusX: 50, focusY: 30 },
  { caption: 'Today, tomorrow, and every birthday to come—holding you close in the dance.', dateLabel: 'Forever Dance', category: 'Milestones', layout: 'portrait', favorite: true, focusX: 50, focusY: 28 },
];

export const DEFAULT_MEMORIES: MemoryItem[] = DEFAULT_MEMORY_CAPTIONS.map((meta, index) => {
  const num = String(index + 1).padStart(2, '0');
  return {
    id: `memory-${num}`,
    src: `/images/memories/memory-${num}.jpg`,
    caption: meta.caption,
    dateLabel: meta.dateLabel,
    category: meta.category,
    layout: meta.layout,
    favorite: meta.favorite,
    focusX: meta.focusX,
    focusY: meta.focusY,
  };
});

export const defaultBirthdayConfig: BirthdayConfig = {
  herName: 'My Love',
  senderName: 'Always Yours',
  photoMood: 'warm-cinema',
  welcome: {
    editionLabel: 'Birthday Edition',
    dateLabel: 'December 2026',
    eyebrow: 'Private Collection',
    headline: 'Something Beautiful Is Waiting For You...',
    subheadline: 'A little world, created just for you.',
    buttonLabel: 'Open Your Surprise ❤️',
    footerNote: 'Interactive 3D photographs, personal memories, and a letter written for today.',
    image: '/images/memories/memory-05.jpg',
  },
  header: {
    brandLabel: 'Personal Edition',
    navLabels: {
      overview: 'Overview',
      memories: 'Memories',
      story: 'Story',
      letter: 'Letter',
      notes: 'Notes',
      finale: 'Finale',
    },
  },
  hero: {
    badge: 'Celebrating You Today',
    title: 'Happy Birthday, My Love ❤️',
    subtitle: 'Today is special because the world was blessed with someone as beautiful as you.',
    cakeWishPrompt: 'Tap the glowing candles to make a birthday wish',
    wishedMessage: 'Wishing you a year filled with calm mornings, new places, and everything you hope for.',
    primaryImage: '/images/memories/memory-09.jpg',
    secondaryImage: '/images/memories/memory-02.jpg',
    filmstripLine1: 'Happy',
    filmstripLine2: 'Birthday',
    filmstripAccent: 'Sweety',
    filmstripLoveMessage:
      'In every quiet laugh, every stolen glance, and every ordinary day beside you, you make my whole world feel effortlessly magical. Happy Birthday, my love.',
  },
  memoriesSection: {
    eyebrow: 'Gallery Of Us',
    title: 'Our Beautiful Memories',
    subtitle: 'Every photograph holds a heartbeat, a laugh, and a moment I never want to forget.',
    items: DEFAULT_MEMORIES,
  },
  storySection: {
    eyebrow: 'Motion Picture Of Us',
    title: 'Our Story',
    subtitle: 'Six chapters of how two hearts became one unforgettable world.',
    chapters: [
      {
        id: 'chapter-1',
        chapterNumber: 'Chapter I',
        title: 'The Beginning.',
        dateOrMood: 'Where destiny quietly stepped in',
        narrative:
          'Before I even knew what was happening, you stepped into my life walking beside me and softly changed the lighting of my entire world. Everything before you suddenly felt like a prelude.',
        quote: 'Some people arrive quietly and suddenly become your whole sky.',
        image: '/images/memories/memory-01.jpg',
      },
      {
        id: 'chapter-2',
        chapterNumber: 'Chapter II',
        title: 'The First Conversation.',
        dateOrMood: 'Hours felt like seconds',
        narrative:
          'Sitting across from you over warm coffee while rain traced the window, I realized how effortless it felt talking to you—like my heart had already known yours for lifetimes.',
        quote: 'One conversation was all it took to realize you were extraordinary.',
        image: '/images/memories/memory-03.jpg',
      },
      {
        id: 'chapter-3',
        chapterNumber: 'Chapter III',
        title: 'The Beautiful Moments.',
        dateOrMood: 'Magic woven into ordinary days',
        narrative:
          'Quiet glances underneath string lights, shared umbrellas in evening rain, sunlit drives, and effortless laughter. With you, even silence feels warm and safe.',
        quote: 'With you, ordinary moments wear a quiet kind of gold.',
        image: '/images/memories/memory-05.jpg',
      },
      {
        id: 'chapter-4',
        chapterNumber: 'Chapter IV',
        title: 'The Unforgettable Memories.',
        dateOrMood: 'Frames etched forever in time',
        narrative:
          'Drifting glowing lanterns above calm evening waters, balcony toasts, and slow dances beneath warm twilight skies—every adventure beside you feels like a cinema scene.',
        quote: 'You are every favourite photograph I keep inside my heart.',
        image: '/images/memories/memory-04.jpg',
      },
      {
        id: 'chapter-5',
        chapterNumber: 'Chapter V',
        title: 'Every Little Reason I Love You.',
        dateOrMood: 'A million tiny galaxies in you',
        narrative:
          'It is your gentle eyes, the way your face lights up with a radiant smile in warm twilight, your kindness toward everyone around you, and how safe my heart feels in yours.',
        quote: 'I fell in love with a thousand little things you do without even noticing.',
        image: '/images/memories/memory-09.jpg',
      },
      {
        id: 'chapter-6',
        chapterNumber: 'Chapter VI',
        title: 'Our Beautiful Journey Ahead.',
        dateOrMood: 'Endless tomorrows together',
        narrative:
          'As radiant as every memory behind us has been, my favourite part is knowing how many sunlit shores, birthdays, dreams, and quiet mornings are still waiting ahead of us.',
        quote: 'The best chapters of our love story are the ones we haven’t lived yet.',
        image: '/images/memories/memory-13.jpg',
      },
    ],
  },
  letterSection: {
    eyebrow: 'Sealed With Love',
    title: 'A Letter From My Heart',
    envelopeHint: 'Click the wax seal to open your letter',
    greeting: 'To the most beautiful person in my world,',
    paragraphs: [
      'I don’t know how to explain how much happiness you bring into my life.',
      'You make ordinary days feel special, simple moments feel magical and my world feel more beautiful just by being in it.',
      'I may not always have the perfect words to express my feelings, but I hope you always know how special you are to me.',
      'Thank you for every smile, every memory, every little moment and every reason you give me to be happy.',
      'Today, I wish you endless happiness, beautiful dreams and everything your heart desires.',
      'No matter how many birthdays come and go, I hope I get to celebrate many more of them with you.',
      'Happy Birthday, My Love.',
    ],
    closing: 'You are my favourite part of this beautiful story. ❤️',
    signature: 'Forever & Always Yours',
  },
  reasonsSection: {
    eyebrow: 'Touch The Crystal Heart',
    title: 'Reasons Why I Love You',
    subtitle: 'Tap the glowing 3D heart to reveal each reason, one heartbeat at a time.',
    heartPrompt: 'Tap the glowing heart',
    featuredImages: [
      '/images/memories/memory-09.jpg',
      '/images/memories/memory-14.jpg',
      '/images/memories/memory-12.jpg',
      '/images/memories/memory-16.jpg',
      '/images/memories/memory-05.jpg',
      '/images/memories/memory-06.jpg',
      '/images/memories/memory-15.jpg',
      '/images/memories/memory-13.jpg',
    ],
    reasons: [
      { id: 'r1', title: 'Your beautiful smile.', detail: 'It melts away every shadow of a hard day the moment it appears.', image: '/images/memories/memory-09.jpg' },
      { id: 'r2', title: 'The way you make me happy.', detail: 'Just hearing your voice makes everything feel lighter and warmer.', image: '/images/memories/memory-14.jpg' },
      { id: 'r3', title: 'Your cute little expressions.', detail: 'Every tiny reaction of yours steals my heart all over again.', image: '/images/memories/memory-12.jpg' },
      { id: 'r4', title: 'The way you care.', detail: 'Your softness and thoughtfulness make everyone lucky just to know you.', image: '/images/memories/memory-16.jpg' },
      { id: 'r5', title: 'The memories we create.', detail: 'Whether grand adventures or quiet evenings, everything shines with you.', image: '/images/memories/memory-04.jpg' },
      { id: 'r6', title: 'The happiness you bring into my life.', detail: 'You turned my everyday routine into something I wake up smiling for.', image: '/images/memories/memory-15.jpg' },
      { id: 'r7', title: 'Simply because you are YOU.', detail: 'Unfiltered, radiant, wonderfully genuine, and completely irreplaceable.', image: '/images/memories/memory-27.jpg' },
      { id: 'r8', title: 'The warmth in your eyes.', detail: 'Looking at you feels like coming home after a long journey.', image: '/images/memories/memory-28.jpg' },
      { id: 'r9', title: 'Your infectious laughter.', detail: 'My favourite melody in the entire world, always.', image: '/images/memories/memory-03.jpg' },
      { id: 'r10', title: 'How you inspire me.', detail: 'Loving you makes me want to become a gentler, braver, better person.', image: '/images/memories/memory-01.jpg' },
      { id: 'r11', title: 'Your hand fitting into mine.', detail: 'As if the universe designed us to walk side by side.', image: '/images/memories/memory-06.jpg' },
      { id: 'r12', title: 'Our future together.', detail: 'Every dream I picture has you standing right beside me.', image: '/images/memories/memory-13.jpg' },
    ],
  },
  surpriseSection: {
    eyebrow: 'One Last Gift',
    teaserTitle: 'Wait... I have one more surprise for you.',
    tapHint: 'Tap the glowing gift box to unwrap your surprise',
    mainMessage:
      'If I could choose one person to make a thousand beautiful memories with, I would choose you. Every single time.',
    closingHeadline: 'Happy Birthday, My Forever Favourite Person. ❤️',
  },
  finaleSection: {
    headline: 'With All My Love, Always. ❤️',
    subtext: 'Thank you for being the magic in my world. May this year wrap you in endless joy.',
    replayLabel: 'Replay Our Beautiful Story',
    image: '/images/memories/memory-11.jpg',
  },
  music: {
    trackTitle: 'Soft Felt Piano',
    customAudioUrl: '',
  },
};
