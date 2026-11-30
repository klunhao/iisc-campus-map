// Shared palette (owner: look). Every module takes colours from here, never hard-codes.
// Hand-painted travel-poster pastels: powder blue sky and water, mint and sage greens,
// cream paper, terracotta roofs, warm yellow lantern accents.
// Keys are only ever ADDED; existing keys keep their meaning (values may be tuned).
export const palette = {
  // --- paper, ink, light -------------------------------------------------------------
  paper: '#f3ead8',            // page / frame / far horizon colour: everything fades into it
  paperShade: '#e6d9bd',       // a darker paper, for card edges and far context
  text: '#3d3a35',
  outline: '#3d3a35',          // ink for hard lines (2D map, labels)
  outlineSoft: '#6b5647',      // warm brown the 3D edge pass multiplies towards
  highlight: '#ffb347',        // selection glow
  highlightHot: '#fff0c2',     // core of the selection glow
  sky: { top: '#8fc9e4', mid: '#bfe2ec', horizon: '#f6e7c8', sun: '#fff3d6',
         cloud: '#fffaf0', cloudShade: '#dfe6ee', cloudWarm: '#fbe6cf' },
  light: { sun: '#fff0d2', skyFill: '#e4ebff', groundFill: '#f1e2c2', shadowTint: '#8d93c4' },

  // --- ground ------------------------------------------------------------------------
  ground: '#cfe3a8',           // campus base (soft meadow green)
  groundOutside: '#e8dfc7',    // city outside the campus (warm paper beige)
  boundary: '#b98d5e',         // compound wall
  boundaryCap: '#e9d3ad',      // wall coping
  hedge: '#7fae6a',            // clipped hedge along the wall
  islandShade: '#b7c98f',      // soft band just inside the wall
  road: '#f4ecdc', roadEdge: '#d9c9a8', roadLine: '#fffaf0',
  footway: '#efe2c4', footwayEdge: '#dccba6', path: '#e6d3ac',
  steps: '#e3cfa6', stepsDark: '#c9b388',
  contextRoad: '#efe6d3', contextRoadMajor: '#f7f0e0', contextBlock: '#e3d8bd',
  area: { grass: '#bcd98e', wood: '#8fbf7a', garden: '#c5e09a', park: '#b6d88c', pitch: '#a9d07c', playground: '#e9d79c',
          water: '#8cc9d9', fountain: '#9fd6e3', parking: '#e6e0cc', construction: '#dfe0b4', residential: '#e6dcc4', commercial: '#eadbc8', scrub: '#c8d69a' },
  areaEdge: { grass: '#a6c878', wood: '#79aa67', garden: '#aecd82', park: '#9fc476', pitch: '#93bd68', playground: '#d6c283',
              water: '#6fb3c6', fountain: '#84c3d2', parking: '#d3cbb2', construction: '#c9cc9a', residential: '#d5c9ad', commercial: '#d9c8b1', scrub: '#b3c283' },
  pitchLine: '#f4f8e4',
  water: { shallow: '#a9dbe4', deep: '#6fb3c6', foam: '#f4fbfa', glint: '#fffbe6', bank: '#c9b98f' },

  // --- buildings ---------------------------------------------------------------------
  building: { academic: '#f2d3b3', residential: '#efe0c6', hall: '#e9b9a0', amenity: '#f0c9a4', admin: '#e8c3a0', utility: '#d9d2c4', other: '#eadfcf' },
  roof: { academic: '#c96f53', residential: '#b8866b', hall: '#a65a48', amenity: '#c27b58', admin: '#b4553f', utility: '#9c958a', other: '#b59a82' },
  roofFlat: '#e4d8c2',         // concrete terrace
  roofFlatTints: ['#e9dfca', '#ded6c4', '#e6d6b8', '#d9d6cc'],   // terraces: cream, weathered, clay-washed, grey
  wallTints: ['#f4e7cf', '#efd9a8', '#f0d2c2', '#dcd8cc'],       // cream, pale ochre, soft pink, pale grey stone
  hoarding: '#9cc4b4', hoardingCap: '#f4efe0', siteSlab: '#e6dccb', siteEarth: '#cdb98f',   // construction sites
  gate: '#b4553f',
  landmark: { auditoriumWall: '#c2a093' },   // pinkish-brown rough stone (ref/landmarks.md), softened             // gate posts and gate marks (both views)
  roofTile: ['#c96f53', '#bf6347', '#d27d5f', '#b85a41'],   // Mangalore tile variations
  stone: '#cbbfae',            // grey granite (Main Building, old blocks)
  stoneDark: '#a99c8b',
  plaster: '#f4e7cf',          // cream lime plaster
  trim: '#fbf3e2',             // cornices, columns, window surrounds
  window: '#6f8fa3', windowLit: '#ffd98a', door: '#8a5a3c',
  lantern: '#ffd166', lanternGlow: '#fff1b8',

  // --- nature ------------------------------------------------------------------------
  tree: { leaf: ['#6fa56c', '#86b978', '#5e9872', '#a3c98a', '#79ad74'], flower: ['#e9a0b8', '#f2c14e', '#d9534f', '#b27fd6'], trunk: '#7a5a43',
          leafDark: '#3f7a5c', leafLight: '#b9d996',
          gulmohar: '#e2573f', jacaranda: '#a98bd8', tabebuia: '#f3b6c8', copperpod: '#f2c14e', raintree: '#f0b7c6' },
  shrub: ['#7fae6a', '#93bf73', '#6a9c5e'],
  bird: '#7a6f66',

  // --- floor plans (owner: floors): room fills by kind, plan ink, 3D cutaway ---------
  floors: {
    room: '#efe2c8', office: '#f6d8bb', lab: '#cde4cc', lecture: '#cadfec', hall: '#f5e1a2', library: '#dcd3ea',
    food: '#f4c9b5', shop: '#efcfd4', toilet: '#cfe7e6', stairs: '#e9dfca', lift: '#d9d1c1', service: '#e0dacb',
    corridor: '#fbf6ea', court: '#d2e5ad', void: '#ece4d2',
    wall: '#3d3a35',           // plan ink
    wallSide: '#f4ead6',       // 3D cutaway walls
    wallCut: '#9a6b55',        // 3D cut wall tops (section poché)
    glass: '#a9cbd8',          // windows in plan and cutaway
    slab: '#e6dccb',           // floor slab edges
    pin: '#ffd166', entrance: '#ffb347',
  },

  // --- look refiner (owner: look): city backdrop, site plots, car parks, contact shade, light
  lookRefiner: {
    // the city outside the wall: a soft painted backdrop that fades into the paper
    cityGround: '#ebe2cb', cityBlock: '#dfcdab', cityBlockSoft: '#e5d6b8',
    cityStreet: '#f1e8d6', cityStreetMajor: '#f7f0e2', cityStreetEdge: '#d5c39f',
    cityWall: ['#f3e8d2', '#efdcc0', '#ebe3d4', '#f2dccd'],
    cityRoof: ['#e3d9c7', '#d9d0c0', '#d49a79', '#e8cfb2', '#d2ccc1'],
    cityPark: '#cddcac', cityTree: ['#8fb682', '#83ab7a', '#9fc18c', '#7aa476'], cityTrunk: '#86694f',
    // construction plots: worn ground, scrub, bare-earth aprons round the works, tracks, heaps
    siteGround: '#d6cfa8', siteScrub: '#c2cf99', siteEarth: '#d1b68f', siteTrack: '#c6ab85',
    siteSand: '#ead8a8', siteGravel: '#cbc5b8', siteBrick: '#c98a6c',
    // car parks: paved bays
    parkPave: '#dcd5c5', parkKerb: '#c9c0ab', parkLine: '#f8f3e7',
    // residential landuse: soft green, like a leafy lawn
    residential: '#c8dca3', residentialEdge: '#b4cd8f',
    contactShade: '#a9a8c2',     // multiplied onto the ground at the foot of every wall
    light: { sun: '#ffe7c2', skyFill: '#d6dffa', groundFill: '#f1ddb6' },
    sky: { far: '#dfe3dc' },
    cloud: { lit: '#fffbf3', shade: '#d9dbea', warm: '#fce9d6' },
  },

  // --- buildings refiner (owner: buildings): the three IISc building generations
  // (ref/landmarks.md §8), shared by the 3D blocks and, through styleOf(b), the 2D map.
  buildingsRefiner: {
    // 1910s-50s: granite or cream lime plaster (brick on old quarters), red Mangalore-tile roofs
    heritage: { walls: ['#f2e3c6', '#e9dcc4', '#d9cfbd', '#efd9b4'], brick: '#c98a70', plinth: '#b3aa9b',
                frame: '#8c4b40', shutter: '#6f9e80', quoin: '#f6eedd' },
    // 1960s-80s: flat roofs, cream / pale yellow / buff stone / white rough plaster, coloured fascias
    midcentury: { walls: ['#f1e2bd', '#efe3b0', '#ddd4b6', '#eeeae0', '#f0dcc4'],
                  fascia: { sage: '#93ae79', teal: '#5d9e9a', brick: '#b8604f', white: '#f7f2e6' },
                  sunshade: '#faf5ea', glass: '#7c97a8' },
    // 2010s on: tall off-white / pale peach blocks, big glazing
    modern: { walls: ['#f5f0e7', '#f4dfcc', '#f1e7d8', '#efe4d2'], spandrel: '#e9e1d4', mullion: '#fbf8f1',
              glassTop: '#9fc3d3', glassBot: '#cfe4ea', frame: '#8ea3b3' },
    // warm terraces seen from above: clay-tile washed, sand, lime-white, pale grey (modern)
    terrace: { warm: ['#e6c3a3', '#e9d0b0', '#ead9bf', '#dfbfa4'], modern: ['#e7e2d8', '#ddd9d0'],
               coping: '#f8f1e2', aoShade: '#b49c88' },
    rooftop: { tankDark: '#646c75', tankLight: '#ece6da', tankBlue: '#7d9fbe', ac: '#dedbd2',
               solar: '#5f7ea3', solarFrame: '#dfe4e8', ohTank: '#ddd5c6' },
    // photo-backed colour schemes (ref/landmarks.md §7)
    electrical: { wall: '#dcd5b8', accent: '#4f9696' },     // pale buff stone, teal canopy and bands
    electronic: { wall: '#efece5', accent: '#ad4f43' },     // white rough plaster, brick-red panels
    // construction sites: concrete frame, plywood formwork, green shade net, site cabin, crane
    site: { concrete: '#ddd7cb', formwork: '#dcb27e', net: '#78a891', scaffold: '#b89270',
            cabin: '#8fb3cf', cabinRoof: '#f1eee6', crane: '#efc04f', craneDark: '#9b7a3a', rebar: '#9a6f5a' },
  },

  // --- props (owner: props): street furniture, gates, water towers, parked vehicles.
  // Campus ironwork is painted bottle green (fences, lamp posts); paints stay pastel.
  props: {
    iron: '#3e614c', ironDark: '#3d4e40', brass: '#e5b863',
    wood: '#c0a992', woodDark: '#84573b', seat: '#5d4537',
    steel: '#989894', steelLight: '#c7cac3', tyre: '#635c52', hub: '#ddd3c2',
    red: '#cf563f', blue: '#7aa3ba', teal: '#6aa1a7', yellow: '#ffca5f', green: '#5e9872',
    board: '#4b7560', boardText: '#f6efdc',            // sign boards: green enamel, cream letters
    panel: '#4d4a47', letter: '#e9c27a',                // Main Gate name panel: polished dark stone, brass letters
    tank: '#e9e3d6', tankBand: '#8db7cf',               // water tanks: lime-washed, a blue band
    pot: '#c97b5a', potPlant: '#6f9f63',
    saffron: '#f7a045', flagWhite: '#fbf6ea', flagGreen: '#528c69', chakra: '#5b6596',
    carPaints: ['#fbf3e2', '#e0d6c5', '#82786b', '#cf563f', '#7aa3ba', '#6aa1a7', '#d6bd9e', '#feda93', '#b8d7e3'],
    scooterPaints: ['#726a5f', '#cf563f', '#7aa3ba', '#fbf3e2', '#6aa1a7', '#ffca5f', '#958dc5', '#e0d6c5'],
    bikePaints: ['#cf563f', '#7aa3ba', '#6aa1a7', '#ffca5f', '#786f63', '#5e9872', '#9a8cca'],
    awnings: ['#c96f53', '#6aa1a7', '#ffca5f', '#7aa3ba', '#e5a2ab'],
  },

  // --- campus life (owner: life): walkers, cyclists, Transvahan e-rickshaws, dogs --------
  life: {
    skin: ['#e2b48e', '#cc9874', '#b5805d', '#966a4c'],
    hair: ['#3a302c', '#2c2829', '#5e483b', '#aaa39a'],                        // near-black, black, brown, grey
    shirt: ['#fbf3e2', '#8fc9e4', '#6fb3c6', '#f3b6c8', '#f2c14e', '#e8806a', '#a98bd8', '#cf7a5c',
            '#ffb95e', '#9fd8b8', '#7896c4', '#c9768a', '#efe0c0', '#7fb7a4'],    // cream, powder blue, teal, pink, mustard, coral, lavender, terracotta, marigold, mint, indigo, rose, sand, sea green
    pants: ['#6b84a6', '#4f5d75', '#8f7f69', '#d6c8a8', '#5f5954', '#efe8d8'],    // denim, navy, brown, khaki, charcoal, white
    accent: ['#cf7a5c', '#56789e', '#5c564f', '#6aa05a', '#f2c14e', '#b28ad6', '#e9a0b8', '#e2573f', '#6fb3c6'],   // backpacks, bags, dupattas
    shoe: '#4a4640',
    guardShirt: '#a9c2d8', guardPants: '#4f5d75',                              // security staff, e-rickshaw drivers
    bike: ['#3f3b38', '#3f3b38', '#3f3b38', '#c8574a', '#3f8f8f', '#56789e', '#d9d2c4'],   // mostly black roadsters
    tyre: '#4a4541', spoke: '#d9d2c4', metal: '#bdb6aa', saddle: '#5b473b',
    rickBody: '#f6eedd', rickBand: '#7fb77a', rickFloor: '#8d8578', rickSeat: '#8a5a3c',
    rickGlass: '#bfe0ea', rickLight: '#ffd166', rickPost: '#6b6259',
    line: { red: '#e8705c', green: '#7fbf73', blue: '#6f9fd8', orange: '#f5a85a', purple: '#a98bd8' },   // Transvahan route-board colours, softened
    dog: ['#d8a86e', '#f0e6d2', '#5f5047', '#bb8c5c', '#e3c9a0'],               // tan, white, dark, brown, cream
    dogPatch: ['#f3ead8', '#bb8c5c', '#3f3631', '#e6cfa6', '#8a6a4c'],
    nose: '#3f3631',
    shadow: '#77739a',                                                          // soft blob shadows, multiplied onto the ground
  },

  // --- nature refiner (owner: nature): one set of greens per tree species, their flowers,
  // bark, and the birds. IISc avenues are named after their trees (ref/landmarks.md §8).
  natureRefiner: {
    leaf: {
      rain: ['#5f9068', '#6a9a6c', '#578a63'],          // rain tree: deep blue-green umbrella
      banyan: ['#568a5f', '#5f9263'],
      gulmohar: ['#8cb565', '#82ad60', '#96bd6c'],      // feathery fresh yellow-green
      parkia: ['#76a35c', '#6f9c58'],
      copperpod: ['#86a456', '#7e9d52'],                // olive
      mahogany: ['#55875a', '#5e8e5e'],                 // dense, dark
      mango: ['#54854f', '#5c8d55'],                    // "amra": deep and glossy
      madhuca: ['#5c8a52', '#64925a'],                  // mahua
      neem: ['#79a85d', '#71a05a', '#82ae63'],
      arjuna: ['#6a9a62', '#72a066'],
      tabebuia: ['#8db470', '#86ae6b'],
      javanica: ['#86b277', '#8fb87c'],                 // pink cassia
      bauhinia: ['#7fae6e', '#88b373'],                 // orchid tree ("mandara")
      jacaranda: ['#8cb986', '#96c08b'],                // light, ferny
      ashoka: ['#4b7f54', '#54875a'],                   // drooping false ashoka: deep glossy column
      silveroak: ['#64906c', '#6d9670'],
      eucalyptus: ['#8fb09a', '#9ab9a3', '#86a891'],    // "nilagiri": blue-grey sage
      casuarina: ['#7f9e86', '#89a78c'],                // grey-green
      badam: ['#7aae5e', '#84b665'],                    // Indian almond
      kadamba: ['#6c9e5a', '#75a660'],
      palm: ['#86ad5f', '#7ea85a', '#90b466'],
      tala: ['#6f9463', '#789c66'],                     // palmyra
    },
    bloom: {
      gulmohar: '#f2804f', tabebuia: '#f3a9c5', jacaranda: '#a993de', copperpod: '#f2c445', javanica: '#f6c0d0',
      bauhinia: '#de9ccb', kadamba: '#f2b552', silveroak: '#e8c060', badam: '#d27448', parkia: '#d0583f',
      silver: '#c3d0bb',                                // the pale underside of silver-oak leaves
    },
    sunlit: '#e2eba4',            // the warm light the sunny side of every crown leans towards
    deep: '#46755a',              // what the woods lean towards
    bark: { bark: '#7a5a46', dark: '#62493c', pale: '#e6dac6', grey: '#7c7168', palm: '#a3927b', royal: '#cfc6b6' },
    bird: '#6f645c', egret: '#fbf7ee',
  },
  // --- walking routes (owner: routes): the route is drawn in blue ink, the one hue the painted
  // campus does not use (roofs are terracotta, gulmohar blooms vermilion, paths cream), so it never
  // reads as a road, a roof or a tree in flower. A vermilion flag marks the destination.
  routes: {
    line: '#2b63c6', lineDeep: '#1b3f8a', casing: '#fffaf0', glow: '#fffdf4', steps: '#ffb347',
    start: '#2b63c6', end: '#e0503a', pole: '#6b5444', knob: '#ffd166',
  },
  // --- landmarks refiner (owner: landmarks): colours of the three bespoke models, from their
  // photos (ref/landmarks.md §1-4). The Main Building is silver-grey granite ("a silver-grey
  // granite structure roofed with red tiles", IISc history), cooler than every other wall.
  landmarksRefiner: {
    granite: '#c9c7c0', graniteLight: '#dedbd3', graniteShade: '#aaa7a0', graniteDeep: '#7f7d78',
    veranda: '#ebe6da', bell: '#a07c42',
    mainTile: '#bf6347', mainTile2: '#b85a41', mainTileNew: '#c96f53', mainRidge: '#8f4632',
    mainFrame: '#7a3328', mainGlass: '#545862', door: '#6f4a33',
    forecourt: '#d7ae80',   // renders as about #d2a273 under the warm toon light
    forecourtPave: '#d9d3c4',
    memorial: '#d9d1bf', memorialShade: '#c2b9a6', bronze: '#4a514a',
    audStone: '#b0918a', audSlab: '#f3f0e8', audRoof: '#d8d2c6', audRed: '#c8323f', audPave: '#c99a80',
    audGlass: '#3f4c55', audFrame: '#6c6a66', audCarpet: '#b8333a',
    libWall: '#efe9b4', libFascia: '#8aa35e', libStone: '#bdb5a8', libJali: '#c3c5bf', libGlass: '#6f8f9c',
    libGlassDark: '#4f6672', libFin: '#f6f0d6', libLattice: '#e9e6dc', libLetters: '#4a4a48', libRoof: '#d6d0c0',
    // the swimming pool (ref/photos/commons-IISc_swimming_pool.jpg): turquoise-painted rim, grey
    // concrete coping, a deck of small pinkish-buff tiles, steel ladders
    poolRim: '#5fb4c4', poolCoping: '#d8d4ca', poolDeck: '#d4bba5', poolDeckEdge: '#bfa68f', poolRail: '#b9bcbd',
  },
  // --- fixer (critic pass): calmer, paler versions of a few loud colours
  fixer: {
    hoarding: '#c8d9ca',          // construction hoardings: pale mint sheet, not a dark band
    tankDark: '#b9bcbf',          // rooftop water tanks: small pale shapes, not specks of dirt
    forecourt: '#e3c8a1',         // the Main Building's sand forecourt (photo: #dbba8f to #ddbd96)
    forecourtKerb: '#cfb38c',     // the laid edge round it
    audStone: '#bb9d96',          // auditorium stone, a little lighter
  },
  // --- use: buildings by what they are for (the 2D map "by use" and the map key), softened
  // from the official IISc campus map's key: academic purple, non-academic red, residential
  // brown, auditoriums pink, activities magenta, amenities green, food orange, guest house yellow
  use: {
    academic: '#b4a1d2', office: '#df9484', hall: '#ebb4c4', hostel: '#c99a8c', housing: '#a8887c', food: '#f0b27c',
    amenity: '#bdd486', bank: '#efe2a2', guest: '#ecd585', club: '#cf8db0', sports: '#93c7d8', other: '#e2d8c6',
  },
};
