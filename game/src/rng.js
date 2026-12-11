/**
 * @file rng.js
 * @description Deterministic Mulberry32 PRNG and seed hashing utilities for When the Mountain Calls.
 */

/**
 * Hash any input seed (string or number) into a 32-bit integer.
 * @param {string|number} seed - The input seed.
 * @returns {number} A 32-bit integer hash.
 */
export function hashSeed(seed) {
    if (typeof seed === 'number') {
        return Math.floor(seed) >>> 0;
    }
    const str = String(seed);
    let hash = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
        hash = Math.imul(hash ^ str.charCodeAt(i), 3432918353);
        hash = (hash << 13) | (hash >>> 19);
    }
    hash = Math.imul(hash ^ (hash >>> 16), 2246822507);
    hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
    return (hash ^ (hash >>> 16)) >>> 0;
}

/**
 * Creates a seeded PRNG using the Mulberry32 algorithm.
 * @param {string|number} seed - The initial seed.
 * @returns {Object} PRNG object with next(), range(min, max), choice(arr), shuffle(arr).
 */
export function makeRng(seed = 1) {
    let s = hashSeed(seed);

    return {
        /**
         * Returns a pseudo-random float between 0 (inclusive) and 1 (exclusive).
         * @returns {number}
         */
        next() {
            s |= 0;
            s = (s + 0x6d2b79f5) | 0;
            let t = Math.imul(s ^ (s >>> 15), 1 | s);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        },

        /**
         * Returns a random integer between min (inclusive) and max (inclusive).
         * @param {number} min 
         * @param {number} max 
         * @returns {number}
         */
        range(min, max) {
            return Math.floor(this.next() * (max - min + 1)) + min;
        },

        /**
         * Picks a random element from an array.
         * @template T
         * @param {T[]} arr 
         * @returns {T}
         */
        choice(arr) {
            if (!arr || arr.length === 0) return undefined;
            return arr[Math.floor(this.next() * arr.length)];
        },

        /**
         * Shuffles an array in place using Fisher-Yates and returns it.
         * @template T
         * @param {T[]} arr 
         * @returns {T[]}
         */
        shuffle(arr) {
            for (let i = arr.length - 1; i > 0; i--) {
                const j = Math.floor(this.next() * (i + 1));
                [arr[i], arr[j]] = [arr[j], arr[i]];
            }
            return arr;
        }
    };
}
