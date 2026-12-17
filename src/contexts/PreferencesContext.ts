import { createContext, useContext } from "react";
import type { UserPreferences } from "../types/preferences";

interface PreferencesContextType {
    preferences: UserPreferences;
    updatePreferences: (updates: Partial<UserPreferences>) => void;
}

export const PreferencesContext = createContext<PreferencesContextType | undefined>(undefined);

export function usePreferences() {
    const context = useContext(PreferencesContext);
    if (context === undefined) {
        throw new Error("usePreferences must be used within a PreferencesProvider");
    }
    return context;
}

export function preferenceUpdater<K extends keyof UserPreferences>(
    key: K,
    updatePreferences: (updates: Partial<UserPreferences>) => void
) {
    // Return a function that updates the preference
    return (value: UserPreferences[K]) => {
        updatePreferences({ [key]: value });
    };
}
