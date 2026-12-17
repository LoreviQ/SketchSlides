import { useState } from "react";
import { useApp } from "../contexts/AppContext";
import { usePreferences } from "../contexts/PreferencesContext";
import { SessionType } from "../types/session";

export function useImageManagement() {
    const { imageFiles, deleteFile, setRunApp, selectedSchedule } = useApp();
    const { preferences } = usePreferences();
    const scheduled = preferences.sessionType === SessionType.Schedule;
    const [imageOrder, setImageOrder] = useState(() => generateRandomOrder(imageFiles.length));
    const [orderIndex, setOrderIndex] = useState(0);
    const [intervalIndex, setIntervalIndex] = useState(0);
    const [isDeleting, setIsDeleting] = useState(false);
    const fileIndex = imageOrder[orderIndex];
    const currentFile = imageFiles[fileIndex];

    function next() {
        if (isDeleting) return;
        if (scheduled) {
            if (selectedSchedule.intervalAt(intervalIndex + 1) === undefined) {
                setRunApp(false);
                return;
            }
            setIntervalIndex(intervalIndex + 1);
        }
        if (orderIndex === imageOrder.length - 1) {
            setImageOrder([...imageOrder, ...generateRandomOrder(imageFiles.length)]);
        }
        setOrderIndex(orderIndex + 1);
    }

    function prev() {
        if (isDeleting || orderIndex === 0) return;
        if (scheduled) setIntervalIndex(Math.max(0, intervalIndex - 1));
        setOrderIndex(orderIndex - 1);
    }

    async function deleteCurrentImage() {
        if (isDeleting) return;
        setIsDeleting(true);
        try {
            if (!await deleteFile(fileIndex)) return;
            if (imageFiles.length === 1) {
                setRunApp(false);
                return;
            }
            const remaining = imageOrder.filter(idx => idx !== fileIndex);
            const newIndex = imageOrder.slice(0, orderIndex).filter(idx => idx !== fileIndex).length;
            setImageOrder(remaining.map(idx => idx > fileIndex ? idx - 1 : idx));
            setOrderIndex(Math.min(newIndex, remaining.length - 1));
        } finally {
            setIsDeleting(false);
        }
    }

    function showImageInfo() {
        const fullPath = currentFile.webkitRelativePath || currentFile.name;

        return `File Information:
    - Name: ${fullPath}
    - Type: ${currentFile.type}
    - Size: ${(currentFile.size / (1024 * 1024)).toFixed(2)} MB
    - Last Modified: ${new Date(currentFile.lastModified).toLocaleString()}`;
    }

    return { currentFile, orderIndex, intervalIndex, isDeleting, next, prev, deleteCurrentImage, showImageInfo };
}

// Generate a random order of indices for an array of length
function generateRandomOrder(length: number): number[] {
    const MAX_RANDOM_LEN = 50;
    const numIndexes = Math.min(MAX_RANDOM_LEN, length);

    // More efficient to shuffle if length is small
    if (numIndexes > length / 2) {
        const order = Array.from({ length }, (_, i) => i);
        for (let i = 0; i < numIndexes; i++) {
            const j = i + Math.floor(Math.random() * (length - i));
            [order[i], order[j]] = [order[j], order[i]];
        }
        return order.slice(0, numIndexes);
    }

    // Otherwise, use a set to ensure uniqueness
    const result = new Set<number>();
    while (result.size < numIndexes) {
        result.add(Math.floor(Math.random() * length));
    }
    return Array.from(result);
}
