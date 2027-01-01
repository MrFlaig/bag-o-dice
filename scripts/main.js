import { DiceSystem } from "../../dice-so-nice/api.js";
import { addFeltColors } from "./moppet.js";

const MODULE_ID = "bag-o-dice";
const GROUP = "Bag o' Dice";
const DICE_TYPES = ["d4", "d6", "d8", "d10", "d12", "d20", "d100"];

Hooks.once("diceSoNiceReady", (dice3d) => {
  const moppet = new DiceSystem("moppet", "Moppet", "default", GROUP);
  addFeltColors(moppet);
  dice3d.addSystem(moppet);

  for (const type of DICE_TYPES) {
    dice3d.addDicePreset({
      type,
      system: moppet.id,
      modelFile: `modules/${MODULE_ID}/models/moppet/${type}.glb`,
    });
  }
});
