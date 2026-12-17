interface Window {
    showDirectoryPicker(): Promise<FileSystemDirectoryHandle>;
    launchQueue?: {
        setConsumer(callback: (params: { files: FileSystemFileHandle[] }) => void): void;
    };
}

interface Navigator {
    readonly standalone?: boolean;
}

interface FileSystemHandle {
    requestPermission(options: { mode: "readwrite" }): Promise<PermissionState>;
}
