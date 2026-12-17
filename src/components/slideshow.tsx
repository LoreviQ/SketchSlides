import { useTimer } from "../hooks/timer";

interface SlideTimerProps {
    duration: number;
    paused: boolean;
    muted: boolean;
    visible: boolean;
    onComplete: () => void;
}

export function SlideTimer({ duration, paused, muted, visible, onComplete }: SlideTimerProps) {
    const elapsed = useTimer(duration, paused, muted, onComplete);
    if (!visible) return null;
    const progress = (elapsed / duration) * 100;
    return (
        <div
            role="progressbar"
            aria-label="Slide progress"
            aria-valuenow={Math.floor(progress)}
            className="pointer-events-none absolute bottom-0 w-full h-2 bg-blue-950/50"
        >
            <div className="h-full bg-blue-700" style={{ width: `${progress}%` }} />
        </div>
    );
}

export function ImageGrid({ ratio }: { ratio: number }) {
    // Match the visible rectangle of the full-screen object-contain image, excluding letterboxing.
    return (
        <div
            aria-hidden="true"
            data-testid="image-grid"
            className="pointer-events-none absolute inset-0 m-auto size-full"
            style={{ maxWidth: `${100 * ratio}dvh`, maxHeight: `${100 / ratio}vw` }}
        >
            <div className="w-full h-full grid grid-cols-3 grid-rows-3">
                {[...Array(9)].map((_, i) => (
                    <div key={i} className="border border-white/60" />
                ))}
            </div>
        </div>
    );
}
