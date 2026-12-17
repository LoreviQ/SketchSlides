interface SlideshowButtonProps {
    label: string;
    onClick: () => void;
    Icon: React.ComponentType<{ className?: string }>;
    large?: boolean;
    pressed?: boolean;
    disabled?: boolean;
}

export function SlideshowButton({ label, onClick, Icon, large, pressed, disabled }: SlideshowButtonProps) {
    return (
        <button
            aria-label={label}
            aria-pressed={pressed}
            title={label}
            disabled={disabled}
            onClick={onClick}
            className={`grid place-items-center rounded-full text-white enabled:hover:bg-zinc-600 disabled:cursor-default disabled:opacity-40
                aria-pressed:bg-blue-600 aria-pressed:enabled:hover:bg-blue-500
                ${large ? "size-14 bg-zinc-950/80 sm:size-16" : "size-11 min-w-8"}`}
        >
            <Icon className={large ? "size-8" : "size-6"} />
        </button>
    );
}
