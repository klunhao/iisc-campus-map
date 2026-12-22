// Writes campuses/iisc/shuttles.json from the text of IISc's own timetable PDFs (ref/shuttles/).
//   node tools/shuttles.mjs
import fs from 'node:fs';

const REF = new URL('../ref/shuttles/', import.meta.url), OUT = new URL('../campuses/iisc/shuttles.json', import.meta.url);
// "8.05 AM", "2.15PM", "5.:15 PM" -> "08:05". The service runs from 8 in the morning to 7 in the
// evening, so an 11 is always before noon (the PDF prints "11.45 PM").
const clock = (h, m, half) => { h = +h; return `${String(h === 12 || h === 11 || half === 'A' ? h : h + 12).padStart(2, '0')}:${m}`; };
export function readLines(text) {
  const rows = [];
  for (const line of text.split('\n')) {
    const t = [...line.matchAll(/(\d{1,2})[.:]+(\d\d)\s*([AP])M/g)].map((x) => clock(x[1], x[2], x[3]));
    if (t.length === 4) rows.push([[t[0], t[1]], [t[2], t[3]]]);
  }
  // "9.55 AM to 10.10 AM (15 Minutes Break)", "(12.20 to 12.50": the hour alone says morning or afternoon
  const hour = (h, m) => clock(h, m, +h >= 8 && +h < 12 ? 'A' : 'P');
  const breaks = [...text.matchAll(/(\d{1,2})\.(\d\d)\s*(?:[AP]M)?\s+to\s+(\d{1,2})\.(\d\d)/g)].map((x) => [hour(x[1], x[2]), hour(x[3], x[4])]);
  return { out: rows.map((r) => r[0]), back: rows.map((r) => r[1]), breaks };
}
export function readTimetable() {
  const pages = fs.readFileSync(new URL('transvahan-timings.txt', REF), 'utf8').split('\f').filter((p) => /LINE/.test(p));
  return Object.fromEntries(pages.map((p) => [/(RED|GREEN|BLUE|ORANGE|PURPLE|YELLOW) LINE/.exec(p)[1].toLowerCase(), readLines(p)]));
}

const S = (name, id) => ({ name, id });
const mainGate = S('Main Gate', 'n12151499015'), dGate = S('D Gate', 'n445346238'), cvhGate = S('CVH Gate', 'n445350685'), maramma = S('Maramma Circle Gate', 'n625233487'),
  security = S('Security Gate', 'n445350683'), library = S('JRD Tata Library', 'w37931109'), nesara = S('Nesara Restaurant', 'w407212192'), hostels = S('New Hostels Complex', 'w37931111'),
  sarvam = S('Sarvam Complex', 'w700366989'), club = S('Faculty Club', 'w50280546'), bio = S('Biological Science Building', 'w398078191'), health = S('Health Centre', 'w37976777'),
  council = S("Students' Council", 'w346811787'), ece = S('ECE Department', 'w37947999'), bazaar = S('Super Bazaar', 'w346807644'), ne = S('Faculty Quarters (C, ND, NE)', 'w700174667'),
  he = S('HE Faculty Quarters', 'w1117440308'), cvh = S("Centenary Visitors' House", 'w346807867'), dhawan = S('Satish Dhawan Auditorium', 'n2028113926'), iap = S('IAP Department', 'w37945494'),
  civil = S('Civil Engineering', 'w37976012'), serc = S('SERC', 'w37945495'), mbu = S('MBU', 'w37947764'), ipc = S('IPC Department', 'w1293925368'), mech = S('Mechanical Engineering', 'w50339429'),
  cgpl = S('CGPL', 'w49396563'), icer = S('ICER', 'w398078184'), nblock = S('N Block Hostel', 'w50978306'), guest = S('Main Guest House', 'r16170559'), jnc = S('JNC Guest House', 'w346811784'),
  cidr = S('CIDR', 'w49396536'), underpass = S('Underpass (near SID)', null);
// the board's stops in its order; the ends as the timetable names them
const LINES = [
  ['red', 'Red line', '#c62f3c', 'Main Gate', 'D Gate', [mainGate, library, nesara, hostels, sarvam, club, bio, dGate]],
  ['green', 'Green line', '#1c7f47', 'Main Gate', 'Ramaiah Gate (CVH Gate)', [mainGate, library, health, nesara, council, ece, bazaar, ne, he, cvh, cvhGate]],
  ['blue', 'Blue line', '#3a3a9c', 'Maramma Circle', 'D Gate', [maramma, dhawan, iap, civil, serc, mbu, ipc, library, council, ece, bio, dGate]],
  ['orange', 'Orange line', '#bd5a1c', 'Prakruthi Underpass', 'Ashwini Hostel', [underpass, civil, mech, serc, cgpl, ipc, icer, library, hostels, nblock, sarvam]],
  ['purple', 'Purple line', '#7a3691', 'ATM Gate (Security Gate)', 'Ramaiah Gate (CVH Gate)', [security, ipc, guest, jnc, ece, bazaar, he, cvhGate]],
  ['yellow', 'Yellow line', '#f0c419', 'CIDR', 'Biological Sciences', [cidr, bio], true],
];
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const T = readTimetable();
  const json = {
    name: 'Campus shuttle', about: "Transvahan, IISc's electric rickshaws. Free.", days: [1, 2, 3, 4, 5, 6],
    note: "These are IISc's published times. Breaks may have changed in 2026, so check the board at your stop.",
    source: { label: "IISc's published timetable", url: 'https://www.iisc.ac.in/wp-content/uploads/2022/08/Transvahan-timings.pdf' },
    lines: LINES.map(([id, name, colour, from, to, stops, endsOnly]) => ({ id, name, colour, from, to, ...(endsOnly ? { endsOnly } : {}), stops, ...T[id] })),
  };
  // one trip list a line, so a change shows in a diff
  fs.writeFileSync(OUT, JSON.stringify(json, null, 1).replace(/\[\s+"(\d\d:\d\d)",\s+"(\d\d:\d\d)"\s+\]/g, '["$1", "$2"]').replace(/\{\s+"name": ([^\n]+),\s+"id": ([^\n]+)\s+\}/g, '{ "name": $1, "id": $2 }') + '\n');
  for (const l of json.lines) console.log(l.id.padEnd(7), l.out.length, l.back.length, l.out[0], l.out.at(-1), l.back[0], l.back.at(-1));
}
