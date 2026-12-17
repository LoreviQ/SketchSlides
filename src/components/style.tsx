export function Hero() {
    return (
        <header className="relative grid my-2 h-32 place-items-center sm:h-44">
            <img
                src="/icons/sketchslides.webp"
                alt="SketchSlides Logo"
                width="1024"
                height="1024"
                className="brand-art absolute inset-0 h-full w-full object-cover object-[center_12%] opacity-40"
            />
            <h1 className="relative pt-6 font-kalam text-[clamp(2.5rem,13vw,3.5rem)] font-bold sm:text-7xl">
                SketchSlides
            </h1>
        </header>
    );
}

export function DragAndDropOverlay() {
    return (
        <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-black/70 p-6 backdrop-blur-sm">
            <p className="text-2xl font-semibold">Drop images anywhere to load them</p>
        </div>
    );
}
