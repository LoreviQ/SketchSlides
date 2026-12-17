// React imports
import { useEffect, useRef } from "react";
import { enableAlerts } from "../utils/alerts";
import { fixedTimeToMS } from "../utils/session";

// External imports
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
} from "@heroicons/react/24/outline";
import { BoltIcon } from "@heroicons/react/24/solid";

// My Types
import type { SelectedFolder } from "../types/preferences";
import { SessionType } from "../types/session";
// My Components
import { SlideshowButton } from "../components/buttons";
import { ImageGrid, SlideTimer } from "../components/slideshow";
// My Hooks
import { useToggle } from "../hooks/misc";
import { useImageManagement } from "../hooks/image";
import { useKeyboardControls } from "../hooks/keyboard";
import { useWindowResize } from "../hooks/windowSize";
// My Assets
import { GridIcon } from "../assets/icons";
// My Contexts
import { usePreferences, preferenceUpdater } from "../contexts/PreferencesContext";
import { useApp } from "../contexts/AppContext";

export default function Slideshow() {
    const { preferences } = usePreferences();
    const { selectedFolder, setRunApp, selectedSchedule } = useApp();
    const [showOverlay, toggleShowOverlay] = useToggle(false);
    const [isPaused, togglePause] = useToggle(false);
    const { currentFile, orderIndex, intervalIndex, isDeleting, next, prev, deleteCurrentImage, showImageInfo } =
        useImageManagement();
    const duration = preferences.sessionType === SessionType.Schedule
        ? selectedSchedule.intervalAt(intervalIndex)
        : fixedTimeToMS(preferences.fixedTime, preferences.customFixedTime);
    const imageRef = useRef<HTMLImageElement>(null);
    useEffect(() => {
        const image = imageRef.current;
        if (!image) return;
        const url = URL.createObjectURL(currentFile);
        image.src = url;
        return () => URL.revokeObjectURL(url);
    }, [currentFile]);

    useKeyboardControls({
        onNext: next,
        onPrev: prev,
        onPause: togglePause,
        onExit: () => { if (!isDeleting) setRunApp(false); },
    });

    // Custom hook for enabling window resizing
    const isStandalone =
        window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    useWindowResize({ enabled: preferences.resizeWindow, isStandalone, imageRef, file: currentFile });

    return (
        <div onClick={toggleShowOverlay} className="flex justify-center items-center h-screen overflow-hidden relative">
            <img
                ref={imageRef}
                alt="Slideshow image"
                draggable={false}
                className={`w-full h-full object-contain ${preferences.flip ? "scale-x-[-1]" : ""} ${
                    preferences.greyscale ? "grayscale" : ""
                }`}
            />
            {preferences.grid && <ImageGrid />}
            {preferences.sessionType !== SessionType.Relaxed && duration !== undefined && (
                <SlideTimer
                    key={`${orderIndex}:${currentFile.name}`}
                    duration={duration}
                    paused={isPaused || isDeleting}
                    muted={preferences.mute}
                    visible={preferences.timer}
                    onComplete={next}
                />
            )}
            {showOverlay && (
                <ButtonOverlay
                    selectedFolder={selectedFolder}
                    pause={isPaused}
                    togglePause={togglePause}
                    onExit={() => { if (!isDeleting) setRunApp(false); }}
                    next={next}
                    prev={prev}
                    deleteCurrentImage={deleteCurrentImage}
                    showImageInfo={showImageInfo}
                />
            )}
        </div>
    );
}

interface ButtonOverlayProps {
    selectedFolder: SelectedFolder | null;
    pause: boolean;
    togglePause: () => void;
    onExit: () => void;
    next: () => void;
    prev: () => void;
    deleteCurrentImage: () => Promise<void>;
    showImageInfo: () => string;
}
function ButtonOverlay({
    selectedFolder,
    pause,
    togglePause,
    onExit,
    next,
    prev,
    deleteCurrentImage,
    showImageInfo,
}: ButtonOverlayProps) {
    const { preferences, updatePreferences } = usePreferences();
    const updateMute = preferenceUpdater("mute", updatePreferences);
    const updateGrid = preferenceUpdater("grid", updatePreferences);
    const updateFlip = preferenceUpdater("flip", updatePreferences);
    const updateGreyscale = preferenceUpdater("greyscale", updatePreferences);
    const updateTimer = preferenceUpdater("timer", updatePreferences);
    const updateResizeWindow = preferenceUpdater("resizeWindow", updatePreferences);
    const isStandalone =
        window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    const hasDirectoryAccess = "showDirectoryPicker" in window && selectedFolder?.dirHandle;

    // Alerts the user with information about the current image
    const handleShowInfo = () => {
        const info = showImageInfo();
        const img = document.querySelector("img");
        const additionalInfo = img
            ? `
    
Image Properties:
    - Dimensions: ${img.naturalWidth} x ${img.naturalHeight} pixels
    - Aspect Ratio: ${(img.width / img.height).toFixed(2)}`
            : "";

        alert(info + additionalInfo);
    };

    return (
        <div className="absolute top-0 left-0 w-full h-full bg-transparent flex justify-center items-center">
            <div className="flex flex-col-reverse w-full h-full p-4">
                <div className="flex justify-center space-x-4 pt-12 pb-2">
                    <div className="bg-black/50 rounded-3xl flex flex-wrap justify-center gap-2 p-2">
                        <SlideshowButton label="Exit slideshow" Icon={XMarkIcon} onClick={onExit} />
                        <SlideshowButton label="Image information" Icon={InformationCircleIcon} onClick={handleShowInfo} />
                        {/* Delete functionality is only supported via the showDirectoryPicker API */}
                        {hasDirectoryAccess && (
                            <SlideshowButton label="Delete image" Icon={TrashIcon} onClick={deleteCurrentImage} />
                        )}
                        {preferences.sessionType != SessionType.Relaxed && (
                            <SlideshowButton
                                label={preferences.mute ? "Unmute" : "Mute"}
                                Icon={preferences.mute ? SpeakerXMarkIcon : SpeakerWaveIcon}
                                onClick={() => {
                                    if (preferences.mute) enableAlerts();
                                    updateMute(!preferences.mute);
                                }}
                            />
                        )}
                        {/* Resize functionality is only supported in standalone mode */}
                        {isStandalone && (
                            <SlideshowButton
                                label="Toggle window resizing"
                                Icon={preferences.resizeWindow ? ArrowsPointingOutIcon : ArrowsPointingInIcon}
                                onClick={() => updateResizeWindow(!preferences.resizeWindow)}
                            />
                        )}
                        <SlideshowButton label="Toggle grid" Icon={GridIcon} onClick={() => updateGrid(!preferences.grid)} />
                        <SlideshowButton label="Flip image" Icon={ArrowsRightLeftIcon} onClick={() => updateFlip(!preferences.flip)} />
                        <SlideshowButton label="Toggle greyscale" Icon={BoltIcon} onClick={() => updateGreyscale(!preferences.greyscale)} />
                        {preferences.sessionType != SessionType.Relaxed && (
                            <SlideshowButton label="Toggle timer" Icon={ClockIcon} onClick={() => updateTimer(!preferences.timer)} />
                        )}
                    </div>
                </div>
                <div className="flex justify-center space-x-4">
                    <SlideshowButton label="Previous image" Icon={ChevronLeftIcon} onClick={prev} size={"xl"} showBg={true} />
                    {preferences.sessionType != SessionType.Relaxed && (
                        <SlideshowButton
                            label={pause ? "Resume" : "Pause"}
                            Icon={pause ? PlayIcon : PauseIcon}
                            onClick={togglePause}
                            size={"xl"}
                            showBg={true}
                        />
                    )}
                    <SlideshowButton label="Next image" Icon={ChevronRightIcon} onClick={next} size={"xl"} showBg={true} />
                </div>
            </div>
        </div>
    );
}
