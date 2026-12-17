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
    return (
        <div className="absolute bottom-0 w-full h-2 bg-blue-950/50">
            <div className="h-full bg-blue-700" style={{ width: `${(elapsed / duration) * 100}%` }} />
        </div>
    );
}

export function ImageGrid() {
    return (
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
            <div className="w-full h-full grid grid-cols-3 grid-rows-3">
                {[...Array(9)].map((_, i) => (
                    <div key={i} className="border border-white/60" />
                ))}
            </div>
        </div>
    );
}
