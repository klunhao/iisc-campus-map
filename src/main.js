import { startCampusMap } from './shell.js';
// ?pack=<id> opens campuses/<id>/ (ids only: no other paths or sites)
const id = new URLSearchParams(location.search).get('pack');
startCampusMap(/^[a-z0-9-]+$/.test(id || '') ? { pack: `campuses/${id}/` } : {});
