// Local metres around Gate A; +z faces the street and -z enters the school.
// The frontage gate line is approximately parallel to the A/A1 gate alignment.
export const mainEntranceYaw = 0;

// Footprint of the reconstructed entrance assembly, including the hall-side
// porch. These are reference-derived model dimensions, not a measured survey.
export const mainEntranceExtent = {minX:-13.7,maxX:13.4,minZ:-10.6,maxZ:1.5};
export const mainEntranceApron = [
  [-13.7,4],[13.5,4],[13.5,-10.6],[3.8,-10.6],[3.8,-3.2],[-13.7,-3.2],
];

// Canopy roofs are deliberately absent from ground obstacles. Gate leaves are
// partially retracted to preserve a central walking opening over 7 metres wide.
export const mainEntranceObstacles = [
  {x:-6.45,z:0,w:.88,d:1,h:2.9},
  {x:6.45,z:0,w:.88,d:1,h:2.9},
  {x:-13.2,z:0,w:.88,d:1,h:2.75},
  {x:-9.82,z:0,w:6.2,d:.59,h:2.45},
  {x:-4.535,z:0,w:3.05,d:.25,h:2.27},
  {x:5.32,z:0,w:1.48,d:.25,h:2.27},
  {x:8.6,z:-.48,w:3.25,d:3,h:3.05},
  {x:4.45,z:-3.85,w:.84,d:.94,h:5.66},
  {x:4.45,z:-9.8,w:.84,d:.94,h:5.66},
  {x:11.88,z:-7.12,w:1,d:5.67,h:5.54},
  {x:10.4,z:-9.94,w:2.08,d:.18,h:3.1},
];
