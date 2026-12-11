/**
 * @file render.js
 * @description ASCII viewport rendering and side panel UI updates for When the Mountain Calls.
 */

function formatGearName(type) {
    if (!type) return 'None';
    return type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

/**
 * Renders the game state to the DOM (ASCII screen and side panel).
 * @param {Object} state - Current game state
 */
export function render(state) {
    const { player, currentRegion, world, quest, logs, seed, turnCount, enemiesInRegion, gearInRegion, discoveredClues } = state;

    // 1. Render ASCII Map Screen
    const screenEl = document.getElementById('ascii-screen') || document.getElementById('map');
    if (screenEl) {
        const grid = currentRegion.grid;
        const height = grid.length;
        const width = grid[0].length;

        // Build danger tile set for highlighting
        const dangerSet = new Set();
        enemiesInRegion.forEach(e => {
            if (e.hp > 0 && e.intent && e.intent.dangerTiles) {
                e.intent.dangerTiles.forEach(dt => dangerSet.add(`${dt.x},${dt.y}`));
            }
        });

        // Build enemy position map
        const enemyMap = new Map();
        enemiesInRegion.forEach(e => {
            if (e.hp > 0) enemyMap.set(`${e.x},${e.y}`, e);
        });

        // Build gear position map
        const gearMap = new Map();
        gearInRegion.forEach(g => gearMap.set(`${g.x},${g.y}`, g));

        let html = '';
        const hasLantern = player.gear.includes('lantern');
        const viewRadius = hasLantern ? 999 : 2;

        for (let y = 0; y < height; y++) {
            let rowHtml = '';
            for (let x = 0; x < width; x++) {
                const distToPlayer = Math.abs(x - player.x) + Math.abs(y - player.y);
                const isDark = !hasLantern && distToPlayer > viewRadius && currentRegion.flavor === 'cave';

                if (isDark) {
                    rowHtml += '<span style="color: #1f2937;">%</span>';
                    continue;
                }

                const key = `${x},${y}`;
                const isDanger = dangerSet.has(key);
                let char = grid[y][x];
                let color = '#9ca3af'; // default floor/terrain

                if (x === player.x && y === player.y) {
                    char = '@';
                    color = '#60a5fa'; // player
                } else if (enemyMap.has(key)) {
                    const enemy = enemyMap.get(key);
                    char = enemy.glyph;
                    color = enemy.color;
                } else if (gearMap.has(key)) {
                    const gear = gearMap.get(key);
                    char = gear.type === 'ice_axe' ? 'I' : gear.type === 'rope' ? 'R' : 'L';
                    color = '#34d399'; // gear
                } else if (currentRegion.cluePos && currentRegion.cluePos.x === x && currentRegion.cluePos.y === y) {
                    char = '?';
                    color = '#fbbf24'; // clue
                } else if (currentRegion.targetPos && currentRegion.targetPos.x === x && currentRegion.targetPos.y === y) {
                    char = quest.targetGlyph || '*';
                    color = '#f43f5e'; // target
                } else if (char === '#') {
                    color = '#374151'; // wall
                } else if (char === '~') {
                    color = '#38bdf8'; // ice
                } else if (char === ':') {
                    color = '#f43f5e'; // chasm
                } else if (char === 'T') {
                    color = '#059669'; // trees
                } else if (char === '%') {
                    color = '#6b7280'; // dark cave
                } else if (char === '+') {
                    color = '#fbbf24'; // exit / path
                } else if (char === '^') {
                    color = '#d97706'; // avalanche rubble
                }

                if (isDanger) {
                    rowHtml += `<span class="highlight-danger" style="font-weight: bold; color: #ffffff; background-color: #ef4444;">${char}</span>`;
                } else {
                    rowHtml += `<span style="color: ${color};">${char}</span>`;
                }
            }
            html += rowHtml + (y < height - 1 ? '\n' : '');
        }
        screenEl.innerHTML = html;
    }

    // 2. Render Side Panel
    setText('lbl-seed', seed);
    setText('lbl-region', `${currentRegion.id}/9 - ${currentRegion.name}`);
    setText('lbl-quest', quest.title + `: ${quest.actionDesc}`);
    
    const clueRead = discoveredClues.has(currentRegion.id) || discoveredClues.size > 0;
    const clueTextEl = document.getElementById('lbl-clue');
    if (clueTextEl) {
        clueTextEl.textContent = clueRead ? quest.clueText : "No clues discovered yet. Explore and bump '?' runes.";
    }

    setText('lbl-hp', `${player.hp}/${player.maxHp}`);
    setText('lbl-stones', player.stones);
    setText('lbl-gear', player.gear.length > 0 ? player.gear.map(formatGearName).join(', ') : 'None');
    setText('lbl-turns', turnCount);

    // Encounter intent & tactical options display
    const nearestEnemy = enemiesInRegion.find(e => e.hp > 0 && Math.abs(e.x - player.x) + Math.abs(e.y - player.y) <= 5);
    const intentEl = document.getElementById('lbl-intent');
    const tacticalEl = document.getElementById('tactical-options-section');
    if (intentEl) {
        if (nearestEnemy) {
            intentEl.innerHTML = `<span style="color: ${nearestEnemy.color};">${nearestEnemy.name}</span>: ${nearestEnemy.intent.desc}`;
            if (tacticalEl) tacticalEl.style.borderColor = '#ef4444';
        } else {
            intentEl.textContent = "Peaceful / Scouting pass";
            if (tacticalEl) tacticalEl.style.borderColor = '';
        }
    }

    // Action log (last 4 lines)
    const logBox = document.getElementById('log-box');
    if (logBox) {
        const recentLogs = logs.slice(-4);
        logBox.innerHTML = recentLogs.map(l => `<div class="log-line">${escapeHtml(l)}</div>`).join('');
    }
}

function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}

function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
