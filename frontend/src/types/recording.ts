export interface Recording {
  id: number;
  title: string;
  audioUrl: string;
  duration: number;
  recordedAt: string | null;
  createdAt: string;
}