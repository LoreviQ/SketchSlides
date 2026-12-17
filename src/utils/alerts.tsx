let audio: AudioContext | undefined;

// Browsers require a user gesture to start or resume audio.
export function enableAlerts() {
    if (!window.AudioContext) return;
    try {
        audio ??= new AudioContext();
        if (audio.state === "suspended") void audio.resume().catch(() => {});
    } catch {
        // Browsers can block audio. The slideshow still works without sound.
    }
}

export function playCountdown(seconds: number) {
    if (!audio || audio.state !== "running") return;
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    tone.frequency.value = 660 - seconds * 110;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.5, now + 0.005);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.105);
    gain.gain.setValueAtTime(0.15, now + 0.3);
    gain.gain.linearRampToValueAtTime(0, now + 0.4);
    tone.connect(gain).connect(audio.destination);
    tone.start(now);
    tone.stop(now + 0.4);
}
