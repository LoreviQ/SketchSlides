function durationLabel(ms: number): string {
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor(ms / 60000) % 60;
    const seconds = (ms % 60000) / 1000;
    return [hours && `${hours}h`, minutes && `${minutes}m`, seconds && `${seconds}s`].filter(Boolean).join(" ") || "0s";
}

export enum SessionType {
    Fixed = "Fixed",
    Schedule = "Schedule",
    Relaxed = "Relaxed",
}

export enum FixedTime {
    ThirtySeconds = "30s",
    FortyFiveSeconds = "45s",
    OneMinute = "1m",
    TwoMinutes = "2m",
    FiveMinutes = "5m",
    TenMinutes = "10m",
    Other = "Other",
}

export class IntervalGroup {
    interval: number; // in milliseconds
    count: number;

    constructor(interval: number, count: number) {
        this.interval = interval;
        this.count = count;
    }

    get isValid(): boolean {
        return Number.isSafeInteger(this.count) && this.count > 0 &&
            Number.isSafeInteger(this.interval) && this.interval > 0;
    }

    timeString(): string {
        return durationLabel(this.interval);
    }
}

export class CustomSchedule {
    title: string;
    intervals: IntervalGroup[];
    isDefault: boolean;

    constructor(title: string, intervals: IntervalGroup[], isDefault = false) {
        this.title = title;
        this.intervals = intervals;
        this.isDefault = isDefault;
    }

    static fromObject(value: unknown): CustomSchedule | null {
        if (!value || typeof value !== "object" || !("title" in value) || typeof value.title !== "string" ||
            !("intervals" in value) || !Array.isArray(value.intervals)) return null;
        const intervals: IntervalGroup[] = [];
        for (const group of value.intervals) {
            if (!group || typeof group !== "object") return null;
            intervals.push(new IntervalGroup(group.interval, group.count));
        }
        const schedule = new CustomSchedule(value.title, intervals);
        return schedule.isValid ? schedule : null;
    }

    get isValid(): boolean {
        return this.intervals.length > 0 && this.intervals.every(group => group.isValid) &&
            Number.isFinite(new Date(this.totalTime).getTime());
    }

    get totalTime(): number {
        let totalTime = 0;
        for (const intervalGroup of this.intervals) {
            totalTime += intervalGroup.count * intervalGroup.interval;
        }
        return totalTime;
    }

    get totalTimeString(): string {
        return durationLabel(this.totalTime);
    }

    // Look up a slide without allocating an array proportional to user-entered counts.
    intervalAt(index: number): number | undefined {
        for (const group of this.intervals) {
            if (index < group.count) return group.interval;
            index -= group.count;
        }
    }
}

export const DEFAULT_SCHEDULE = new CustomSchedule(
    "Default Schedule",
    [
        new IntervalGroup(30000, 12),
        new IntervalGroup(45000, 12),
        new IntervalGroup(60000, 10),
        new IntervalGroup(90000, 10),
        new IntervalGroup(120000, 10),
    ],
    true
);
