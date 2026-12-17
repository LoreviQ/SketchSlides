import {
    ClockIcon,
    FolderOpenIcon,
    HandRaisedIcon,
    ListBulletIcon,
    PhotoIcon,
    XMarkIcon,
} from "@heroicons/react/24/outline";
import { PlayIcon } from "@heroicons/react/24/solid";
import { usePreferences } from "../contexts/PreferencesContext";
import { SessionType, FixedTime } from "../types/session";
import { enableAlerts } from "../utils/alerts";
import { formatFileSize } from "../utils/formatters";
import { useApp } from "../contexts/AppContext";
import { DragAndDropOverlay, Hero } from "../components/style";
import ScheduleSettings from "../components/ScheduleSettings";

const modeIcons = {
    [SessionType.Fixed]: ClockIcon,
    [SessionType.Schedule]: ListBulletIcon,
    [SessionType.Relaxed]: HandRaisedIcon,
};

export default function Settings() {
    const { preferences, updatePreferences } = usePreferences();
    const { selectedFolder, isDragging, selectionProgress, setRunApp } = useApp();
    const { sessionType, fixedTime, customFixedTime } = preferences;
    const invalidTime =
        sessionType === SessionType.Fixed &&
        fixedTime === FixedTime.Other &&
        (!customFixedTime || !Number.isSafeInteger(customFixedTime * 1000));

    function start() {
        if (sessionType !== SessionType.Relaxed && !preferences.mute) enableAlerts();
        setRunApp(true);
    }

    const startButton = (
        <div className="text-center">
            <button
                className="primary w-full min-h-12 text-base"
                disabled={!selectedFolder || !!selectionProgress || invalidTime}
                onClick={start}
            >
                <PlayIcon className="size-5" />
                Start
            </button>
            <div className="mt-4 text-xs text-zinc-400 min-[360px]:text-sm">
                <p className="pointer-fine:hidden">Tap the image to show controls.</p>
                <p className="hidden flex-wrap justify-center gap-x-3 gap-y-2 min-[360px]:gap-x-5 pointer-fine:flex">
                    <span>
                        <kbd>←</kbd> <kbd>→</kbd> Navigate
                    </span>
                    {sessionType !== SessionType.Relaxed && (
                        <span>
                            <kbd>Space</kbd> Pause
                        </span>
                    )}
                    <span className="hidden sm:inline">
                        <kbd>Enter</kbd> Controls
                    </span>
                    <span>
                        <kbd>Esc</kbd> Exit
                    </span>
                </p>
            </div>
        </div>
    );

    return (
        <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 pb-5 sm:px-8">
            {isDragging && <DragAndDropOverlay />}
            <Hero />
            <main className="space-y-6 text-left">
                <ImageSelection />
                <fieldset>
                    <legend className="mb-2.5 font-semibold">Session type</legend>
                    <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/25 p-1">
                        {Object.values(SessionType).map((mode) => {
                            const Icon = modeIcons[mode];
                            return (
                                <button
                                    key={mode}
                                    className="choice gap-2 text-sm sm:text-base"
                                    aria-pressed={sessionType === mode}
                                    onClick={() => updatePreferences({ sessionType: mode })}
                                >
                                    <Icon className="hidden size-5 min-[390px]:block" />
                                    {mode}
                                </button>
                            );
                        })}
                    </div>
                </fieldset>
                {sessionType === SessionType.Fixed && <FixedIntervals invalid={invalidTime} />}
                {sessionType === SessionType.Relaxed && (
                    <p className="text-sm text-zinc-300">No timer. Move to the next image whenever you’re ready.</p>
                )}
                {sessionType === SessionType.Schedule ? (
                    <ScheduleSettings>{startButton}</ScheduleSettings>
                ) : (
                    startButton
                )}
            </main>
            <Footer />
        </div>
    );
}

function ImageSelection() {
    const { selectedFolder, handleFolderSelect, handleFileSelect, clearSelection, selectionProgress, selectionError } =
        useApp();
    const canPickFolder = typeof window.showDirectoryPicker === "function";
    return (
        <section
            aria-label="Reference images"
            className="rounded-2xl border border-dashed border-zinc-600 bg-white/3 p-4 text-center sm:p-5"
        >
            <div className="flex justify-center gap-2 sm:gap-3">
                {canPickFolder && (
                    <button className={selectedFolder ? "picker" : "picker primary"} onClick={handleFolderSelect}>
                        <FolderOpenIcon className="size-5" /> Select Folder
                    </button>
                )}
                <button
                    className={selectedFolder || canPickFolder ? "picker" : "picker primary"}
                    onClick={handleFileSelect}
                >
                    <PhotoIcon className="size-5" /> Select Files
                </button>
            </div>
            <div role="status" className="mt-3 text-sm text-zinc-300">
                {selectionProgress ||
                    (selectedFolder ? (
                        <div className="flex items-center justify-center gap-2">
                            {selectedFolder.dirHandle && (
                                <span className="truncate font-medium text-white" title={selectedFolder.name}>
                                    {selectedFolder.name}
                                </span>
                            )}
                            <span className="shrink-0">
                                {selectedFolder.items} {selectedFolder.items === 1 ? "image" : "images"} ·{" "}
                                {formatFileSize(selectedFolder.totalSize)}
                            </span>
                            <button
                                className="icon-button -my-2"
                                aria-label="Clear selection"
                                title={
                                    selectedFolder.dirHandle
                                        ? "Clear selection and forget this folder"
                                        : "Clear selection"
                                }
                                onClick={clearSelection}
                            >
                                <XMarkIcon className="size-5" />
                            </button>
                        </div>
                    ) : (
                        <p>Or drag and drop images here</p>
                    ))}
            </div>
            {selectionError && (
                <p role="alert" className="mt-2 text-sm text-amber-200">
                    {selectionError}
                </p>
            )}
        </section>
    );
}

function FixedIntervals({ invalid }: { invalid: boolean }) {
    const { preferences, updatePreferences } = usePreferences();
    const custom = preferences.fixedTime === FixedTime.Other;
    return (
        <fieldset>
            <legend className="mb-2.5 font-semibold">Time per image</legend>
            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 sm:gap-2">
                {Object.values(FixedTime)
                    .filter((time) => time !== FixedTime.Other)
                    .map((time) => (
                        <button
                            className="choice tile text-sm tabular-nums sm:text-base"
                            key={time}
                            aria-pressed={preferences.fixedTime === time}
                            onClick={() => updatePreferences({ fixedTime: time })}
                        >
                            {time}
                        </button>
                    ))}
                <div className="relative col-span-full sm:col-span-2">
                    <input
                        className="choice w-full px-5 text-center tabular-nums placeholder:text-zinc-300"
                        type="text"
                        inputMode="numeric"
                        pattern="\d*"
                        aria-label="Custom interval in seconds"
                        aria-invalid={invalid}
                        aria-describedby={invalid ? "time-error" : undefined}
                        data-selected={custom}
                        value={preferences.customFixedTime ?? ""}
                        placeholder="Custom (s)"
                        onClick={() => updatePreferences({ fixedTime: FixedTime.Other })}
                        onChange={(event) => {
                            const value = event.target.value;
                            if (/^\d*$/.test(value) && Number.isSafeInteger(Number(value) * 1000)) {
                                updatePreferences({
                                    fixedTime: FixedTime.Other,
                                    customFixedTime: value ? Number(value) : null,
                                });
                            }
                        }}
                    />
                    {preferences.customFixedTime !== null && (
                        <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-sm text-zinc-300"
                        >
                            s
                        </span>
                    )}
                </div>
            </div>
            {invalid && (
                <p role="alert" id="time-error" className="mt-2 text-sm text-amber-200">
                    Enter a positive whole number of seconds.
                </p>
            )}
        </fieldset>
    );
}

function Footer() {
    return (
        <footer className="mt-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-10 text-xs text-zinc-400 sm:justify-between">
            <a href="mailto:oliver.tj@oliver.tj" className="hover:text-white hover:underline">
                oliver.tj@oliver.tj
            </a>
            <a
                href="https://ko-fi.com/O4O61AQHEB"
                target="_blank"
                rel="noopener noreferrer"
                className="order-last sm:order-none"
            >
                <img
                    src="/images/support_me_on_kofi_dark.webp"
                    alt="Support me on Ko-fi"
                    width="178"
                    height="36"
                    className="h-8 w-auto"
                />
            </a>
            <span>Version {import.meta.env.VITE_GIT_SHA}</span>
        </footer>
    );
}
