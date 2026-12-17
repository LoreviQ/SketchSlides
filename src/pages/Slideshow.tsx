import { useEffect, useRef, useState } from "react";
import {
    XMarkIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    PauseIcon,
    PlayIcon,
    InformationCircleIcon,
    TrashIcon,
    SpeakerWaveIcon,
    SpeakerXMarkIcon,
    ArrowsRightLeftIcon,
    ClockIcon,
    ArrowsPointingInIcon,
    ArrowsPointingOutIcon,
    SwatchIcon,
} from "@heroicons/react/24/outline";
import { GridIcon } from "../assets/icons";
import { SlideshowButton } from "../components/buttons";
import { ImageGrid, SlideTimer } from "../components/slideshow";
import { useApp } from "../contexts/AppContext";
import { usePreferences } from "../contexts/PreferencesContext";
import { useToggle } from "../hooks/misc";
import { useImageManagement } from "../hooks/image";
import { useKeyboardControls } from "../hooks/keyboard";
import { useWindowResize } from "../hooks/windowSize";
import { SessionType } from "../types/session";
import { enableAlerts } from "../utils/alerts";
import { formatFileSize } from "../utils/formatters";
import { fixedTimeToMS } from "../utils/session";

export default function Slideshow() {
    const { preferences } = usePreferences();
    const { selectedFolder, setRunApp, selectedSchedule } = useApp();
    const [showOverlay, toggleShowOverlay] = useToggle();
    const [isPaused, togglePause] = useToggle();
    const { currentFile, orderIndex, intervalIndex, isDeleting, next, prev, deleteCurrentImage } = useImageManagement();
    const timed = preferences.sessionType !== SessionType.Relaxed;
    const duration =
        preferences.sessionType === SessionType.Schedule
            ? selectedSchedule.intervalAt(intervalIndex)
            : fixedTimeToMS(preferences.fixedTime, preferences.customFixedTime);
    const [imageRatio, setImageRatio] = useState<number>();
    const imageRef = useRef<HTMLImageElement>(null);
    useEffect(() => {
        const image = imageRef.current;
        if (!image) return;
        const url = URL.createObjectURL(currentFile);
        image.src = url;
        return () => URL.revokeObjectURL(url);
    }, [currentFile]);

    function showInfo() {
        const image = imageRef.current;
        const info = [
            currentFile.webkitRelativePath || currentFile.name,
            `${currentFile.type} · ${formatFileSize(currentFile.size)}`,
            `Last modified: ${new Date(currentFile.lastModified).toLocaleString()}`,
        ];
        if (image?.naturalHeight) {
            info.push(`${image.naturalWidth} × ${image.naturalHeight} pixels`);
            info.push(`Aspect ratio: ${(image.naturalWidth / image.naturalHeight).toFixed(2)}`);
        }
        alert(info.join("\n"));
    }

    function exit() {
        if (!isDeleting) setRunApp(false);
    }

    useKeyboardControls({
        onNext: next,
        onPrev: prev,
        onPause: timed ? togglePause : undefined,
        onExit: exit,
        onControls: toggleShowOverlay,
    });

    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    useWindowResize({ enabled: preferences.resizeWindow, isStandalone, imageRef, file: currentFile });

    return (
        <main className="relative h-dvh overflow-hidden">
            <h1 className="sr-only">SketchSlides slideshow</h1>
            <button
                className="block size-full focus-visible:-outline-offset-4"
                aria-label={showOverlay ? "Hide controls" : "Show controls"}
                aria-expanded={showOverlay}
                onClick={toggleShowOverlay}
            >
                <img
                    ref={imageRef}
                    alt="Slideshow image"
                    onLoad={({ currentTarget }) =>
                        setImageRatio(currentTarget.naturalWidth / currentTarget.naturalHeight)
                    }
                    onError={() => setImageRatio(undefined)}
                    draggable={false}
                    className={`size-full object-contain ${preferences.flip ? "-scale-x-100" : ""} ${preferences.greyscale ? "grayscale" : ""}`}
                />
            </button>
            {preferences.grid && imageRatio && <ImageGrid ratio={imageRatio} />}
            {timed && duration !== undefined && (
                <SlideTimer
                    key={`${orderIndex}:${currentFile.name}`}
                    duration={duration}
                    paused={isPaused || isDeleting}
                    muted={preferences.mute}
                    visible={preferences.timer}
                    onComplete={next}
                />
            )}
            {isPaused && (
                <div
                    role="status"
                    className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 rounded-full bg-zinc-950/80 px-3 py-1.5 text-sm"
                >
                    <PauseIcon className="size-4" /> Paused
                </div>
            )}
            {showOverlay && (
                <>
                    <div
                        role="group"
                        aria-label="Image actions"
                        className="absolute top-3 left-3 flex rounded-full bg-zinc-950/85"
                    >
                        <SlideshowButton label="Image information" Icon={InformationCircleIcon} onClick={showInfo} />
                        {selectedFolder?.dirHandle && (
                            <SlideshowButton
                                label="Delete image"
                                Icon={TrashIcon}
                                onClick={deleteCurrentImage}
                                disabled={isDeleting}
                            />
                        )}
                    </div>
                    <div className="absolute top-3 right-3 rounded-full bg-zinc-950/85">
                        <SlideshowButton label="Exit slideshow" Icon={XMarkIcon} onClick={exit} disabled={isDeleting} />
                    </div>
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex max-h-full flex-col items-center gap-4 p-3 pb-6">
                        <div role="group" aria-label="Playback" className="pointer-events-auto flex gap-4">
                            <SlideshowButton
                                label="Previous image"
                                Icon={ChevronLeftIcon}
                                onClick={prev}
                                disabled={orderIndex === 0 || isDeleting}
                                large
                            />
                            {timed && (
                                <SlideshowButton
                                    label={isPaused ? "Resume" : "Pause"}
                                    Icon={isPaused ? PlayIcon : PauseIcon}
                                    onClick={togglePause}
                                    large
                                />
                            )}
                            <SlideshowButton
                                label="Next image"
                                Icon={ChevronRightIcon}
                                onClick={next}
                                disabled={isDeleting}
                                large
                            />
                        </div>
                        <div
                            role="group"
                            aria-label="Slideshow tools"
                            className="pointer-events-auto flex flex-wrap justify-center gap-1 overflow-y-auto rounded-3xl bg-zinc-950/85 p-1.5"
                        >
                            <DisplayTools timed={timed} isStandalone={isStandalone} />
                        </div>
                    </div>
                </>
            )}
        </main>
    );
}

function DisplayTools({ timed, isStandalone }: { timed: boolean; isStandalone: boolean }) {
    const { preferences, updatePreferences } = usePreferences();
    const { grid, flip, greyscale, resizeWindow, mute, timer } = preferences;

    return (
        <>
            {timed && (
                <SlideshowButton
                    label={mute ? "Unmute" : "Mute"}
                    Icon={mute ? SpeakerXMarkIcon : SpeakerWaveIcon}
                    onClick={() => {
                        if (mute) enableAlerts();
                        updatePreferences({ mute: !mute });
                    }}
                />
            )}
            {isStandalone && (
                <SlideshowButton
                    label="Toggle window resizing"
                    Icon={resizeWindow ? ArrowsPointingOutIcon : ArrowsPointingInIcon}
                    pressed={resizeWindow}
                    onClick={() => updatePreferences({ resizeWindow: !resizeWindow })}
                />
            )}
            <SlideshowButton
                label="Toggle grid"
                Icon={GridIcon}
                pressed={grid}
                onClick={() => updatePreferences({ grid: !grid })}
            />
            <SlideshowButton
                label="Flip image"
                Icon={ArrowsRightLeftIcon}
                pressed={flip}
                onClick={() => updatePreferences({ flip: !flip })}
            />
            <SlideshowButton
                label="Toggle greyscale"
                Icon={SwatchIcon}
                pressed={greyscale}
                onClick={() => updatePreferences({ greyscale: !greyscale })}
            />
            {timed && (
                <SlideshowButton
                    label="Toggle timer"
                    Icon={ClockIcon}
                    pressed={timer}
                    onClick={() => updatePreferences({ timer: !timer })}
                />
            )}
        </>
    );
}
