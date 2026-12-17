import { useEffect, useRef } from "react";

interface WindowDims {
    width: number;
    height: number;
}

interface ResizeConfig {
    enabled: boolean;
    isStandalone: boolean;
    imageRef: React.RefObject<HTMLImageElement | null>;
    file: File;
}

export const useWindowResize = ({ enabled, isStandalone, imageRef, file }: ResizeConfig) => {
    const maxDimsRef = useRef<WindowDims>({
        width: window.innerWidth,
        height: window.innerHeight,
    });
    const isAutoResizing = useRef(false);

    useEffect(() => {
        const handleResize = () => {
            if (!isAutoResizing.current) {
                maxDimsRef.current = {
                    width: window.innerWidth,
                    height: window.innerHeight,
                };
            }
        };

        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    useEffect(() => {
        const image = imageRef.current;
        if (!image || !enabled || !isStandalone) return;
        let timeout: number;
        const resize = () => {
            const { naturalWidth: width, naturalHeight: height } = image;
            if (!width || !height) return;
            const scale = Math.min(maxDimsRef.current.width / width, maxDimsRef.current.height / height);
            isAutoResizing.current = true;
            window.resizeTo(
                width * scale + window.outerWidth - window.innerWidth,
                height * scale + window.outerHeight - window.innerHeight,
            );
            timeout = window.setTimeout(() => { isAutoResizing.current = false; }, 100);
        };
        if (image.complete) resize();
        else image.addEventListener("load", resize);
        return () => {
            image.removeEventListener("load", resize);
            clearTimeout(timeout);
            isAutoResizing.current = false;
        };
    }, [imageRef, file, enabled, isStandalone]);
};
