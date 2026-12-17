import { useEffect, useRef, useState, type ReactNode } from "react";
import { AppContext } from "./AppContext";
import { PreferencesContext } from "./PreferencesContext";
import { useFileManager } from "../hooks/fileManager";
import type { UserPreferences } from "../types/preferences";
import { DEFAULT_SCHEDULE } from "../types/session";
import { loadPreferences, savePreferences } from "../utils/preferences";

export function AppProvider({ children }: { children: ReactNode }) {
    const [runApp, setRunApp] = useState(false);
    const files = useFileManager(runApp, setRunApp);
    const [selectedSchedule, setSelectedSchedule] = useState(DEFAULT_SCHEDULE);

    return (
        <AppContext.Provider value={{ ...files, runApp, setRunApp, selectedSchedule, setSelectedSchedule }}>
            {children}
        </AppContext.Provider>
    );
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
    const [preferences, setPreferences] = useState(loadPreferences);
    const initialPreferences = useRef(preferences);
    useEffect(() => {
        if (preferences !== initialPreferences.current) savePreferences(preferences);
    }, [preferences]);

    const updatePreferences = (updates: Partial<UserPreferences>) => {
        setPreferences((prev) => ({ ...prev, ...updates }));
    };

    return (
        <PreferencesContext.Provider value={{ preferences, updatePreferences }}>{children}</PreferencesContext.Provider>
    );
}
