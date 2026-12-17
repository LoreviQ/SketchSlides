import React, { createContext, useContext } from "react";
import type { SelectedFolder } from "../types/preferences";
import type { CustomSchedule } from "../types/session";

interface AppContextType {
    selectedFolder: SelectedFolder | null;
    imageFiles: File[];
    runApp: boolean;
    setRunApp: React.Dispatch<React.SetStateAction<boolean>>;
    selectedSchedule: CustomSchedule;
    setSelectedSchedule: React.Dispatch<React.SetStateAction<CustomSchedule>>;
    handleFolderSelect: () => Promise<void>;
    handleFileSelect: () => void;
    clearSelection: () => Promise<void>;
    selectionProgress: string;
    selectionError: string;
    deleteFile: (index: number) => Promise<boolean>;
    isDragging: boolean;
}

export const AppContext = createContext<AppContextType | undefined>(undefined);

export function useApp() {
    const context = useContext(AppContext);
    if (context === undefined) {
        throw new Error("useApp must be used within an AppProvider");
    }
    return context;
}
