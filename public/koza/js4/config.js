// All gameplay numbers. 1 unit = 1 metre, time in seconds.
export const DT = 1 / 60;
export const LANE = 2.2;
export const V0 = 11, VR = 20, VTAU = 105;          // speed 11 -> 31
export const LANE_T = 0.15;                          // lane change
export const G = 39.6, JUMP_V = 12.28, BOOT_V = 15.95; // apex 1.9 in 620 ms, boots apex 3.2
export const JUMP_T = 0.62, SLIDE_T = 0.6, SLAM_T = 0.11;
export const COYOTE = 0.09, BUFFER = 0.16;
export const HX = 0.36, HD = 0.45, H_STAND = 1.15, H_SLIDE = 0.6; // forgiving goat box
export const BIOME_LEN = 300;                       // a new place every 25 seconds or so
export const FROM = { n: 0 };                        // the place this run starts in, for the pictures
export const BIOMES = ['street', 'garden', 'sunflowers', 'market', 'kupala', 'snow'];
export const GRACE = 35, GRACE_KIND = 45;            // first hit before this is only a stumble; first three runs: two hits, longer
// Speed grows with the speed itself, so the generator and the run always agree. Slow at first, full pace after about a minute.
export const pace = s => (VR - s) / VTAU * (s < 4 ? 0.45 : 1);
export const gapT = (t, kind) => Math.max(0.5, 1.15 - 0.0045 * Math.max(0, t - 45)) + (kind ? 0.55 : 0.4) * Math.max(0, 1 - t / (kind ? 80 : 70)); // seconds between rows
export const CHASE_T = 8, LATE = 120;                           // Grandpa stays close this long

// cls: J jump, S slide, B go round, R run up on top. y0..y1 solid height, len depth, hw half width,
// k: how far it travels towards the goat per metre the goat runs, roll: sideways drift per metre.
export const KINDS = {
  fence:    { cls: 'J', y0: 0, y1: 0.85, len: 0.3, hw: 0.95 },
  pumpkins: { cls: 'J', y0: 0, y1: 0.75, len: 0.8, hw: 0.9 },
  puddle:   { cls: 'J', y0: 0, y1: 0.6,  len: 1.8, hw: 0.85 },
  crates:   { cls: 'J', y0: 0, y1: 0.8,  len: 0.8, hw: 0.9 },
  fire:     { cls: 'J', y0: 0, y1: 0.85, len: 0.8, hw: 0.75 },
  sled:     { cls: 'J', y0: 0, y1: 0.75, len: 1.3, hw: 0.8 },
  geese:    { cls: 'J', y0: 0, y1: 0.75, len: 1.0, hw: 0.8 },
  line:     { cls: 'S', y0: 0.95, y1: 2.6, len: 0.3, hw: 1.0 },
  ladder:   { cls: 'S', y0: 0.95, y1: 2.6, len: 0.5, hw: 1.0 },
  garland:  { cls: 'S', y0: 0.95, y1: 2.6, len: 0.3, hw: 1.0 },
  well:     { cls: 'B', y0: 0, y1: 2.6, len: 1.4, hw: 0.8 },
  outhouse: { cls: 'B', y0: 0, y1: 2.8, len: 1.3, hw: 0.75 },
  haystack: { cls: 'B', y0: 0, y1: 2.6, len: 1.6, hw: 0.85 },
  stall:    { cls: 'B', y0: 0, y1: 2.8, len: 1.4, hw: 0.85 },
  snowman:  { cls: 'B', y0: 0, y1: 2.6, len: 1.3, hw: 0.8 },
  cart:     { cls: 'B', y0: 0, y1: 1.5, len: 3.6, hw: 0.85, stand: true },
  ramp:     { cls: 'R', y0: 0, y1: 1.5, len: 8.0, hw: 0.9, stand: true, ramp: 2.8 },
  table:    { cls: 'R', y0: 0, y1: 1.15, len: 15, hw: 0.9, stand: true, ramp: 2.4 },
  bike:     { cls: 'B', y0: 0, y1: 2.0, len: 1.6, hw: 0.6, k: 0.32 },
  tractor:  { cls: 'B', y0: 0, y1: 2.9, len: 3.0, hw: 0.9, k: 0.32, hard: true },
  bale:     { cls: 'B', y0: 0, y1: 1.9, len: 1.6, hw: 0.8, k: 0.08, roll: 0.17 }
};
// Which props answer to J, S and B in each biome.
export const BIOME_KINDS = {
  street:     { J: ['fence', 'puddle', 'pumpkins'], S: ['line'], B: ['well', 'outhouse', 'cart'] },
  garden:     { J: ['pumpkins', 'fence'], S: ['ladder'], B: ['outhouse', 'well', 'haystack'] },
  sunflowers: { J: ['pumpkins', 'puddle', 'fence'], S: ['ladder', 'line'], B: ['haystack', 'cart'] },
  market:     { J: ['crates', 'pumpkins'], S: ['garland'], B: ['stall', 'cart'] },
  kupala:     { J: ['fire', 'fence'], S: ['garland', 'ladder'], B: ['haystack', 'well'] },
  snow:       { J: ['sled', 'fence'], S: ['line'], B: ['snowman', 'outhouse', 'well'] }
};
export const POWERS = ['magnet', 'boots', 'bucket', 'borsch', 'moto'];
export const POWER_T = { magnet: 8, boots: 8, bucket: 20, borsch: 10, moto: 6 };
export const UP_COST = [100, 300, 800, 2000, 4500];
export const CONTINUE_COST = 100;
export const MAD_NEAR = 10, MAD_T = 4;                // so many near misses without a stumble: the goat turns the tables
export const SLIP_T = 0.95, SLIP_BONUS = 50;         // flight of the slipper; being hit costs nothing but pride
export const VISITS = [240, 800, 1500];             // Grandpa comes back on a scooter, a cart, a tractor
export const WORD = 4, WORD_PRIZE = 50, WORD_MAX = 150;  // letters К О З А: cabbages and a mad goat
export const PLACE_PRIZE = 50;                       // first time in a new place, times its number
export const GIFT = 20;                              // golden cabbage from a neighbour
