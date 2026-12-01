#!/usr/bin/env node
// The data pipeline of a campus pack (campuses/<id>/, layout in PACKS.md). No LLM, no npm
// dependencies: four plain steps from an OpenStreetMap outline to the campus.json the map loads.
const USAGE = `usage: node tools/campus.mjs <command> <id> [options]

  new <id> --relation <n>   make campuses/<id>/config.json from an OSM relation (the campus outline)
  new <id> --way <n>        the same for a campus mapped as one closed way
  new --find "<name>"       list OSM universities and colleges with that name, to pick the id from
        --force             write config.json again over an existing one

  fetch <id>                download raw/osm_campus.json, raw/osm_context.json (Overpass) and
                            raw/overture_bld.geojson (Overture footprints; skipped when the tool is missing)
        --only campus|context|overture     one of them
        --no-overture       leave Overture out

  build <id>                raw/ + overrides.json + data.mjs  ->  campus.json, with a report
        --list [--all]      also print the table of named (or all) buildings

  validate <id>             config.json and overrides.json against their formats (PACKS.md):
                            each error with its field path, what was expected and what was found
        --json              the same as JSON

  upstream <id>             the pack's fixes that OpenStreetMap lacks, as a list to send back
                            (campuses/<id>/upstream.md: links to the OSM editor and to new notes)
        --json              the same as JSON

  feedback <id>             visitors' responses to the feedback form (Tally), pulled into a private
                            inbox with a suggested fix each (~/.campus-map/feedback/<id>/inbox.md)
        --offline           the inbox from what was pulled before
        mark <sid> <status> [note]   applied | declined | later | new
        --json              the same as JSON

  check <id>                pass/fail checks (exit 1 on a failure), coverage numbers and a to-do
                            list: each item with a code, the place id and the exact fix
        --all               every to-do item, not the first five of each kind
        --json              the same as JSON

<id> is the folder name: lowercase letters, digits, dashes.`;

function parseArgs(argv) {
  const pos = [], opt = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { pos.push(a); continue; }
    const [k, v] = a.slice(2).split('=');
    if (v !== undefined) opt[k] = v;
    else if (['relation', 'way', 'find', 'only'].includes(k)) opt[k] = argv[++i];
    else opt[k] = true;
  }
  return { pos, opt };
}
const osmId = (v, what) => { const n = Number(String(v).replace(/^[rw]/, '')); if (!Number.isInteger(n) || n <= 0) throw new Error(`--${what} needs an OSM id (a number), got "${v}"`); return n; };

async function main() {
  const { pos: [cmd, id, ...rest], opt } = parseArgs(process.argv.slice(2));
  if (!cmd || opt.help || cmd === 'help') { console.log(USAGE); return 0; }
  if (cmd === 'new') {
    const { find, create } = await import('./lib/fetch.mjs');
    if (opt.find) { await find(String(opt.find)); return 0; }
    if (!id) throw new Error('new needs an id:  node tools/campus.mjs new <id> --relation <n>');
    if (opt.relation == null && opt.way == null) throw new Error('new needs --relation <n> or --way <n>  (find one with  new --find "<name>")');
    await create(id, opt.relation != null ? { type: 'relation', id: osmId(opt.relation, 'relation') } : { type: 'way', id: osmId(opt.way, 'way') }, { force: !!opt.force });
    return 0;
  }
  if (!['fetch', 'build', 'check', 'validate', 'upstream', 'feedback'].includes(cmd)) throw new Error(`unknown command "${cmd}"\n\n${USAGE}`);
  if (!id) throw new Error(`${cmd} needs a campus id:  node tools/campus.mjs ${cmd} <id>`);
  if (cmd === 'fetch') {
    if (opt.only && !['campus', 'context', 'overture'].includes(opt.only)) throw new Error('--only takes campus, context or overture');
    const { fetchAll } = await import('./lib/fetch.mjs');
    await fetchAll(id, { only: opt.only, overture: !opt['no-overture'] });
    return 0;
  }
  if (cmd === 'build') {
    const { build } = await import('./lib/build.mjs');
    const res = await build(id, { list: !!opt.list, all: !!opt.all });
    return res.ok ? 0 : 1;
  }
  if (cmd === 'feedback') {
    const { feedback } = await import('./lib/feedback.mjs');
    let mark = null;
    if (rest[0] === 'mark') { if (!rest[1] || !rest[2]) throw new Error('mark needs a response id and a status:  feedback <id> mark <sid> applied "what was done"'); mark = { sid: rest[1], status: rest[2], note: rest.slice(3).join(' ') }; }
    else if (rest.length) throw new Error(`feedback: unknown "${rest[0]}" (mark <sid> <status> [note])`);
    const res = await feedback(id, { offline: !!opt.offline, mark });
    if (opt.json) console.log(JSON.stringify(res, null, 2));
    else console.log(`feedback ${id}: ${res.total} responses${res.pulled != null ? ` (${res.pulled} new from Tally)` : ''}, ${res.new} to work through, ${res.later} for later -> ${res.inbox}`);
    return 0;
  }
  if (cmd === 'upstream') {
    const { upstream } = await import('./lib/upstream.mjs');
    const res = upstream(id);
    if (opt.json) console.log(JSON.stringify(res, null, 2));
    else { const n = (s) => res.items.filter(i => i.status === s).length; console.log(`upstream ${id}: ${res.items.length} corrections for OpenStreetMap (${n('ready')} ready, ${n('verify first')} to verify first) -> ${res.file}`); }
    return 0;
  }
  if (cmd === 'validate') {
    const { validate, printValidate } = await import('./lib/validate.mjs');
    const res = await validate(id);
    if (opt.json) console.log(JSON.stringify(res, null, 2)); else printValidate(id, res);
    return res.ok ? 0 : 1;
  }
  const { check, printCheck } = await import('./lib/check.mjs');
  const res = await check(id);
  if (opt.json) console.log(JSON.stringify(res, null, 2)); else printCheck(id, res, { all: !!opt.all });
  return res.ok ? 0 : 1;
}

main().then((code) => { process.exitCode = code; }, (e) => { console.error(`campus.mjs: ${e.message}`); process.exitCode = 2; });
