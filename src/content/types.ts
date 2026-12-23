export type Point = { x: number; y: number };
export type Suggestion = { name: string; description?: string };
export type TextTarget = HTMLInputElement | HTMLTextAreaElement | HTMLElement;
export type InsertionContext = {
  target: TextTarget;
  start: number;
  end: number;
};
