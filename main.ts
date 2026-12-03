import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Candidate = { line: string; note: string };

const CANDIDATES: Candidate[] = [
  {
    line: "Semua air sama-sama H2O; bedanya cuma mineral, bakteri, dan siapa yang sudah mencelupkan kakinya.",
    note: "Chemistry plus a gross human twist",
  },
  {
    line: "Air mineral dan air got sama-sama H2O; bedanya cuma sertifikat dan siapa yang berani minum.",
    note: "Same molecule, different paperwork and courage",
  },
  {
    line: "Tidak: H2O-nya identik, tapi rasa, mineral, dan isi perutnya tergantung tanah yang dilewati.",
    note: "Hydrology answer with a bodily turn",
  },
  {
    line: "Air adalah kehidupan, makanya yang beda bukan airnya tapi siapa yang jual.",
    note: "Cliché trap, intentional loser",
  },
  {
    line: "Sama seperti manusia: lahir dari awan yang sama, tapi ada yang jadi mata air, ada yang jadi genangan.",
    note: "Human analogy, no hard reason",
  },
  {
    line: "Air laut, air hujan, air keran: molekulnya sama, garamnya tidak.",
    note: "Short contrast, clean science",
  },
  {
    line: "Hujan turun gratis, air galon mahal; molekulnya sama, yang beda cuma siapa yang jual.",
    note: "Price flip on the same molecule",
  },
  {
    line: "H2O itu cuma alamat; yang bikin beda isi rumahnya: mineral, garam, dan bakteri.",
    note: "House metaphor for composition",
  },
];

const CLICHE = /air adalah kehidupan|water is life|sumber kehidupan/i;
const ANSWER = /^(tidak|sama|semua air|h2o)\b/i;
const REASON = /h2o|molekul|mineral|garam|bakteri|isotop|kandungan|rasa|tanah|polusi|logam|rumus/gi;
const TURN = /[;:]|—|\btapi\b|\bbedanya\b|\bcuma\b|\bpadahal\b/i;
const TWIST = /\bsiapa\b|\bkaki\w*\b|\bdosa\b|\bdompet\b|\bgosip\b|\btetangga\b|\bmantan\b|\bjual\b|\bmarketing\b/i;
const STOP = new Set([
  "yang", "dan", "di", "itu", "air", "sama", "cuma", "tapi", "sudah",
  "dengan", "dari", "ke", "ada", "jadi", "buat", "bikin", "lebih", "juga",
]);

function words(line: string): Set<string> {
  const clean = line.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/);
  return new Set(clean.filter((w) => w.length > 1 && !STOP.has(w)));
}

function overlap(a: Set<string>, b: Set<string>): number {
  let shared = 0;
  for (const w of a) if (b.has(w)) shared++;
  const union = a.size + b.size - shared;
  return union === 0 ? 0 : shared / union;
}

function score(c: Candidate, all: Candidate[]): number {
  const n = [...c.line].length;
  let s = 30;
  // Tight lines win; anything past 130 is already a ramble.
  s += n <= 110 ? 20 : n <= 120 ? 14 : n <= 130 ? 4 : -20;
  if (CLICHE.test(c.line)) s -= 40;
  if (ANSWER.test(c.line)) s += 4;

  const reasons = new Set(c.line.toLowerCase().match(REASON) ?? []);
  s += reasons.size === 0 ? -30 : 12 + Math.min(10, (reasons.size - 1) * 4);

  if (TURN.test(c.line)) s += 8;
  if (TWIST.test(c.line)) s += 10;

  const mine = words(c.line);
  const twin = Math.max(0, ...all.filter((o) => o !== c).map((o) => overlap(mine, words(o.line))));
  if (twin > 0.5) s -= 12;
  return s;
}

const ranked = CANDIDATES.map((c, index) => ({ c, index, score: score(c, CANDIDATES) })).sort(
  (a, b) => b.score - a.score || a.c.line.length - b.c.line.length || a.index - b.index,
);
const best = ranked[0];

const length = [...best.c.line].length;
if (length < 1 || length > 139 || best.c.line.includes("\n")) {
  throw new Error(`winning line failed the 140-byte gate: ${length} chars`);
}

const dir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, "entry.txt"), best.c.line + "\n", "utf8");

console.log(`chosen: ${best.c.line}`);
console.log(`chars: ${length}`);
console.log(`score: ${best.score}`);
console.log(`angle: ${best.c.note}`);
