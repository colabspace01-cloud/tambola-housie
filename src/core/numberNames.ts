import type { NumberNameEntry } from '@/types/voice';

const TELUGU_1_TO_19: ReadonlyArray<string> = [
  '',
  'ఒకటి',
  'రెండు',
  'మూడు',
  'నాలుగు',
  'ఐదు',
  'ఆరు',
  'ఏడు',
  'ఎనిమిది',
  'తొమ్మిది',
  'పది',
  'పదకొండు',
  'పన్నెండు',
  'పదమూడు',
  'పద్నాలుగు',
  'పదిహేను',
  'పదహారు',
  'పదిహేడు',
  'పద్దెనిమిది',
  'పందొమ్మిది',
];

const TELUGU_TENS: ReadonlyArray<string> = [
  '',
  'పది',
  'ఇరవై',
  'ముప్పై',
  'నలభై',
  'యాభై',
  'అరవై',
  'డెబ్బై',
  'ఎనభై',
  'తొంభై',
];

const TELUGU_TRANSLIT_1_TO_19: ReadonlyArray<string> = [
  '',
  'Okati',
  'Rendu',
  'Moodu',
  'Naalugu',
  'Aidu',
  'Aaru',
  'Edu',
  'Enimidi',
  'Tommidi',
  'Padi',
  'Padakondu',
  'Pannendu',
  'Padamoodu',
  'Padnaalugu',
  'Padihenu',
  'Padahaaru',
  'Padihedu',
  'Paddenimidi',
  'Pandommidi',
];

const TELUGU_TRANSLIT_TENS: ReadonlyArray<string> = [
  '',
  'Padi',
  'Iravai',
  'Muppai',
  'Nalabbhai',
  'Yaabhai',
  'Aravai',
  'Debbhai',
  'Enabhai',
  'Tombhai',
];

const ENGLISH_1_TO_19: ReadonlyArray<string> = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const ENGLISH_TENS: ReadonlyArray<string> = [
  '',
  'Ten',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

/** Classic traditional Indian Tambola / Housie nicknames (1–90). */
const CLASSIC_CALLS: Record<number, string> = {
  1: "Kelly's Eye — Number One",
  2: 'One Little Duck',
  3: 'Cup of Tea',
  4: 'Knock at the Door',
  5: 'Humpty Dumpty',
  6: 'In a Fix',
  7: 'Lucky Seven',
  8: 'One Fat Lady',
  9: "Doctor's Orders",
  10: 'A Big Fat Hen',
  11: 'Two Beautiful Legs',
  12: 'One Dozen',
  13: 'Unlucky for Some',
  14: "Valentine's Day",
  15: 'Yet to be Kissed',
  16: 'Sweet Sixteen',
  17: 'Dancing Queen',
  18: 'Coming of Age',
  19: 'Goodbye Teens',
  20: 'Blind Twenty',
  21: 'Key of the Door',
  22: 'Two Little Ducks',
  23: 'Thee and Me',
  24: 'Two Dozen',
  25: 'Duck and Dive',
  26: 'Republic Day',
  27: 'Gateway to Heaven',
  28: 'In a State',
  29: 'Rise and Shine',
  30: 'Dirty Gertie',
  31: 'Get Up and Run',
  32: 'Buckle My Shoe',
  33: 'All the Threes',
  34: 'Ask for More',
  35: 'Jump and Jive',
  36: 'Three Dozen',
  37: 'More than Eleven',
  38: 'Christmas Cake',
  39: 'Watch Your Waistline',
  40: 'Naughty Forty',
  41: 'Life Begins at Forty-One',
  42: 'Winnie the Pooh',
  43: 'Down on Your Knees',
  44: 'Droopy Drawers',
  45: 'Halfway There',
  46: 'Up to Tricks',
  47: 'Year of Independence',
  48: 'Four Dozen',
  49: 'Rise and Shine',
  50: 'Golden Jubilee',
  51: 'Tweak of the Thumb',
  52: 'Pack of Cards',
  53: 'Stuck in the Tree',
  54: 'Clean the Floor',
  55: 'All the Fives',
  56: 'Was She Worth It',
  57: 'Mutiny Year',
  58: 'Make Them Wait',
  59: 'Brighton Line',
  60: 'Five Dozen',
  61: "Baker's Bun",
  62: 'Turn the Screw',
  63: 'Tickle Me',
  64: 'Red Raw',
  65: 'Old Age Pension',
  66: 'Chakke pe Chakka',
  67: 'Made in Heaven',
  68: 'Saving Grace',
  69: 'Anyway Up',
  70: 'Lucky Blind',
  71: 'Bang on the Drum',
  72: 'Six Dozen',
  73: 'Queen Bee',
  74: 'Hit the Floor',
  75: 'Diamond Jubilee',
  76: 'Trombones',
  77: 'Two Hockey Sticks',
  78: "Heaven's Gate",
  79: 'One More Time',
  80: "Gandhi's Breakfast",
  81: 'Stop and Run',
  82: 'Straight on Through',
  83: 'India Wins Cricket World Cup',
  84: 'Last of the Chors',
  85: 'Staying Alive',
  86: 'Between the Sticks',
  87: 'Grandpa in Heaven',
  88: 'Two Fat Ladies',
  89: 'All but One',
  90: 'Top of the Shop',
};

function toTeluguWords(n: number): string {
  if (n < 20) return TELUGU_1_TO_19[n];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return ones === 0 ? TELUGU_TENS[tens] : `${TELUGU_TENS[tens]} ${TELUGU_1_TO_19[ones]}`;
}

function toTeluguTranslit(n: number): string {
  if (n < 20) return TELUGU_TRANSLIT_1_TO_19[n];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return ones === 0
    ? TELUGU_TRANSLIT_TENS[tens]
    : `${TELUGU_TRANSLIT_TENS[tens]} ${TELUGU_TRANSLIT_1_TO_19[ones]}`;
}

function toEnglishWords(n: number): string {
  if (n < 20) return ENGLISH_1_TO_19[n];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return ones === 0 ? ENGLISH_TENS[tens] : `${ENGLISH_TENS[tens]} ${ENGLISH_1_TO_19[ones]}`;
}

export const NUMBER_NAMES: Readonly<Record<number, NumberNameEntry>> = (() => {
  const map: Record<number, NumberNameEntry> = {};
  for (let n = 1; n <= 90; n++) {
    map[n] = {
      number: n,
      english: toEnglishWords(n),
      telugu: toTeluguWords(n),
      teluguTranslit: toTeluguTranslit(n),
      classicCall: CLASSIC_CALLS[n] ?? `Number ${n}`,
    };
  }
  return map;
})();

export function getNumberName(n: number): NumberNameEntry {
  const entry = NUMBER_NAMES[n];
  if (!entry) {
    throw new RangeError(`Expected Tambola number 1..90, received ${n}`);
  }
  return entry;
}
