/**
 * @file combat.js
 * @description Combat system, enemy AI, telegraphed intents, and player combat actions for When the Mountain Calls.
 */

import { makeRng } from './rng.js';

export const ENEMY_TYPES = {
    WOLF: { type: 'wolf', glyph: 'w', name: 'Mountain Wolf', hp: 8, maxHp: 8, attack: 3, range: 1, color: '#f87171' },
    GOAT_THIEF: { type: 'goat_thief', glyph: 'g', name: 'Goat Thief', hp: 6, maxHp: 6, attack: 2, range: 1, color: '#fbbf24' },
    STONE_WIGHT: { type: 'stone_wight', glyph: 'W', name: 'Stone Wight', hp: 14, maxHp: 14, attack: 4, range: 1, color: '#a78bfa' },
    BEAST: { type: 'beast', glyph: 'B', name: 'Frost Wyrm', hp: 22, maxHp: 22, attack: 6, range: 2, color: '#ef4444' }
};

/**
 * Creates an enemy instance at a position.
 * @param {string} typeKey - 'wolf', 'goat_thief', 'stone_wight', or 'beast'
 * @param {number} x 
 * @param {number} y 
 * @returns {Object} Enemy instance object
 */
export function createEnemy(typeKey, x, y) {
    const template = ENEMY_TYPES[typeKey.toUpperCase()] || ENEMY_TYPES[typeKey] || ENEMY_TYPES.WOLF;
    return {
        id: Math.random().toString(36).substring(2, 9),
        type: template.type,
        name: template.name,
        glyph: template.glyph,
        hp: template.hp,
        maxHp: template.maxHp,
        attack: template.attack,
        range: template.range,
        color: template.color,
        x,
        y,
        intent: { action: 'stalk', desc: 'Stalking player', dangerTiles: [] }
    };
}

/**
 * Updates enemy intents based on player position and distance.
 * @param {Object[]} enemies 
 * @param {number} playerX 
 * @param {number} playerY 
 * @param {string[][]} grid 
 */
export function updateEnemyIntents(enemies, playerX, playerY, grid) {
    enemies.forEach(enemy => {
        const dist = Math.abs(enemy.x - playerX) + Math.abs(enemy.y - playerY);
        if (dist <= 2) {
            enemy.intent = {
                action: 'strike',
                desc: `Preparing to strike (${enemy.attack} DMG)`,
                dangerTiles: [{ x: playerX, y: playerY }]
            };
        } else if (dist <= 5) {
            enemy.intent = {
                action: 'charge',
                desc: 'Charging forward',
                dangerTiles: [{ x: Math.round((enemy.x + playerX) / 2), y: Math.round((enemy.y + playerY) / 2) }]
            };
        } else {
            enemy.intent = {
                action: 'stalk',
                desc: 'Prowling shadows',
                dangerTiles: []
            };
        }
    });
}

/**
 * Resolves enemy turns and attacks against player.
 * @param {Object[]} enemies 
 * @param {Object} player 
 * @param {string[][]} grid 
 * @returns {string[]} Log messages
 */
export function resolveEnemyTurns(enemies, player, grid) {
    const logs = [];
    enemies.forEach(enemy => {
        if (enemy.hp <= 0) return;
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const dist = Math.abs(dx) + Math.abs(dy);

        if (dist <= enemy.range + 1) {
            // Attack player
            let dmg = enemy.attack;
            if (player.bracing) {
                dmg = Math.max(1, Math.floor(dmg / 2));
                logs.push(`${player.bracing ? 'Bracing! ' : ''}${enemy.name} attacks for ${dmg} damage (reduced).`);
                player.counterBonus = true;
            } else {
                logs.push(`${enemy.name} strikes you for ${dmg} damage!`);
            }
            player.hp = Math.max(0, player.hp - dmg);
        } else {
            // Move towards player
            const stepX = enemy.x + Math.sign(dx);
            const stepY = enemy.y + Math.sign(dy);
            if (stepX > 0 && stepX < grid[0].length - 1 && stepY > 0 && stepY < grid.length - 1) {
                if (grid[stepY][stepX] !== '#' && grid[stepY][stepX] !== ':') {
                    enemy.x = stepX;
                    enemy.y = stepY;
                }
            }
        }
    });
    return logs;
}
