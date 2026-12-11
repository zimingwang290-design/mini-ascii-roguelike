/**
 * @file shots.js
 * @description Screenshot / automated scene staging helper for When the Mountain Calls.
 */

import { generatePass } from './world.js';
import { questForSeed } from './quest.js';
import { createEnemy, updateEnemyIntents } from './combat.js';
import { render } from './render.js';

/**
 * Stages a deterministic scene based on query parameters (?shot=...&seed=...).
 * @returns {boolean} True if a shot was staged, false otherwise.
 */
export function handleShotParam() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    if (!shot) return false;

    const seed = params.get('seed') || '1';
    const world = generatePass(seed);
    const quest = questForSeed(seed, world.regions, world.questRegion, 'ice_axe');

    const state = {
        seed,
        world,
        quest,
        currentRegion: world.regions[0],
        player: {
            x: 14,
            y: 8,
            hp: 18,
            maxHp: 20,
            stones: 5,
            gear: ['ice_axe', 'rope'],
            bracing: false,
            counterBonus: false,
            heavyCooldown: 0
        },
        enemiesInRegion: [],
        gearInRegion: [],
        discoveredClues: new Set([1]),
        turnCount: 12,
        logs: [
            "The mountain pass echoes with ancient wind...",
            "A chilling gale blows from the upper heights."
        ],
        gameOver: false,
        victory: false,
        questCompleted: false
    };

    if (shot === 'encounter') {
        state.currentRegion = world.regions[2]; // Glacial Slopes (non-cave visible region)
        state.player.x = 12;
        state.player.y = 8;
        const enemy = createEnemy('wolf', 13, 8); // adjacent so danger tiles are immediately set on player/adjacent
        state.enemiesInRegion = [enemy];
        updateEnemyIntents(state.enemiesInRegion, state.player.x, state.player.y, state.currentRegion.grid);
        state.logs.push("A Mountain Wolf blocks your path!");
        state.logs.push("Prepare to strike or use tactical options!");
    } else if (shot === 'quest') {
        state.currentRegion = world.regions[8]; // Summit
        state.player.x = 14;
        state.player.y = 10;
        state.discoveredClues.add(9);
        state.logs.push(`Discovered clue: ${quest.clueText}`);
    } else if (shot === 'return') {
        state.questCompleted = true;
        state.currentRegion = world.regions[2]; // Glacial Slopes (visible non-cave region)
        // Scatter some avalanche rubble '^' tiles on the map grid
        state.currentRegion.grid[6][14] = '^';
        state.currentRegion.grid[6][15] = '^';
        state.currentRegion.grid[7][14] = '^';
        state.player.x = 14;
        state.player.y = 8;
        state.logs.push("Avalanche rubble blocks the northern shortcut!");
        state.logs.push("Return to Region 1 Base Camp exit to claim victory.");
    } else if (shot === 'end') {
        state.victory = true;
        state.gameOver = true;
        state.currentRegion = world.regions[0]; // Base Camp
        state.player.x = 14;
        state.player.y = 8;
        state.logs.push("Victory! You have conquered When the Mountain Calls.");
    }

    render(state);
    return true;
}
