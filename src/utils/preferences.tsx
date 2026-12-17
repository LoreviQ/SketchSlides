import { DEFAULT_PREFERENCES, type UserPreferences } from "../types/preferences";
import { CustomSchedule, DEFAULT_SCHEDULE, FixedTime, SessionType } from "../types/session";

export const PREFERENCES_KEY = "sketchslides-preferences";

export function savePreferences(preferences: UserPreferences): void {
    try {
        localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
    } catch {
        // Storage can be disabled or full. Keep using in-memory preferences.
    }
}

export function loadPreferences(): UserPreferences {
    try {
        const saved = localStorage.getItem(PREFERENCES_KEY);
        if (!saved) return DEFAULT_PREFERENCES;
        const parsed = JSON.parse(saved);
        const preferences = { ...DEFAULT_PREFERENCES };
        for (const key of ["mute", "grid", "flip", "greyscale", "timer", "resizeWindow"] as const) {
            if (typeof parsed[key] === "boolean") preferences[key] = parsed[key];
        }
        if (Object.values(SessionType).includes(parsed.sessionType)) preferences.sessionType = parsed.sessionType;
        if (Object.values(FixedTime).includes(parsed.fixedTime)) preferences.fixedTime = parsed.fixedTime;
        if (Number.isSafeInteger(parsed.customFixedTime * 1000) && Number.isSafeInteger(parsed.customFixedTime)
            && parsed.customFixedTime > 0) preferences.customFixedTime = parsed.customFixedTime;
        if (Array.isArray(parsed.schedules)) {
            preferences.schedules = [DEFAULT_SCHEDULE];
            for (const savedSchedule of parsed.schedules) {
                if (savedSchedule?.isDefault) continue;
                const schedule = CustomSchedule.fromObject(savedSchedule);
                if (schedule) preferences.schedules.push(schedule);
            }
        }
        return preferences;
    } catch {
        return DEFAULT_PREFERENCES;
    }
}
