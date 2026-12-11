/**
 * @file quest.js
 * @description Quest generation and lore clues for When the Mountain Calls.
 */

import { makeRng } from './rng.js';

/**
 * Quest types available in the mountain pass.
 */
export const QUEST_TYPES = {
    RECOVER_RELIC: 'recover_relic',
    BREAK_CURSE: 'break_curse',
    DRIVE_OUT_BEAST: 'drive_out_beast'
};

const QUEST_TEMPLATES = [
    {
        type: QUEST_TYPES.RECOVER_RELIC,
        title: "The Lost Heirloom",
        targetName: "Frost Jewel",
        targetGlyph: "*",
        actionDesc: "recover the lost frost jewel",
        completion: "You secure the glittering frost jewel as ancient warding winds subside around you.",
        outcome: "Carrying the heirloom back down, you have honored the mountain's ancient legacy."
    },
    {
        type: QUEST_TYPES.BREAK_CURSE,
        title: "Silencing the Monolith",
        targetName: "Obsidian Shrine",
        targetGlyph: "O",
        actionDesc: "shatter the cursed obsidian shrine",
        completion: "With a sharp blow, the dark shrine cracks and the oppressive shadow lifts from the peak.",
        outcome: "The mountain pass breathes anew, freed from the dark whisper of the curse."
    },
    {
        type: QUEST_TYPES.DRIVE_OUT_BEAST,
        title: "Bane of the Ridge",
        targetName: "Frost Wyrm Alpha",
        targetGlyph: "W",
        actionDesc: "defeat the lurking frost beast",
        completion: "The fierce beast roars one last time before fleeing into the upper snows, defeated.",
        outcome: "The trail is safe once more for travelers and climbers who dare the heights."
    }
];

const GEAR_NAMES = {
    'ice_axe': 'Ice Axe',
    'rope': 'Rope',
    'lantern': 'Lantern'
};

/**
 * Generates a deterministic quest and clue for the given seed, world regions, and target region.
 * @param {string|number} seed - Seed for quest generation.
 * @param {Object[]} regions - Array of region objects from world.js.
 * @param {number} questRegionId - The region ID where the quest objective resides.
 * @param {string} requiredGear - The gear required to reach/solve the quest region ('ice_axe', 'rope', 'lantern').
 * @returns {Object} Quest dossier containing title, type, targetName, targetGlyph, clueText, completion, outcome, etc.
 */
export function questForSeed(seed, regions, questRegionId, requiredGear) {
    const rng = makeRng(seed);
    const template = rng.choice(QUEST_TEMPLATES);
    const targetRegion = regions.find(r => r.id === questRegionId) || regions[regions.length - 1];
    
    const gearName = GEAR_NAMES[requiredGear] || 'special gear';
    
    // Construct evocative clue text pointing to region name and required gear
    const clueTemplates = [
        `"To reach the ${targetRegion.name} where the ${template.targetName} lies, you shall surely need a trusty ${gearName} to conquer the hazards."`,
        `"Listen to the wind over the pass: the path to the ${targetRegion.name} is barred without a ${gearName}."`,
        `"An old climber's journal reads: 'Beware the depths of ${targetRegion.name}; bring a ${gearName} or turn back before the trial.'"`,
        `"Whispers in the snow speak of the ${targetRegion.name}. Seek the ${template.targetName} there, but take a ${gearName} along your climb."`
    ];
    
    const clueText = rng.choice(clueTemplates);

    return {
        type: template.type,
        title: template.title,
        targetName: template.targetName,
        targetGlyph: template.targetGlyph,
        actionDesc: template.actionDesc,
        targetRegionId: targetRegion.id,
        targetRegionName: targetRegion.name,
        requiredGear,
        gearName,
        clueText,
        completion: template.completion,
        outcome: template.outcome
    };
}
