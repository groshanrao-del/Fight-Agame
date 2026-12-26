/**
 * Cohesive original cartoon color palette for BATTLE ROYALE.
 * Inspired by vibrant sunlit low-poly survival worlds with crisp contrast.
 */
export const PALETTE = {
  // Sky & Atmosphere
  skyTop: '#2f82e6',
  skyMid: '#69bdf9',
  skyHorizon: '#c9edff',
  fogColor: '#bfe4fa',
  cloudLight: '#f8fcff',
  cloudShadow: '#d9ecf8',

  // Water
  oceanDeep: '#0d567c',
  oceanMid: '#1582a8',
  shallowWater: '#34c4cb',
  foam: '#e6fbff',
  lakeWater: '#2199d4',
  lakeShallow: '#58d4e8',

  // Terrain
  sandLight: '#ebd4a2',
  sandWarm: '#dbb57b',
  grassBright: '#72bf53',
  grassLush: '#5ca945',
  grassHigh: '#88c962',
  grassDry: '#9eb654',
  desertSand: '#dfb272',
  desertMesa: '#c88d57',
  forestFloor: '#305740',
  forestMoss: '#3d6b47',
  militaryGravel: '#8c9499',
  militaryConcrete: '#a8b0b5',
  cliffLight: '#768287',
  cliffDark: '#515d63',
  cliffWarm: '#8c7459',
  peakSnow: '#e9f2f7',

  // Vegetation
  pineBright: '#4b9e42',
  pineMid: '#37823a',
  pineDark: '#23593a',
  forestPineA: '#1c4a38',
  forestPineB: '#255c44',
  leafWarm: '#7bc754',
  leafGolden: '#9fd057',
  trunk: '#6e4a31',
  trunkDark: '#4a3324',
  cactus: '#4b9b56',
  reed: '#769e4a',

  // Structures
  valleyWall: '#f4e6cf',
  valleyRoofRed: '#d15643',
  valleyRoofWood: '#8c5633',
  desertHouses: ['#e86f51', '#f0b849', '#38a3a5', '#f2e2c4', '#d97a4a', '#5fa8d3'],
  desertTrim: '#fff3df',
  militaryOlive: '#5c6b50',
  militarySlate: '#4a5661',
  militaryAccent: '#e89d2f',
  militaryRoof: '#3a434c',
  woodLight: '#b38152',
  woodMid: '#8a5d3b',
  woodDark: '#5c3c27',
  boatHull: '#d9534f',
  boatTrim: '#f7e6c9',

  // Characters
  shadowPrimary: '#1a1829',
  shadowSecondary: '#6c3be8',
  shadowGlow: '#b76dff',

  blazePrimary: '#e85d2a',
  blazeSecondary: '#c92a2a',
  blazeGlow: '#ffae3d',

  titanPrimary: '#2c68b8',
  titanSecondary: '#6b7785',
  titanGlow: '#5ce1ff',

  novaPrimary: '#08b8d6',
  novaSecondary: '#eaf6fc',
  novaGlow: '#5cf2ff',

  // UI/World Accents
  beaconCyan: '#35e6ff',
  stoneLight: '#9aa5ab',
  stoneDark: '#647078',
  mountainFarA: '#bcdff0',
  mountainFarB: '#9ec8de',
} as const;

export const FLAT_MAT_DEFAULTS = {
  flatShading: true,
  roughness: 0.88,
  metalness: 0.04,
} as const;
