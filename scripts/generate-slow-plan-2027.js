import fs from 'fs';
import path from 'path';

// Generates the 2027 year of the Slow Bible Plan, continuing from December 31, 2026
// (Acts 5:1-11 | Jeremiah 45 | 1 Kings 22).
//
// Two columns, Monday to Saturday:
//   1. New Testament: Acts 5:12 -> Revelation 22 (one passage a day, ends December 31)
//   2. Old Testament: the 262 chapters left (one chapter a day, ends November 2)
//
// Sunday is a rest day with a single psalm. From November 3 the Old Testament column
// is empty on purpose: those 51 days are for catching up.

const YEAR = 2027;
const OUT_DIR = path.join('src', 'data', 'slow-bible-plan-2027');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// --- New Testament passages, split at section and paragraph breaks ---
const newTestament = {
  'Acts': '5:12-23 5:24-32 5:33-42 6 7:1-14 7:15-29 7:30-43 7:44-60 8:1-13 8:14-25 8:26-40 9:1-19 9:20-31 9:32-43 10:1-16 10:17-33 10:34-48 11:1-18 11:19-30 12:1-11 12:12-25 13:1-12 13:13-25 13:26-41 13:42-52 14:1-18 14:19-28 15:1-11 15:12-21 15:22-41 16:1-15 16:16-24 16:25-40 17:1-9 17:10-21 17:22-34 18:1-17 18:18-28 19:1-10 19:11-22 19:23-41 20:1-12 20:13-24 20:25-38 21:1-16 21:17-26 21:27-40 22:1-21 22:22-30 23:1-11 23:12-22 23:23-35 24:1-9 24:10-27 25:1-12 25:13-27 26:1-11 26:12-23 26:24-32 27:1-12 27:13-26 27:27-44 28:1-15 28:16-31',
  'Romans': '1:1-17 1:18-32 2:1-16 2:17-29 3:1-20 3:21-31 4:1-12 4:13-25 5:1-11 5:12-21 6:1-14 6:15-23 7:1-12 7:13-25 8:1-11 8:12-27 8:28-39 9:1-18 9:19-33 10:1-13 10:14-21 11:1-10 11:11-24 11:25-36 12 13 14:1-12 14:13-23 15:1-13 15:14-22 15:23-33 16:1-16 16:17-27',
  '1 Corinthians': '1:1-17 1:18-31 2 3:1-9 3:10-23 4:1-13 4:14-21 5 6:1-8 6:9-20 7:1-16 7:17-24 7:25-40 8 9:1-18 9:19-27 10:1-13 10:14-33 11:1-16 11:17-34 12:1-11 12:12-31 13 14:1-14 14:15-25 14:26-40 15:1-19 15:20-34 15:35-49 15:50-58 16:1-12 16:13-24',
  '2 Corinthians': '1:1-11 1:12-24 2 3 4 5:1-10 5:11-21 6 7:1-10 7:11-16 8:1-15 8:16-24 9 10 11:1-15 11:16-33 12:1-10 12:11-21 13',
  'Galatians': '1:1-9 1:10-24 2:1-10 2:11-21 3:1-14 3:15-29 4:1-20 4:21-31 5:1-15 5:16-26 6',
  'Ephesians': '1:1-14 1:15-23 2:1-10 2:11-22 3 4:1-16 4:17-32 5:1-20 5:21-33 6:1-9 6:10-24',
  'Philippians': '1:1-11 1:12-30 2:1-18 2:19-30 3:1-11 3:12-21 4:1-9 4:10-23',
  'Colossians': '1:1-14 1:15-29 2:1-15 2:16-23 3:1-11 3:12-25 4',
  '1 Thessalonians': '1 2:1-12 2:13-20 3 4 5:1-11 5:12-28',
  '2 Thessalonians': '1 2 3',
  '1 Timothy': '1:1-11 1:12-20 2 3 4 5:1-16 5:17-25 6:1-10 6:11-21',
  '2 Timothy': '1 2:1-13 2:14-26 3 4:1-8 4:9-22',
  'Titus': '1 2 3',
  'Philemon': '1:1-7 1:8-25',
  'Hebrews': '1 2 3 4 5 6 7:1-10 7:11-28 8 9:1-14 9:15-28 10:1-18 10:19-39 11:1-10 11:11-22 11:23-40 12:1-13 12:14-29 13:1-16 13:17-25',
  'James': '1:1-12 1:13-27 2:1-13 2:14-26 3 4 5:1-12 5:13-20',
  '1 Peter': '1:1-12 1:13-25 2:1-12 2:13-25 3:1-12 3:13-22 4:1-11 4:12-19 5',
  '2 Peter': '1:1-11 1:12-21 2:1-11 2:12-22 3:1-10 3:11-18',
  '1 John': '1 2:1-14 2:15-29 3:1-10 3:11-24 4:1-6 4:7-21 5:1-12 5:13-21',
  '2 John': '1',
  '3 John': '1',
  'Jude': '1:1-16 1:17-25',
  'Revelation': '1:1-8 1:9-20 2:1-11 2:12-17 2:18-29 3:1-6 3:7-13 3:14-22 4 5 6:1-8 6:9-17 7:1-8 7:9-17 8 9:1-12 9:13-21 10 11:1-14 11:15-19 12:1-9 12:10-17 13:1-10 13:11-18 14:1-13 14:14-20 15 16:1-11 16:12-21 17:1-8 17:9-18 18:1-8 18:9-18 18:19-24 19:1-10 19:11-21 20:1-6 20:7-15 21:1-8 21:9-27 22:1-9 22:10-21',
};

// --- Old Testament chapters, in story order: [book, first chapter, last chapter] ---
const oldTestament = [
  // The kingdoms fall
  ['2 Kings', 1, 25], ['Jeremiah', 46, 52], ['Lamentations', 1, 5],
  // Exile
  ['Ezekiel', 1, 48], ['Daniel', 1, 12],
  // The story retold
  ['1 Chronicles', 1, 29], ['2 Chronicles', 1, 36],
  // The prophets' warnings
  ['Hosea', 1, 14], ['Joel', 1, 3], ['Amos', 1, 9], ['Obadiah', 1, 1], ['Jonah', 1, 4],
  ['Micah', 1, 7], ['Nahum', 1, 3], ['Habakkuk', 1, 3], ['Zephaniah', 1, 3],
  // Coming home
  ['Ezra', 1, 10], ['Haggai', 1, 2], ['Zechariah', 1, 14], ['Esther', 1, 10],
  ['Nehemiah', 1, 13], ['Malachi', 1, 4],
];

// Matthew 26:67-75 (Peter's denial) was skipped in March 2026, so the first
// catch-up day picks it up.
const missedIn2026 = [['Matthew', '26:67-75']];

// --- Sunday psalms ---
const sundayPsalms = [
  '90', '1', '8', '15', '16', // January
  '19', '23', '25', '27', // February
  '32', '51', '24', '118', // March (24: Palm Sunday, 118: Easter)
  '30', '33', '34', '40', // April
  '42', '46', '104', '48', '61', // May (104: Pentecost)
  '62', '63', '65', '66', // June
  '67', '71', '73', '84', // July
  '86', '91', '92', '95', '96', // August
  '100', '103', '111', '112', // September
  '113', '116', '119:1-16', '121', '126', // October
  '127', '130', '136', '139', // November
  '145', '146', '98', '150', // December
];

const ntQueue = Object.entries(newTestament).flatMap(([book, list]) => list.split(' ').map(verses => [book, verses]));
const otQueue = oldTestament.flatMap(([book, from, to]) =>
  Array.from({ length: to - from + 1 }, (_, i) => [book, String(from + i)]));
otQueue.push(...missedIn2026);
const psalmQueue = sundayPsalms.map(verses => ['Psalms', verses]);

const reading = ([book, verses]) => ({ book, verses });

fs.mkdirSync(OUT_DIR, { recursive: true });

MONTHS.forEach((month, monthIndex) => {
  const daysInMonth = new Date(YEAR, monthIndex + 1, 0).getDate();
  const days = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const isSunday = new Date(YEAR, monthIndex, day).getDay() === 0;
    const picks = isSunday ? [psalmQueue.shift()] : [ntQueue.shift(), otQueue.shift()];
    days.push({ day, readings: picks.filter(Boolean).map(reading) });
  }

  fs.writeFileSync(path.join(OUT_DIR, `${month}.json`), JSON.stringify({ month, days }, null, 2) + '\n');
});

const left = ntQueue.length + otQueue.length + psalmQueue.length;
if (left > 0) throw new Error(`${left} readings did not fit in ${YEAR}`);
console.log(`Wrote ${MONTHS.length} months to ${OUT_DIR}`);
