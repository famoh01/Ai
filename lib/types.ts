export type Scene = {
  id: string;
  title: string;
  narration: string;
  /** length in seconds */
  duration: number;
  /** index into GRADIENTS */
  gradient: number;
  voice: string;
};

export type Project = {
  id: string;
  title: string;
  genre: string;
  target: number;
  script: string;
  scenes: Scene[];
};

export type ProjectRow = {
  id: string;
  title: string;
  genre: string;
  target_minutes: number;
  script: string;
  scenes: Scene[];
  created_at: string;
  updated_at: string;
};
