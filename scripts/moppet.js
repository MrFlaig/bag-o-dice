// Panel and numeral colours are in the order of the slots stored in the models.
const FELT_COLORS = {
  toybox: {
    panels: ["#d7262e", "#f2b705", "#1f5fbf", "#2e9d4a", "#f07c1b", "#7b3fa0"],
    numerals: ["#fbf7ee", "#d7262e", "#fbf7ee", "#fbf7ee", "#fbf7ee", "#fbf7ee"],
    thread: "#fbf7ee",
  },
  nursery: {
    panels: ["#d29aa4", "#8fb2be", "#dcc58a", "#9cbc96", "#b6a4cc", "#dcb088"],
    numerals: ["#5d4e7a", "#5d4e7a", "#5d4e7a", "#5d4e7a", "#5d4e7a", "#5d4e7a"],
    thread: "#f6f1e8",
  },
  boho: {
    panels: ["#c9962f", "#b85c3c", "#8a9a6b", "#c48a86", "#e6d9bf", "#4f7c7a"],
    numerals: ["#f1e7d0", "#f1e7d0", "#f1e7d0", "#f1e7d0", "#b85c3c", "#f1e7d0"],
    thread: "#7a4a2a",
  },
  hedgerow: {
    panels: ["#a8432f", "#d4b04a", "#3f5f86", "#6b4a32", "#6f7f4a", "#5e3a52"],
    numerals: ["#efe4cc", "#4a2e20", "#efe4cc", "#efe4cc", "#efe4cc", "#efe4cc"],
    thread: "#3f2a1c",
  },
  undyed: {
    panels: ["#d6c8ab", "#9a8670", "#c2a67f", "#6f5a48", "#ebe2cc", "#a8977c"],
    numerals: ["#4a3a2e", "#f0e8d4", "#4a3a2e", "#f0e8d4", "#4a3a2e", "#f0e8d4"],
    thread: "#4a3527",
  },
};

export function addFeltColors(system) {
  system.addSettingSelect({
    id: "feltColors",
    name: "BAG_O_DICE.Moppet.FeltColors",
    defaultValue: "toybox",
    options: {
      toybox: "BAG_O_DICE.Moppet.Toybox",
      nursery: "BAG_O_DICE.Moppet.Nursery",
      boho: "BAG_O_DICE.Moppet.Boho",
      hedgerow: "BAG_O_DICE.Moppet.Hedgerow",
      undyed: "BAG_O_DICE.Moppet.Undyed",
    },
  });
  system.registerBeforeShaderCompileCallback(colorFelt);
}

function colorFelt(shader, material, diceType, appearance) {
  const felt = FELT_COLORS[appearance.systemSettings?.feltColors] ?? FELT_COLORS.toybox;
  const toColor = (hex) => material.color.clone().set(hex);

  shader.uniforms.feltColors = { value: [...felt.panels, ...felt.numerals].map(toColor) };
  shader.uniforms.feltThread = { value: toColor(felt.thread) };
  // DsN's simpler lighting is brighter.
  const realistic = game.dice3d.DiceFactory.realisticLighting;
  shader.uniforms.feltExposure = { value: realistic ? 1 : 0.7 };
  // The models keep this map in the clearcoat slot, but have no clearcoat.
  // Red: thread. Green: light and dark felt. Blue: stray fibres.
  shader.uniforms.feltData = { value: material.clearcoatMap };

  // _slot: 0-5 for the panels, 6-11 for the numerals.
  shader.vertexShader = `
    attribute float _slot;
    varying float feltSlot;
    ${shader.vertexShader}
  `.replace(
    "#include <project_vertex>",
    `feltSlot = _slot;
    #include <project_vertex>`,
  );

  shader.fragmentShader = `
    uniform vec3 feltColors[12];
    uniform vec3 feltThread;
    uniform float feltExposure;
    uniform sampler2D feltData;
    varying float feltSlot;
    ${shader.fragmentShader}
  `
    .replace(
      "#include <map_fragment>",
      `#include <map_fragment>
      vec3 feltMap = texture2D(feltData, vMapUv).rgb;
      int slot = int(feltSlot + 0.5);
      // Stray fibres have the colour of another panel.
      int straySlot = slot < 6 ? (slot + 3) % 6 : (slot - 4) % 6;
      vec3 felt = feltColors[slot] * (0.6 + 0.8 * feltMap.g);
      felt = mix(felt, feltColors[straySlot], feltMap.b);
      felt = mix(felt, feltThread * (0.84 + 0.16 * feltMap.g), feltMap.r);
      diffuseColor.rgb = felt * feltExposure;`,
    )
    .replace(
      "#include <lights_physical_fragment>",
      `#include <lights_physical_fragment>
      // The fuzz: a lighter tint of the felt, weaker on the thread.
      material.sheenColor = mix(diffuseColor.rgb, vec3(1.0), 0.3) * mix(0.55, 0.25, feltMap.r);`,
    );
}
