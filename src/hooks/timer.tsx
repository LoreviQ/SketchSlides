import { useEffect, useEffectEvent, useRef, useState } from "react";
import { playCountdown } from "../utils/alerts";

// SlideTimer is keyed by slide so repeated images also start a fresh timer.
export function useTimer(duration: number, paused: boolean, muted: boolean, onComplete: () => void) {
    const [elapsed, setElapsed] = useState(0);
    const elapsedBeforePause = useRef(0);
    const complete = useEffectEvent(onComplete);
    const countdown = useEffectEvent((seconds: number) => {
        if (!muted && seconds > 0 && seconds <= 3) playCountdown(seconds);
    });

    useEffect(() => {
        if (paused) return;
        const start = performance.now() - elapsedBeforePause.current;
        let seconds = Math.ceil((duration - elapsedBeforePause.current) / 1000);
        if (!elapsedBeforePause.current) countdown(seconds);
        const timer = window.setInterval(() => {
            const elapsed = performance.now() - start;
            if (elapsed >= duration) {
                clearInterval(timer);
                complete();
                return;
            }
            setElapsed(elapsed);
            const remaining = Math.ceil((duration - elapsed) / 1000);
            if (remaining !== seconds) countdown(remaining);
            seconds = remaining;
        }, 50);
        return () => {
            clearInterval(timer);
            elapsedBeforePause.current = performance.now() - start;
        };
    }, [duration, paused]);

    return elapsed;
}
