// The 66 books in printed order. "id" is the book code of the Free Use Bible API.
// "words" has one entry per chapter (Berean Standard Bible), used to estimate listening time.
export const BIBLE_BOOKS = [
  { name: 'Genesis', id: 'GEN', testament: 'OT', words: [754, 610, 667, 617, 497, 512, 499, 516, 607, 430, 616, 477, 429, 584, 430, 393, 600, 830, 1017, 477, 708, 548, 442, 1663, 626, 826, 1139, 555, 766, 954, 1321, 726, 461, 678, 590, 758, 866, 759, 563, 499, 1287, 937, 888, 795, 684, 653, 870, 608, 688, 631] },
  { name: 'Exodus', id: 'EXO', testament: 'OT', words: [393, 591, 700, 808, 557, 642, 635, 886, 898, 800, 285, 1319, 622, 809, 649, 938, 422, 670, 669, 560, 854, 748, 803, 460, 751, 726, 480, 1011, 1146, 810, 403, 990, 646, 958, 717, 767, 566, 693, 949, 735] },
  { name: 'Leviticus', id: 'LEV', testament: 'OT', words: [473, 426, 443, 1034, 619, 782, 920, 927, 593, 612, 926, 248, 1555, 1475, 847, 1034, 464, 647, 831, 752, 521, 807, 1159, 501, 1352, 1188, 874] },
  { name: 'Numbers', id: 'NUM', testament: 'OT', words: [1024, 524, 1038, 1097, 826, 690, 1787, 635, 618, 742, 970, 361, 653, 1146, 960, 1226, 277, 971, 665, 723, 839, 1087, 693, 580, 389, 1176, 525, 709, 895, 418, 958, 923, 853, 462, 853, 349] },
  { name: 'Deuteronomy', id: 'DEU', testament: 'OT', words: [1167, 964, 785, 1388, 838, 616, 786, 531, 902, 576, 852, 934, 536, 627, 641, 656, 626, 535, 570, 551, 637, 819, 552, 598, 475, 607, 568, 1835, 779, 599, 950, 1222, 739, 319] },
  { name: 'Joshua', id: 'JOS', testament: 'OT', words: [528, 705, 469, 605, 454, 815, 876, 1078, 691, 1192, 625, 434, 783, 433, 826, 235, 539, 658, 756, 261, 767, 1124, 496, 956] },
  { name: 'Judges', id: 'JDG', testament: 'OT', words: [842, 645, 755, 659, 676, 1158, 842, 907, 1446, 392, 1063, 363, 703, 647, 586, 1046, 357, 891, 942, 1165, 645] },
  { name: 'Ruth', id: 'RUT', testament: 'OT', words: [581, 708, 483, 609] },
  { name: '1 Samuel', id: '1SA', testament: 'OT', words: [733, 1070, 515, 647, 379, 687, 474, 502, 894, 763, 440, 744, 620, 1484, 893, 635, 1540, 728, 655, 1152, 446, 704, 749, 613, 1208, 777, 352, 694, 385, 779, 320] },
  { name: '2 Samuel', id: '2SA', testament: 'OT', words: [637, 770, 1048, 405, 589, 644, 820, 402, 362, 537, 733, 918, 1044, 1013, 1012, 674, 844, 997, 1341, 755, 717, 840, 815, 790] },
  { name: '1 Kings', id: '1KI', testament: 'OT', words: [1360, 1344, 794, 631, 469, 866, 1218, 1995, 758, 745, 1213, 936, 1078, 919, 915, 966, 655, 1288, 682, 1321, 807, 1388] },
  { name: '2 Kings', id: '2KI', testament: 'OT', words: [626, 821, 797, 1263, 918, 974, 771, 892, 1122, 1085, 668, 626, 760, 838, 1011, 609, 1145, 1113, 1041, 628, 715, 655, 1326, 526, 849] },
  { name: '1 Chronicles', id: '1CH', testament: 'OT', words: [604, 809, 327, 767, 596, 1159, 686, 437, 836, 335, 899, 823, 369, 329, 643, 788, 751, 372, 544, 253, 857, 587, 642, 486, 525, 706, 747, 753, 895] },
  { name: '2 Chronicles', id: '2CH', testament: 'OT', words: [464, 549, 426, 496, 432, 1312, 701, 482, 814, 503, 434, 444, 596, 435, 484, 450, 395, 952, 348, 1079, 586, 434, 713, 870, 872, 645, 228, 810, 1065, 828, 698, 1024, 729, 1130, 838, 707] },
  { name: 'Ezra', id: 'EZR', testament: 'OT', words: [314, 770, 492, 670, 516, 715, 778, 863, 572, 816] },
  { name: 'Nehemiah', id: 'NEH', testament: 'OT', words: [348, 657, 864, 620, 566, 543, 934, 623, 1237, 619, 690, 880, 935] },
  { name: 'Esther', id: 'EST', testament: 'OT', words: [634, 749, 514, 473, 427, 425, 323, 598, 884, 87] },
  { name: 'Job', id: 'JOB', testament: 'OT', words: [562, 356, 403, 319, 403, 426, 374, 311, 533, 369, 306, 358, 380, 382, 517, 343, 240, 291, 424, 443, 503, 428, 257, 432, 83, 189, 360, 406, 372, 484, 655, 361, 507, 554, 252, 462, 378, 609, 454, 331, 451, 371] },
  { name: 'Psalms', id: 'PSA', testament: 'OT', words: [123, 178, 126, 150, 237, 163, 297, 170, 342, 328, 131, 138, 108, 141, 95, 197, 292, 860, 265, 160, 218, 554, 120, 177, 331, 169, 307, 201, 172, 211, 479, 224, 321, 338, 489, 223, 650, 322, 282, 386, 227, 268, 122, 433, 317, 196, 145, 214, 318, 374, 327, 196, 147, 129, 389, 239, 229, 201, 345, 225, 141, 229, 201, 167, 240, 309, 114, 642, 618, 98, 440, 355, 384, 373, 190, 188, 313, 1090, 258, 327, 276, 116, 245, 245, 200, 297, 125, 306, 807, 299, 268, 230, 92, 320, 191, 222, 175, 167, 153, 87, 177, 450, 340, 557, 578, 699, 637, 201, 500, 138, 159, 163, 117, 96, 256, 272, 28, 453, 2293, 97, 106, 134, 82, 118, 97, 99, 108, 98, 125, 122, 67, 282, 66, 48, 312, 304, 146, 169, 394, 235, 213, 149, 237, 278, 332, 159, 276, 190, 132, 70] },
  { name: 'Proverbs', id: 'PRO', testament: 'OT', words: [496, 296, 508, 401, 343, 516, 380, 502, 279, 498, 483, 432, 371, 536, 503, 515, 433, 364, 464, 452, 473, 475, 539, 531, 498, 438, 448, 478, 412, 615, 457] },
  { name: 'Ecclesiastes', id: 'ECC', testament: 'OT', words: [343, 658, 472, 356, 507, 289, 582, 487, 521, 373, 262, 334] },
  { name: 'Song of Songs', id: 'SNG', testament: 'OT', words: [314, 330, 263, 370, 364, 278, 274, 348] },
  { name: 'Isaiah', id: 'ISA', testament: 'OT', words: [723, 513, 481, 179, 787, 342, 629, 500, 557, 797, 467, 132, 504, 782, 215, 357, 361, 230, 645, 164, 383, 607, 437, 470, 330, 495, 343, 729, 639, 934, 307, 394, 533, 476, 254, 643, 1042, 548, 250, 751, 751, 665, 695, 854, 757, 339, 426, 601, 799, 360, 721, 378, 382, 470, 361, 341, 551, 488, 557, 623, 358, 339, 495, 295, 750, 779] },
  { name: 'Jeremiah', id: 'JER', testament: 'OT', words: [486, 995, 757, 806, 832, 776, 949, 651, 738, 652, 707, 519, 706, 647, 647, 659, 799, 607, 532, 549, 450, 818, 1169, 324, 1058, 743, 682, 514, 924, 663, 1189, 1343, 791, 737, 642, 1001, 556, 896, 511, 631, 557, 681, 421, 1121, 146, 773, 203, 1074, 1091, 1360, 1714, 884] },
  { name: 'Lamentations', id: 'LAM', testament: 'OT', words: [721, 835, 829, 558, 277] },
  { name: 'Ezekiel', id: 'EZK', testament: 'OT', words: [728, 257, 761, 479, 563, 424, 722, 599, 359, 569, 673, 749, 683, 714, 197, 1644, 729, 847, 331, 1540, 871, 758, 1198, 711, 480, 629, 761, 741, 651, 675, 592, 983, 1055, 853, 375, 1125, 840, 701, 853, 1349, 735, 509, 835, 929, 817, 834, 674, 923] },
  { name: 'Daniel', id: 'DAN', testament: 'OT', words: [511, 1362, 867, 1238, 924, 816, 908, 783, 893, 591, 1371, 378] },
  { name: 'Hosea', id: 'HOS', testament: 'OT', words: [323, 629, 146, 446, 346, 246, 377, 307, 445, 428, 300, 296, 395, 227] },
  { name: 'Joel', id: 'JOL', testament: 'OT', words: [492, 857, 511] },
  { name: 'Amos', id: 'AMO', testament: 'OT', words: [414, 410, 372, 384, 632, 352, 436, 386, 494] },
  { name: 'Obadiah', id: 'OBA', testament: 'OT', words: [618] },
  { name: 'Jonah', id: 'JON', testament: 'OT', words: [490, 200, 241, 297] },
  { name: 'Micah', id: 'MIC', testament: 'OT', words: [422, 361, 318, 440, 395, 410, 548] },
  { name: 'Nahum', id: 'NAM', testament: 'OT', words: [380, 319, 445] },
  { name: 'Habakkuk', id: 'HAB', testament: 'OT', words: [395, 529, 427] },
  { name: 'Zephaniah', id: 'ZEP', testament: 'OT', words: [514, 431, 556] },
  { name: 'Haggai', id: 'HAG', testament: 'OT', words: [427, 623] },
  { name: 'Zechariah', id: 'ZEC', testament: 'OT', words: [576, 301, 284, 308, 288, 381, 346, 649, 496, 349, 462, 424, 295, 660] },
  { name: 'Malachi', id: 'MAL', testament: 'OT', words: [482, 538, 527, 174] },
  { name: 'Matthew', id: 'MAT', testament: 'NT', words: [516, 573, 375, 496, 997, 751, 585, 698, 783, 849, 644, 1060, 1250, 677, 719, 635, 582, 789, 658, 699, 1077, 780, 791, 1019, 988, 1551, 1294, 399] },
  { name: 'Mark', id: 'MRK', testament: 'NT', words: [850, 626, 607, 831, 864, 1198, 726, 802, 1032, 1107, 704, 968, 740, 1495, 880, 449] },
  { name: 'Luke', id: 'LUK', testament: 'NT', words: [1462, 1034, 816, 940, 874, 1116, 1118, 1334, 1329, 927, 1233, 1313, 801, 780, 691, 726, 706, 839, 955, 905, 744, 1328, 1021, 971] },
  { name: 'John', id: 'JHN', testament: 'NT', words: [942, 480, 736, 1023, 957, 1438, 999, 1257, 832, 833, 1101, 1090, 805, 736, 598, 782, 628, 876, 999, 704, 668] },
  { name: 'Acts', id: 'ACT', testament: 'NT', words: [607, 931, 594, 782, 974, 345, 1355, 800, 950, 1003, 597, 609, 1178, 589, 841, 915, 822, 652, 912, 836, 971, 686, 816, 585, 684, 759, 973, 733] },
  { name: 'Romans', id: 'ROM', testament: 'NT', words: [706, 599, 553, 561, 509, 512, 640, 907, 708, 454, 761, 405, 353, 528, 720, 501] },
  { name: '1 Corinthians', id: '1CO', testament: 'NT', words: [618, 354, 442, 504, 320, 451, 968, 291, 660, 643, 702, 605, 269, 824, 1163, 451] },
  { name: '2 Corinthians', id: '2CO', testament: 'NT', words: [603, 375, 372, 420, 484, 334, 442, 549, 377, 424, 729, 581, 329] },
  { name: 'Galatians', id: 'GAL', testament: 'NT', words: [472, 558, 609, 646, 458, 354] },
  { name: 'Ephesians', id: 'EPH', testament: 'NT', words: [477, 461, 411, 626, 540, 495] },
  { name: 'Philippians', id: 'PHP', testament: 'NT', words: [653, 583, 474, 458] },
  { name: 'Colossians', id: 'COL', testament: 'NT', words: [628, 520, 457, 371] },
  { name: '1 Thessalonians', id: '1TH', testament: 'NT', words: [238, 487, 307, 410, 421] },
  { name: '2 Thessalonians', id: '2TH', testament: 'NT', words: [293, 389, 364] },
  { name: '1 Timothy', id: '1TI', testament: 'NT', words: [437, 262, 333, 315, 511, 477] },
  { name: '2 Timothy', id: '2TI', testament: 'NT', words: [406, 504, 302, 433] },
  { name: 'Titus', id: 'TIT', testament: 'NT', words: [340, 270, 310] },
  { name: 'Philemon', id: 'PHM', testament: 'NT', words: [453] },
  { name: 'Hebrews', id: 'HEB', testament: 'NT', words: [319, 429, 371, 415, 293, 422, 580, 371, 714, 784, 901, 669, 518] },
  { name: 'James', id: 'JAS', testament: 'NT', words: [537, 515, 374, 371, 451] },
  { name: '1 Peter', id: '1PE', testament: 'NT', words: [574, 548, 517, 439, 298] },
  { name: '2 Peter', id: '2PE', testament: 'NT', words: [492, 583, 459] },
  { name: '1 John', id: '1JN', testament: 'NT', words: [254, 734, 551, 486, 487] },
  { name: '2 John', id: '2JN', testament: 'NT', words: [300] },
  { name: '3 John', id: '3JN', testament: 'NT', words: [309] },
  { name: 'Jude', id: 'JUD', testament: 'NT', words: [609] },
  { name: 'Revelation', id: 'REV', testament: 'NT', words: [542, 783, 644, 313, 413, 494, 446, 361, 514, 335, 545, 500, 515, 617, 229, 530, 526, 728, 593, 464, 682, 562] },
]

export const TESTAMENTS = { OT: 'Old Testament', NT: 'New Testament' }

// Groups of books, as an English Bible orders them. Each has a colour in assets/themes.css.
export const GROUPS = {
  law: 'Law',
  history: 'History',
  writings: 'Writings',
  prophets: 'Prophets',
  gospels: 'Gospels',
  paul: 'Letters of Paul',
  letters: 'General letters',
}

// Where each group starts. "kind" says it more exactly, for the notes on a book.
const STARTS = {
  Genesis: { group: 'law', kind: 'Law' },
  Joshua: { group: 'history', kind: 'History' },
  Job: { group: 'writings', kind: 'Writings (poetry and wisdom)' },
  Isaiah: { group: 'prophets', kind: 'Major prophets' },
  Hosea: { group: 'prophets', kind: 'Minor prophets' },
  Matthew: { group: 'gospels', kind: 'Gospels' },
  Acts: { group: 'history', kind: 'History' },
  Romans: { group: 'paul', kind: 'Letters of Paul' },
  Hebrews: { group: 'letters', kind: 'General letters' },
  Revelation: { group: 'prophets', kind: 'Prophecy' },
}

let start
for (const book of BIBLE_BOOKS) {
  start = STARTS[book.name] ?? start
  Object.assign(book, start)
}

export const findBook = (name) => BIBLE_BOOKS.find((book) => book.name === name)
