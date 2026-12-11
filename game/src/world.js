/**
 * @file world.js
 * @description Procedural 3x3 mountain pass region generator for When the Mountain Calls.
 */

import { makeRng } from './rng.js';

const REGION_DEFINITIONS = [
    { id: 1, name: "Base Camp", flavor: "camp", hazard: null, defaultGear: "ice_axe" },
    { id: 2, name: "Whispering Pines", flavor: "pine", hazard: null, defaultGear: "rope" },
    { id: 3, name: "Glacial Slopes", flavor: "ice", hazard: "~", defaultGear: "lantern" },
    { id: 4, name: "Echoing Cavern", flavor: "cave", hazard: "%", defaultGear: null },
    { id: 5, name: "The Frozen Chasm", flavor: "chasm", hazard: ":", defaultGear: null },
    { id: 6, name: "High Ridge", flavor: "ridge", hazard: "~", defaultGear: null },
    { id: 7, name: "Stormy Ascent", flavor: "ice", hazard: "~", defaultGear: null },
    { id: 8, name: "Abyssal Bridge", flavor: "chasm", hazard: ":", defaultGear: null },
    { id: 9, name: "Mountain Summit", flavor: "summit", hazard: null, defaultGear: null }
];

const WIDTH = 28;
const HEIGHT = 16;

/**
 * Generates the 3x3 mountain pass world for the given seed.
 * @param {string|number} seed - The world seed.
 * @returns {Object} World object containing seed, regions array, startRegion (1), and questRegion (9).
 */
export function generatePass(seed) {
    const rng = makeRng(seed);
    const regions = [];

    // Shuffle or vary region flavors slightly if desired, keeping fixed structure for 3x3
    // Region grid: 3x3 (gx, gy from 0 to 2)
    for (let gy = 0; gy < 3; gy++) {
        for (let gx = 0; gx < 3; gx++) {
            const id = gy * 3 + gx + 1;
            const def = REGION_DEFINITIONS.find(d => d.id === id) || REGION_DEFINITIONS[0];
            
            // Exits to neighbours
            const exits = {
                north: gy > 0 ? (gy - 1) * 3 + gx + 1 : null,
                south: gy < 2 ? (gy + 1) * 3 + gx + 1 : null,
                west: gx > 0 ? gy * 3 + (gx - 1) + 1 : null,
                east: gx < 2 ? gy * 3 + (gx + 1) + 1 : null
            };

            regions.push({
                id,
                name: def.name,
                flavor: def.flavor,
                hazard: def.hazard,
                grid: [],
                exits,
                gearSpawns: [],
                enemySpawns: [],
                cluePos: null,
                targetPos: null,
                defaultGear: def.defaultGear
            });
        }
    }

    // Place gear in regions preceding hazards
    // Ice axe in region 1 or 2
    // Rope in region 2 or 3
    // Lantern in region 3 or 4
    const gearPlacements = [
        { type: 'ice_axe', regionId: rng.choice([1, 2]) },
        { type: 'rope', regionId: rng.choice([2, 3]) },
        { type: 'lantern', regionId: rng.choice([3, 4]) }
    ];

    // Build grids for each region
    regions.forEach(region => {
        const grid = [];
        for (let y = 0; y < HEIGHT; y++) {
            let row = '';
            for (let x = 0; x < WIDTH; x++) {
                // Outer walls
                if (x === 0 || x === WIDTH - 1 || y === 0 || y === HEIGHT - 1) {
                    // Check if exit exists on this edge
                    let isExit = false;
                    if (y === 0 && x === Math.floor(WIDTH / 2) && region.exits.north) isExit = true;
                    if (y === HEIGHT - 1 && x === Math.floor(WIDTH / 2) && region.exits.south) isExit = true;
                    if (x === 0 && y === Math.floor(HEIGHT / 2) && region.exits.west) isExit = true;
                    if (x === WIDTH - 1 && y === Math.floor(HEIGHT / 2) && region.exits.east) isExit = true;

                    row += isExit ? '+' : '#';
                } else {
                    // Interior terrain based on flavor
                    let char = '.';
                    if (region.flavor === 'pine' && rng.next() < 0.15) {
                        char = 'T';
                    } else if (region.flavor === 'ice' && rng.next() < 0.25) {
                        char = '~';
                    } else if (region.flavor === 'cave' && rng.next() < 0.20) {
                        char = '%';
                    } else if (region.flavor === 'chasm' && rng.next() < 0.20) {
                        char = ':';
                    } else if (region.flavor === 'ridge' && rng.next() < 0.20) {
                        char = '~';
                    } else if (region.flavor === 'summit' && rng.next() < 0.10) {
                        char = '*';
                    }
                    row += char;
                }
            }
            grid.push(row);
        }

        // Convert grid to mutable char arrays for carving paths and placing objects
        region.grid = grid.map(r => r.split(''));

        // Carve straight corridors between exits and center (WIDTH/2, HEIGHT/2)
        const cx = Math.floor(WIDTH / 2);
        const cy = Math.floor(HEIGHT / 2);

        if (region.exits.north) {
            for (let y = 1; y <= cy; y++) region.grid[y][cx] = '.';
        }
        if (region.exits.south) {
            for (let y = cy; y < HEIGHT - 1; y++) region.grid[y][cx] = '.';
        }
        if (region.exits.west) {
            for (let x = 1; x <= cx; x++) region.grid[cy][x] = '.';
        }
        if (region.exits.east) {
            for (let x = cx; x < WIDTH - 1; x++) region.grid[cy][x] = '.';
        }

        // Place gear if assigned to this region
        gearPlacements.forEach(g => {
            if (g.regionId === region.id) {
                // Find a valid floor tile near center
                let gxPos = cx + rng.range(-3, 3);
                let gyPos = cy + rng.range(-3, 3);
                gxPos = Math.max(2, Math.min(WIDTH - 3, gxPos));
                gyPos = Math.max(2, Math.min(HEIGHT - 3, gyPos));
                region.grid[gyPos][gxPos] = '.'; // ensure floor
                region.gearSpawns.push({ x: gxPos, y: gyPos, type: g.type });
            }
        });

        // Place clue in region 2 or 3 if none yet
        if ((region.id === 2 || region.id === 3) && rng.next() < 0.5) {
            let clueX = cx + rng.range(-4, 4);
            let clueY = cy + rng.range(-3, 3);
            clueX = Math.max(2, Math.min(WIDTH - 3, clueX));
            clueY = Math.max(2, Math.min(HEIGHT - 3, clueY));
            region.cluePos = { x: clueX, y: clueY };
            region.grid[clueY][clueX] = '?';
        }

        // Place enemies in regions 3 through 8
        if (region.id >= 3 && region.id <= 8) {
            const enemyCount = rng.range(1, 3);
            for (let i = 0; i < enemyCount; i++) {
                let ex = rng.range(3, WIDTH - 4);
                let ey = rng.range(3, HEIGHT - 4);
                // avoid center path exactly
                if (ex !== cx && ey !== cy) {
                    region.grid[ey][ex] = '.';
                    const enemyTypes = ['wolf', 'wraith', 'bandit'];
                    region.enemySpawns.push({ x: ex, y: ey, type: rng.choice(enemyTypes) });
                }
            }
        }

        // Place quest target in region 9 (Summit) or chosen quest region
        if (region.id === 9) {
            region.targetPos = { x: cx, y: cy - 2 };
            region.grid[cy - 2][cx] = '*'; // Relic / Shrine / Beast symbol placeholder
        }
    });

    // Ensure region 1 has player start position reference or default gear
    const startRegion = 1;
    const questRegion = 9;

    return {
        seed: String(seed),
        regions,
        startRegion,
        questRegion
    };
}
