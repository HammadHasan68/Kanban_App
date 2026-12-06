export interface CardItem {
  id: string;
  title: string;
  details: string;
  assignee: string;
}

export interface Column {
  id: string;
  dbId?: number;
  title: string;
  cards: CardItem[];
}

export interface CreateCardInput {
  title: string;
  details: string;
  assignee: string;
}

export type ThemeMode = "day" | "night";
