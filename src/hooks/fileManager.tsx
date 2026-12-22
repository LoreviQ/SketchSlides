import { useEffect, useRef, useState } from "react";
import { saveLastFolder, getLastFolder } from "../utils/indexDB";

interface Selection {
    name: string;
    files: File[];
    dirHandle: FileSystemDirectoryHandle | null;
}

// Only expose raster images as same-origin blob URLs, never active documents such as SVG.
const imageTypes = new Set([
    "image/jpeg", "image/png", "image/apng", "image/gif", "image/webp",
    "image/avif", "image/bmp", "image/heic", "image/heif", "image/jxl", "image/tiff", "image/x-icon",
]);
const isImage = (file: File) => imageTypes.has(file.type);

async function scanFolder(handle: FileSystemDirectoryHandle): Promise<File[]> {
    const files: File[] = [];
    for await (const entry of handle.values()) {
        if (entry.kind !== "file") continue;
        const file = await entry.getFile();
        if (isImage(file)) files.push(file);
    }
    return files;
}

export function useFileManager(runApp: boolean, setRunApp: (running: boolean) => void) {
    const [selection, setSelection] = useState<Selection | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [selectionProgress, setSelectionProgress] = useState("");
    const [selectionError, setSelectionError] = useState("");
    const selectionId = useRef(0);
    const imageFiles = selection?.files ?? [];
    const selectedFolder = selection && {
        name: selection.name,
        dirHandle: selection.dirHandle,
        items: imageFiles.length,
        totalSize: imageFiles.reduce((sum, file) => sum + file.size, 0),
    };

    // Only restore on initial load. A slower scan must never replace a newer user selection.
    useEffect(() => {
        if (window.top !== window) return;
        let active = true;
        async function restoreFolder() {
            try {
                const handle = await getLastFolder();
                if (!handle || !active || selectionId.current) return;
                setSelectionProgress("Reading folder…");
                const files = await scanFolder(handle);
                if (active && !selectionId.current && files.length) {
                    setSelection({ name: handle.name, files, dirHandle: handle });
                }
            } catch {
                // The user can revoke access or disable IndexedDB at any time.
            } finally {
                if (active && !selectionId.current) setSelectionProgress("");
            }
        }
        if (typeof window.showDirectoryPicker === "function") void restoreFolder();
        window.launchQueue?.setConsumer(async ({ files: handles }) => {
            if (!active || !handles.length) return;
            const id = ++selectionId.current;
            setSelectionProgress("");
            setSelectionError("");
            try {
                const files = (await Promise.all(handles.map(handle => handle.getFile()))).filter(isImage);
                if (!active || id !== selectionId.current || !files.length) return;
                setRunApp(false);
                setSelection({ name: "Opened Files", files, dirHandle: null });
            } catch {
                if (active) alert("Could not open the selected files.");
            }
        });
        return () => { active = false; };
    }, [setRunApp]);

    const handleFolderSelect = async () => {
        // The portfolio frame can read files selected for this session,
        // but the persistent directory picker requires a top-level window.
        if (window.top !== window) return pickFiles(true);
        const id = ++selectionId.current;
        setSelectionError("");
        setSelectionProgress("Reading folder…");
        try {
            const dirHandle = await window.showDirectoryPicker();
            const files = await scanFolder(dirHandle);
            if (id !== selectionId.current) return;
            if (!files.length) return setSelectionError("No supported images in this folder. Try another folder.");
            // Finish persistence before showing the result, even if the user reloads immediately.
            await saveLastFolder(dirHandle).catch(() => {});
            if (id !== selectionId.current) return;
            setRunApp(false);
            setSelection({ name: dirHandle.name, files, dirHandle });
        } catch (error) {
            if (id === selectionId.current && !(error instanceof Error && error.name === "AbortError")) {
                setSelectionError("Could not read this folder. Try selecting individual files.");
            }
        } finally {
            if (id === selectionId.current) setSelectionProgress("");
        }
    };

    const clearSelection = async () => {
        const id = ++selectionId.current;
        setSelectionError("");
        if (selection?.dirHandle) {
            setSelectionProgress("Clearing selection…");
            try {
                await saveLastFolder(null);
            } catch {
                if (id === selectionId.current) setSelectionError("Could not forget the folder in browser storage.");
            }
        }
        if (id !== selectionId.current) return;
        setSelectionProgress("");
        setSelection(null);
    };

    const pickFiles = (folder: boolean) => {
        const input = document.createElement("input");
        input.type = "file";
        input.multiple = true;
        input.webkitdirectory = folder;
        input.accept = Array.from(imageTypes).join(",");
        input.onchange = () => {
            const files = Array.from(input.files ?? []).filter(isImage);
            if (!files.length) return setSelectionError("Select supported images such as JPG, PNG or WebP.");
            selectionId.current++;
            setSelectionProgress("");
            setSelectionError("");
            setRunApp(false);
            setSelection({ name: "Selected Files", files, dirHandle: null });
        };
        input.click();
    };

    useEffect(() => {
        // Prevent a drop from navigating away, including while a slideshow is active.
        const handleDragOver = (event: DragEvent) => event.preventDefault();
        const handleDragEnter = (event: DragEvent) => {
            event.preventDefault();
            if (!runApp) setIsDragging(true);
        };
        const handleDragLeave = (event: DragEvent) => {
            if (!event.relatedTarget) setIsDragging(false);
        };
        const handleDrop = (event: DragEvent) => {
            event.preventDefault();
            setIsDragging(false);
            if (runApp) return;
            const files = Array.from(event.dataTransfer?.files ?? []).filter(isImage);
            if (!files.length) return setSelectionError("Drop image files such as JPG, PNG or WebP.");
            selectionId.current++;
            setSelectionProgress("");
            setSelectionError("");
            setSelection({ name: "Dropped Files", files, dirHandle: null });
        };
        document.addEventListener("drop", handleDrop);
        document.addEventListener("dragover", handleDragOver);
        document.addEventListener("dragenter", handleDragEnter);
        document.addEventListener("dragleave", handleDragLeave);
        return () => {
            document.removeEventListener("drop", handleDrop);
            document.removeEventListener("dragover", handleDragOver);
            document.removeEventListener("dragenter", handleDragEnter);
            document.removeEventListener("dragleave", handleDragLeave);
        };
    }, [runApp]);

    const deleteFile = async (index: number): Promise<boolean> => {
        const dirHandle = selection?.dirHandle;
        const file = imageFiles[index];
        if (!dirHandle || !file || !window.confirm(`Permanently delete this file?\n${file.name}`)) return false;
        try {
            if (await dirHandle.requestPermission({ mode: "readwrite" }) !== "granted") return false;
            const handle = await dirHandle.getFileHandle(file.name);
            const current = await handle.getFile();
            if (current.size !== file.size || current.lastModified !== file.lastModified) {
                alert("The file has changed. Select the folder again before deleting it.");
                return false;
            }
            await dirHandle.removeEntry(file.name);
            const files = imageFiles.filter(item => item !== file);
            setSelection(prev => {
                if (prev !== selection) return prev;
                return files.length ? { ...prev, files } : null;
            });
            return true;
        } catch {
            alert("Could not delete the file. Check the folder permissions.");
            return false;
        }
    };

    return {
        selectedFolder, imageFiles, isDragging, selectionProgress, selectionError,
        handleFolderSelect, handleFileSelect: () => pickFiles(false), clearSelection, deleteFile,
    };
}
