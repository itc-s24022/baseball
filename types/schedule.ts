export interface Pitchers {
    win: string | null;
    loss: string | null;
    save: string | null;
    starter_home: string | null;
    starter_visitor: string | null;
}

export interface Game {
    home_team: string;
    visitor_team: string;
    home_score: number | null;
    visitor_score: number | null;
    status: string;
    stadium: string;
    start_time: string;
    pitchers: Pitchers;
}

export interface DaySchedule {
    date: string;
    weekday: string;
    month: number;
    day: number;
    games: Game[];
}
