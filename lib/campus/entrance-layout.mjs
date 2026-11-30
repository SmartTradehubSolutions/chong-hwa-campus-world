// Local metres around Gate A; +z faces the street and -z enters the school.
// The frontage gate line is approximately parallel to the A/A1 gate alignment.
export const mainEntranceYaw = 0;

// Ground-level assembly only. The elevated connector is part of neighbouring
// buildings, not an isolated porch at the gate. Model dimensions are estimated.
export const mainEntranceExtent = {minX:-15.85,maxX:13.4,minZ:-4.6,maxZ:1};
export const mainEntranceApron = [
  [-15.9,.14],[13.5,.14],[13.5,-5],[-15.9,-5],
];

// +z fronts the street. Lettering belongs on the street-facing brick surfaces.
export const mainEntranceSigns = {
  schoolName:{x:-11.02,y:1.15,z:.292,width:7.45,height:1.1},
  gateLetter:{x:6.45,y:1.91,z:.438,width:.58,height:.82},
};

// Leaves retract to both piers in the playable model. The continuous extended
// scissor gate in the panorama would otherwise prevent entry.
export const mainEntranceObstacles = [
  {x:-6.45,z:0,w:.88,d:1,h:2.6},
  {x:6.45,z:0,w:.88,d:1,h:2.6},
  {x:-15.35,z:0,w:.88,d:1,h:2.3},
  {x:12.85,z:0,w:.88,d:1,h:2.3},
  {x:-11.02,z:0,w:8.18,d:.65,h:2.1},
  {x:9.63,z:0,w:5.78,d:.65,h:2.1},
  {x:-5.32,z:0,w:1.48,d:.25,h:2.27},
  {x:5.32,z:0,w:1.48,d:.25,h:2.27},
  {x:-8.6,z:-2,w:3.25,d:3,h:3.05},
];
