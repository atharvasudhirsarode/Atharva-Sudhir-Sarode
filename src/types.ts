export interface Track {
  id: number;
  title: string;
  artist: string;
  url: string;
  cover: string;
}

export type Point = { x: number; y: number };
export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
