export type CampusFootprintPoint = readonly [x: number, z: number];
export type CampusFootprint = readonly CampusFootprintPoint[];
export type CampusBlockCode = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J' | 'K' | 'L';
export type FrontGateCode = 'A' | 'A1' | 'B' | 'C';

export const campusBoundary: CampusFootprint;
export const mappedFootprints: Readonly<Record<CampusBlockCode, CampusFootprint>>;
export const quadrangleCourt: CampusFootprint;
export const pondOutline: CampusFootprint;
export const volleyballOutline: CampusFootprint;
export const dataranOutline: CampusFootprint;
export const sportsTrackOutline: CampusFootprint;
export const frontGates: Readonly<Record<FrontGateCode, { readonly x: number; readonly z: number }>>;
export const frontRoad: readonly CampusFootprintPoint[];
