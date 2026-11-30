export type OpenDayMission = 'hall' | 'library' | 'canteen';

export const openDaySaveKey = 'chong-hwa.open-day.v1';

export const openDayMissions: ReadonlyArray<{
  id: OpenDayMission;
  placeId: string;
  title: string;
  destination: string;
  clue: string;
  image: string;
}> = [
  {
    id: 'hall',
    placeId: 'A',
    title: 'Find the stage',
    destination: 'Kong Chen Hall',
    clue: 'Where do performers face rows of chairs? Find the venue just east of the main gate.',
    image: '/thumbs/guangqiantang-1.jpg',
  },
  {
    id: 'library',
    placeId: 'K',
    title: 'Pin the library',
    destination: 'Chong Hwa Building',
    clue: 'Look for the resource centre in the tall building near Chong Hwa Square.',
    image: '/thumbs/pusatsumber-1.jpg',
  },
  {
    id: 'canteen',
    placeId: 'B',
    title: 'Plan a lunch stop',
    destination: 'Canteen Block',
    clue: 'Follow the east side of campus to the block where students stop for lunch.',
    image: '/thumbs/meishifang-1.jpg',
  },
];

export function readQuest(saved: string | null): number | null {
  return saved !== null && /^[0-3]$/.test(saved) ? Number(saved) : null;
}

export function advanceQuest(progress: number, mission: OpenDayMission): number {
  return openDayMissions[progress]?.id === mission ? progress + 1 : progress;
}
