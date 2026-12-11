/**
 * @file main.js
 * @description Main entry point and game loop controller for When the Mountain Calls.
 */

import { generatePass } from './world.js';
import { questForSeed } from './quest.js';
import { createEnemy, updateEnemyIntents, resolveEnemyTurns } from './combat.js';
import { render } from './render.js';
import { initInput } from './input.js';
import { handleShotParam } from './shots.js';

let gameState = null;

function initGame() {
    // Check if screenshot/staged shot requested
    if (handleShotParam()) {
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const seed = params.get('seed') || '1';
    startNewGame(seed);

    initInput((action, e) => handlePlayerAction(action, e));
}

function startNewGame(seed) {
    const world = generatePass(seed);
    const startRegion = world.regions.find(r => r.id === world.startRegion) || world.regions[0];
    const quest = questForSeed(seed, world.regions, world.questRegion, startRegion.defaultGear || 'ice_axe');

    gameState = {
        seed,
        world,
        quest,
        currentRegion: startRegion,
        player: {
            x: Math.floor(28 / 2),
            y: Math.floor(16 / 2),
            hp: 20,
            maxHp: 20,
            stones: 5,
            gear: [],
            bracing: false,
            counterBonus: false,
            heavyCooldown: 0
        },
        enemiesInRegion: [],
        gearInRegion: [...startRegion.gearSpawns],
        discoveredClues: new Set(),
        turnCount: 0,
        regionsVisited: new Set([startRegion.id]),
        logs: [
            "The mountain peak echoes with ancient wind...",
            `Quest: ${quest.title} - ${quest.actionDesc}.`,
            "Use arrow keys or WASD to explore."
        ],
        gameOver: false,
        victory: false,
        questCompleted: false
    };

    spawnEnemiesForCurrentRegion();
    render(gameState);
}

function spawnEnemiesForCurrentRegion() {
    gameState.enemiesInRegion = [];
    gameState.currentRegion.enemySpawns.forEach(es => {
        let typeKey = es.type;
        if (gameState.questCompleted) {
            typeKey = 'stone_wight'; // stronger enemies on return
        }
        const enemy = createEnemy(typeKey, es.x, es.y);
        gameState.enemiesInRegion.push(enemy);
    });
    updateEnemyIntents(gameState.enemiesInRegion, gameState.player.x, gameState.player.y, gameState.currentRegion.grid);
}

function handlePlayerAction(action) {
    if (!gameState || gameState.gameOver) {
        if (action === 'RESTART') {
            startNewGame(gameState ? gameState.seed : '1');
        } else if (action === 'NEW_SEED') {
            const newSeed = Math.floor(Math.random() * 100000).toString();
            window.location.search = `?seed=${newSeed}`;
        }
        return;
    }

    if (action === 'RESTART') {
        startNewGame(gameState.seed);
        return;
    }
    if (action === 'NEW_SEED') {
        const newSeed = Math.floor(Math.random() * 100000).toString();
        window.location.search = `?seed=${newSeed}`;
        return;
    }

    let dx = 0;
    let dy = 0;

    if (action === 'MOVE_NORTH') dy = -1;
    else if (action === 'MOVE_SOUTH') dy = 1;
    else if (action === 'MOVE_WEST') dx = -1;
    else if (action === 'MOVE_EAST') dx = 1;

    gameState.player.bracing = false;

    if (dx !== 0 || dy !== 0) {
        const nx = gameState.player.x + dx;
        const ny = gameState.player.y + dy;
        const grid = gameState.currentRegion.grid;

        if (ny >= 0 && ny < grid.length && nx >= 0 && nx < grid[0].length) {
            const tile = grid[ny][nx];

            // Check walls
            if (tile === '#') {
                gameState.logs.push("A solid wall of cold rock blocks your way.");
            } else {
                // Check enemies
                const enemyHit = gameState.enemiesInRegion.find(e => e.hp > 0 && e.x === nx && e.y === ny);
                if (enemyHit) {
                    // Bump attack
                    let dmg = 3;
                    if (gameState.player.counterBonus) {
                        dmg += 3;
                        gameState.player.counterBonus = false;
                        gameState.logs.push("Counter-attack bonus strike!");
                    }
                    enemyHit.hp -= dmg;
                    gameState.logs.push(`You strike ${enemyHit.name} for ${dmg} damage! (${enemyHit.hp}/${enemyHit.maxHp} HP)`);
                    if (enemyHit.hp <= 0) {
                        gameState.logs.push(`${enemyHit.name} is defeated!`);
                    }
                } else {
                    // Check hazards & movement
                    let canMove = true;

                    if (tile === '~') {
                        // Ice hazard
                        if (!gameState.player.gear.includes('ice_axe')) {
                            gameState.logs.push("You slip on the icy slope without an Ice Axe (-2 HP)! Slipping further...");
                            gameState.player.hp = Math.max(0, gameState.player.hp - 2);
                            nx = Math.max(1, Math.min(grid[0].length - 2, nx + dx));
                            ny = Math.max(1, Math.min(grid.length - 2, ny + dy));
                        } else {
                            gameState.logs.push("Your Ice Axe firmly grips the glacial ice.");
                        }
                    } else if (tile === ':') {
                        // Chasm hazard
                        if (!gameState.player.gear.includes('rope')) {
                            gameState.logs.push("A yawning chasm blocks your way! You need a Rope to cross safely.");
                            canMove = false;
                        } else {
                            gameState.logs.push("You secure your Rope and cross the chasm.");
                        }
                    } else if (tile === '?') {
                        // Clue inscription
                        gameState.discoveredClues.add(gameState.currentRegion.id);
                        gameState.logs.push(`Ancient Clue Read: ${gameState.quest.clueText}`);
                    } else if (tile === '*' || tile === gameState.quest.targetGlyph) {
                        // Quest target interaction
                        if (gameState.currentRegion.id === gameState.quest.targetRegionId && !gameState.questCompleted) {
                            gameState.questCompleted = true;
                            gameState.logs.push(`QUEST COMPLETE: ${gameState.quest.completion}`);
                            gameState.logs.push("Avalanche rubble blocks shortcuts! Return to Base Camp (Region 1) exit to win.");
                        }
                    } else if (tile === '+') {
                        // Exit check
                        const exits = gameState.currentRegion.exits;
                        let targetRegionId = null;
                        if (ny === 0) targetRegionId = exits.north;
                        else if (ny === grid.length - 1) targetRegionId = exits.south;
                        else if (nx === 0) targetRegionId = exits.west;
                        else if (nx === WIDTH - 1) targetRegionId = exits.east;

                        if (targetRegionId) {
                            // Check if region 1 exit after quest = victory
                            if (gameState.questCompleted && gameState.currentRegion.id === 1 && targetRegionId === null) {
                                triggerVictory();
                                return;
                            }

                            const nextReg = gameState.world.regions.find(r => r.id === targetRegionId);
                            if (nextReg) {
                                gameState.currentRegion = nextReg;
                                gameState.regionsVisited.add(nextReg.id);
                                gameState.gearInRegion = [...nextReg.gearSpawns];
                                spawnEnemiesForCurrentRegion();
                                // Position player at opposite side
                                if (ny === 0) gameState.player.y = grid.length - 2;
                                else if (ny === grid.length - 1) gameState.player.y = 1;
                                else if (nx === 0) gameState.player.x = grid[0].length - 2;
                                else if (nx === WIDTH - 1) gameState.player.x = 1;

                                gameState.logs.push(`Entered ${nextReg.name} (Region ${nextReg.id}/9).`);
                                canMove = false;
                            }
                        }
                    }

                    if (canMove) {
                        gameState.player.x = nx;
                        gameState.player.y = ny;

                        // Check gear pickups
                        const gearIndex = gameState.gearInRegion.findIndex(g => g.x === nx && g.y === ny);
                        if (gearIndex >= 0) {
                            const foundGear = gameState.gearInRegion[gearIndex];
                            gameState.player.gear.push(foundGear.type);
                            gameState.gearInRegion.splice(gearIndex, 1);
                            gameState.logs.push(`You found and equipped: ${foundGear.type.replace('_', ' ').toUpperCase()}!`);
                        }
                    }
                }
            }
        }
    } else if (action === 'HEAVY_STRIKE') {
        if (gameState.player.heavyCooldown > 0) {
            gameState.logs.push(`Heavy strike is on cooldown (${gameState.player.heavyCooldown} turns).`);
        } else {
            const adjacentEnemy = gameState.enemiesInRegion.find(e => e.hp > 0 && Math.abs(e.x - gameState.player.x) + Math.abs(e.y - gameState.player.y) <= 1);
            if (adjacentEnemy) {
                adjacentEnemy.hp -= 7;
                gameState.player.heavyCooldown = 3;
                gameState.logs.push(`HEAVY STRIKE on ${adjacentEnemy.name} for 7 damage!`);
                if (adjacentEnemy.hp <= 0) gameState.logs.push(`${adjacentEnemy.name} is slain!`);
            } else {
                gameState.logs.push("No enemy in range for a heavy strike.");
            }
        }
    } else if (action === 'BRACE') {
        gameState.player.bracing = true;
        gameState.logs.push("You brace against incoming blows (incoming damage halved, counter attack primed).");
    } else if (action === 'THROW_STONE') {
        if (gameState.player.stones <= 0) {
            gameState.logs.push("You have no stones left to throw.");
        } else {
            gameState.player.stones--;
            const nearestEnemy = gameState.enemiesInRegion.find(e => e.hp > 0 && Math.abs(e.x - gameState.player.x) + Math.abs(e.y - gameState.player.y) <= 4);
            if (nearestEnemy) {
                nearestEnemy.hp -= 2;
                gameState.logs.push(`You throw a stone hitting ${nearestEnemy.name} for 2 damage! (${nearestEnemy.stones} stones left)`);
                if (nearestEnemy.hp <= 0) gameState.logs.push(`${nearestEnemy.name} collapses from the stone strike!`);
            } else {
                gameState.logs.push(`You toss a stone into the snow. (${gameState.player.stones} stones left)`);
            }
        }
    }

    // Decrement heavy cooldown
    if (gameState.player.heavyCooldown > 0) gameState.player.heavyCooldown--;

    // Resolve enemy turns & intents
    updateEnemyIntents(gameState.enemiesInRegion, gameState.player.x, gameState.player.y, gameState.currentRegion.grid);
    const combatLogs = resolveEnemyTurns(gameState.enemiesInRegion, gameState.player, gameState.currentRegion.grid);
    combatLogs.forEach(l => gameState.logs.push(l));

    gameState.turnCount++;

    // Check win condition: if quest completed and player is back in Region 1 near start/exit
    if (gameState.questCompleted && gameState.currentRegion.id === 1) {
        triggerVictory();
        return;
    }

    // Check death condition
    if (gameState.player.hp <= 0) {
        gameState.gameOver = true;
        gameState.logs.push("You have succumbed to the freezing mountain pass... Game Over.");
        triggerGameOverOverlay();
    }

    render(gameState);
}

function triggerVictory() {
    gameState.victory = true;
    gameState.gameOver = true;
    gameState.logs.push("VICTORY! You have completed your quest and returned safely from the mountain.");
    
    const screenEl = document.getElementById('ascii-screen');
    if (screenEl) {
        const overlay = document.createElement('div');
        overlay.style.position = 'absolute';
        overlay.style.top = '50%';
        overlay.style.left = '50%';
        overlay.style.transform = 'translate(-50%, -50%)';
        overlay.style.background = 'rgba(17, 24, 39, 0.95)';
        overlay.style.border = '2px solid #34d399';
        overlay.style.padding = '30px';
        overlay.style.textAlign = 'center';
        overlay.style.color = '#f3f4f6';
        overlay.style.boxShadow = '0 20px 25px rgba(0,0,0,0.9)';
        overlay.style.zIndex = '100';
        overlay.innerHTML = `
            <h2 style="font-size: 24px; color: #34d399; margin-bottom: 12px;">VICTORY</h2>
            <p style="margin-bottom: 12px; font-size: 14px; color: #d1d5db;">${gameState.quest.outcome}</p>
            <div style="font-size: 13px; color: #fbbf24; margin-bottom: 8px;">Quest: ${gameState.quest.title}</div>
            <div style="font-size: 13px; color: #60a5fa; margin-bottom: 16px;">Seed: ${gameState.seed} | Turns: ${gameState.turnCount} | Regions Visited: ${gameState.regionsVisited.size}/9</div>
            <div style="font-size: 12px; color: #9ca3af;">Press R to restart or N for a new seed.</div>
        `;
        const viewport = document.getElementById('viewport-pane');
        if (viewport) viewport.appendChild(overlay);
    }
}

function triggerGameOverOverlay() {
    const screenEl = document.getElementById('ascii-screen');
    if (screenEl) {
        const overlay = document.createElement('div');
        overlay.style.position = 'absolute';
        overlay.style.top = '50%';
        overlay.style.left = '50%';
        overlay.style.transform = 'translate(-50%, -50%)';
        overlay.style.background = 'rgba(17, 24, 39, 0.95)';
        overlay.style.border = '2px solid #ef4444';
        overlay.style.padding = '30px';
        overlay.style.textAlign = 'center';
        overlay.style.color = '#f3f4f6';
        overlay.style.boxShadow = '0 20px 25px rgba(0,0,0,0.9)';
        overlay.style.zIndex = '100';
        overlay.innerHTML = `
            <h2 style="font-size: 24px; color: #ef4444; margin-bottom: 12px;">YOU DIED</h2>
            <p style="margin-bottom: 16px; font-size: 14px; color: #9ca3af;">The freezing winds claim another climber.</p>
            <div style="font-size: 13px; color: #fbbf24; margin-bottom: 16px;">Seed: ${gameState.seed} | Turns: ${gameState.turnCount} | Regions Visited: ${gameState.regionsVisited.size}/9</div>
            <div style="font-size: 12px; color: #34d399;">Press R to restart or N for a new seed.</div>
        `;
        const viewport = document.getElementById('viewport-pane');
        if (viewport) viewport.appendChild(overlay);
    }
}

window.addEventListener('DOMContentLoaded', initGame);
