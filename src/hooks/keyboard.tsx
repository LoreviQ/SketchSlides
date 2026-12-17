import { useEffect } from "react";

interface KeyboardControls {
    onNext: () => void;
    onPrev: () => void;
    onPause?: () => void;
    onExit: () => void;
    onControls: () => void;
}

export function useKeyboardControls(controls: KeyboardControls) {
    useEffect(() => {
        const handleKeyPress = (event: KeyboardEvent) => {
            if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
            switch (event.key) {
                case "ArrowRight":
                    controls.onNext();
                    break;
                case "ArrowLeft":
                    controls.onPrev();
                    break;
                case " ":
                    // Keep native activation for keyboard users tabbing through the toolbar.
                    if (event.target instanceof HTMLButtonElement && !event.target.hasAttribute("aria-expanded"))
                        return;
                    event.preventDefault();
                    if (!event.repeat) controls.onPause?.();
                    break;
                case "Enter":
                    if (event.target === document.body && !event.repeat) controls.onControls();
                    break;
                case "Escape":
                    controls.onExit();
                    break;
            }
        };

        window.addEventListener("keydown", handleKeyPress);
        return () => window.removeEventListener("keydown", handleKeyPress);
    }, [controls]);
}
