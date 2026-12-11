/**
 * @file input.js
 * @description Keyboard input listener and mapping for When the Mountain Calls.
 */

/**
 * Initializes keyboard listeners.
 * @param {Function} onAction - Callback function receiving action name or key code.
 */
export function initInput(onAction) {
    window.addEventListener('keydown', (e) => {
        // Prevent page scrolling for game control keys
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', '.', 'f', 'b', 't', 'r', 'n', 'F', 'B', 'R', 'N'].includes(e.key)) {
            e.preventDefault();
        }

        let action = null;
        const key = e.key.toLowerCase();

        if (key === 'arrowup' || key === 'w') action = 'MOVE_NORTH';
        else if (key === 'arrowdown' || key === 's') action = 'MOVE_SOUTH';
        else if (key === 'arrowleft' || key === 'a') action = 'MOVE_WEST';
        else if (key === 'arrowright' || key === 'd') action = 'MOVE_EAST';
        else if (key === 'f') action = 'HEAVY_STRIKE';
        else if (key === 'b' || key === '.') action = 'BRACE';
        else if (key === 't') action = 'THROW_STONE';
        else if (key === 'r') action = 'RESTART';
        else if (key === 'n') action = 'NEW_SEED';

        if (action) {
            onAction(action, e);
        }
    });
}
