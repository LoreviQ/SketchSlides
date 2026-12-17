export function Hero() {
    return (
        <header className="relative my-4 grid aspect-[3/1] min-h-32 max-h-52 place-items-center overflow-hidden sm:-mx-2 sm:mt-6">
            <img
                src="/icons/sketchslides.webp"
                alt="SketchSlides Logo"
                width="1024"
                height="1024"
                className="brand-art absolute inset-0 h-full w-full object-cover object-top opacity-50"
            />
            <h1 className="relative pt-12 font-kalam text-[clamp(2.5rem,13vw,3.5rem)] font-bold sm:text-7xl">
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
