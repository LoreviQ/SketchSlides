import { expect, test, type Page } from "@playwright/test";

async function dropFiles(page: Page) {
    await page.evaluate(async () => {
        const png = await (await fetch("/icons/favicon-16x16.png")).blob();
        const transfer = new DataTransfer();
        transfer.items.add(new File([png], "first.png", { type: "image/png" }));
        transfer.items.add(new File([png], "second.png", { type: "image/png" }));
        transfer.items.add(new File(["<svg/>"], "active.svg", { type: "image/svg+xml" }));
        document.dispatchEvent(new DragEvent("drop", { dataTransfer: transfer }));
    });
    await expect(page.getByText(/2 images/)).toBeVisible();
}

test("local images, keyboard controls and timer work without uploads", async ({ page }) => {
    const unexpected: string[] = [];
    page.on("pageerror", error => unexpected.push(error.message));
    page.on("console", msg => {
        if (msg.type() === "error") unexpected.push(msg.text());
    });
    page.on("request", request => {
        if (request.method() !== "GET" || request.url().includes("first.png")) unexpected.push(request.url());
    });
    await page.goto("/");
    await dropFiles(page);
    await page.getByPlaceholder("Custom (s)").fill("1");
    await page.getByRole("button", { name: "Start" }).click();
    const image = page.getByAltText("Slideshow image");
    await expect(image).toHaveJSProperty("naturalWidth", 16);
    const first = await image.getAttribute("src");
    expect(first).toMatch(/^blob:/);
    await page.keyboard.press("Space");
    await image.click();
    await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
    await page.keyboard.press("Space");
    await expect(image).not.toHaveAttribute("src", first!);
    await page.keyboard.press("ArrowLeft");
    await expect(image).toHaveJSProperty("naturalWidth", 16);
    await page.keyboard.press("Escape");
    await expect(page.getByText(/2 images/)).toBeVisible();
    expect(unexpected).toEqual([]);
});

test("custom intervals are saved, selected and completed", async ({ page }) => {
    await page.goto("/");
    await dropFiles(page);
    await page.getByRole("button", { name: "Schedule" }).click();
    await page.getByText("+ Create New Schedule").click();
    await page.getByLabel("Schedule name").fill("One pose");
    await page.getByLabel("Edit interval").click();
    await page.getByLabel("Number of slides").fill("1");
    await page.getByLabel("Seconds per slide").fill("1");
    await page.getByLabel("Apply interval").click();
    await page.getByText("Save Changes").click();
    await page.getByRole("button", { name: "Start" }).click();
    await expect(page.getByAltText("Slideshow image")).toBeVisible();
    await expect(page.getByText("One pose")).toBeVisible();
    await page.reload();
    await expect(page.getByText("One pose")).toBeVisible();
});

test("invalid preferences are ignored and large counts do not expand in memory", async ({ page }) => {
    await page.addInitScript(() => {
        localStorage.setItem("sketchslides-preferences", JSON.stringify({
            sessionType: "Schedule",
            schedules: [null, { title: "Invalid", intervals: [{ count: -1, interval: 0 }] },
                { title: "Long session", intervals: [{ count: 1_000_000_000, interval: 1000 }] }],
        }));
    });
    await page.goto("/");
    await dropFiles(page);
    await expect(page.getByText("Invalid")).toHaveCount(0);
    await page.getByText("Long session").click();
    await page.getByRole("button", { name: "Start" }).click();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Escape");
    await expect(page.getByText("Long session")).toBeVisible();
});

test("deletion requires confirmation and cannot delete a changed file", async ({ page }) => {
    // Only use temporary browser storage, never a directory on the user's machine.
    await page.goto("/");
    await page.evaluate(async () => {
        const dir = await navigator.storage.getDirectory();
        const png = await (await fetch("/icons/favicon-16x16.png")).blob();
        for (const name of ["one.png", "two.png"]) {
            const handle = await dir.getFileHandle(name, { create: true });
            const writer = await handle.createWritable();
            await writer.write(png);
            await writer.close();
        }
        Object.assign(window, { showDirectoryPicker: async () => dir });
    });
    await page.getByRole("button", { name: "Select Folder" }).click();
    await expect(page.getByText(/2 images/)).toBeVisible();
    await page.getByRole("button", { name: "Relaxed" }).click();
    await page.getByRole("button", { name: "Start" }).click();
    const image = page.getByAltText("Slideshow image");
    await page.keyboard.press("ArrowRight");
    await image.click();
    const remove = page.getByLabel("Delete image");
    const count = () => page.evaluate(async () => {
        const dir = await navigator.storage.getDirectory();
        return (await Array.fromAsync(dir.keys())).length;
    });
    page.once("dialog", dialog => dialog.dismiss());
    await remove.click();
    expect(await count()).toBe(2);
    page.once("dialog", dialog => dialog.accept());
    await remove.click();
    await expect.poll(count).toBe(1);
    await expect(image).toHaveJSProperty("naturalWidth", 16);
    await page.evaluate(async () => {
        const dir = await navigator.storage.getDirectory();
        for await (const name of dir.keys()) {
            const writer = await (await dir.getFileHandle(name)).createWritable();
            await writer.write("replacement");
            await writer.close();
        }
    });
    const messages: string[] = [];
    page.on("dialog", async dialog => {
        messages.push(dialog.message());
        await dialog.accept();
    });
    await remove.click();
    await expect.poll(() => messages.at(-1)).toContain("file has changed");
    expect(await count()).toBe(1);
});

test("the installed app loads offline on a narrow screen", async ({ page, context }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/");
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole("heading", { name: "SketchSlides" })).toBeVisible();
    await expect(page.getByAltText("SketchSlides Logo")).toHaveJSProperty("naturalWidth", 1024);
    expect(await page.evaluate(async () => {
        await document.fonts.ready;
        return document.fonts.check("bold 48px Kalam") && document.documentElement.scrollWidth <= innerWidth;
    })).toBe(true);
});

test("file selection, inline validation and clear work without folder permissions", async ({ page }) => {
    await page.goto("/");
    const start = page.getByRole("button", { name: "Start" });
    await expect(start).toBeDisabled();
    await expect(page.getByRole("button", { name: "Select Folder" })).toBeVisible();
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Select Files" }).click();
    await (await chooser).setFiles("public/icons/favicon-16x16.png");
    await expect(page.getByRole("status")).toContainText("1 image");
    await expect(start).toBeEnabled();

    const custom = page.getByLabel("Custom interval in seconds");
    await custom.fill("0");
    await expect(custom).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByRole("alert")).toContainText("seconds");
    await expect(start).toBeDisabled();
    await page.getByRole("button", { name: "45s" }).click();
    await expect(page.getByRole("button", { name: "45s" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(start).toBeEnabled();
    await page.getByLabel("Clear selection").click();
    await expect(start).toBeDisabled();
});

test("the oliver.tj monitor can select a folder without a persistent directory handle", async ({ page, baseURL }) => {
    // Keep both frames on HTTPS without making any live site requests.
    await page.route("https://sketchslides.test/**", async route => {
        const url = new URL(route.request().url());
        const response = await route.fetch({ url: new URL(url.pathname + url.search, baseURL).href });
        await route.fulfill({ response });
    });
    await page.route("https://oliver.tj/", route => route.fulfill({
        contentType: "text/html",
        body: '<iframe sandbox="allow-scripts allow-same-origin" src="https://sketchslides.test/"></iframe>',
    }));
    await page.goto("https://oliver.tj/");
    const app = page.frameLocator("iframe");
    const chooser = page.waitForEvent("filechooser");
    await app.getByRole("button", { name: "Select Folder" }).click();
    await (await chooser).setFiles("public/icons");
    await expect(app.getByRole("status")).toContainText(/\d+ images/);
    await expect(app.getByRole("button", { name: "Start" })).toBeEnabled();
});

test("relaxed sessions work without folder support or timer controls", async ({ page }) => {
    await page.addInitScript(() => { Reflect.deleteProperty(window, "showDirectoryPicker"); });
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Select Files" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Select Folder" })).toHaveCount(0);
    await dropFiles(page);
    await page.getByRole("button", { name: "Relaxed" }).click();
    const description = page.getByText("Relaxed mode has no timer.");
    await expect(description).toHaveJSProperty(
        "innerText", "Relaxed mode has no timer.\nYou decide when to advance to the next image."
    );
    await expect(description).toHaveCSS("text-align", "center");
    await page.getByRole("button", { name: "Start" }).click();
    await page.keyboard.press("Enter");
    await expect(page.getByLabel("Next image")).toBeVisible();
    await expect(page.getByRole("progressbar")).toHaveCount(0);
    await expect(page.getByLabel("Pause")).toHaveCount(0);
    await expect(page.getByLabel("Delete image")).toHaveCount(0);
    await page.keyboard.press("ArrowRight");
    await expect(page.getByLabel("Previous image")).toBeEnabled();
    await page.getByRole("group", { name: "Slideshow tools" }).getByLabel("Exit slideshow").click();
    await expect(description).toBeVisible();
});

test("clearing a remembered folder leaves its images in place", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(async () => {
        const dir = await navigator.storage.getDirectory();
        await dir.getFileHandle("study.png", { create: true });
        Object.assign(window, { showDirectoryPicker: async () => dir });
    });
    await page.getByRole("button", { name: "Select Folder" }).click();
    await expect(page.getByRole("status")).toContainText("1 image");
    await page.reload();
    await page.getByRole("button", { name: "Clear selection" }).click();
    await expect(page.getByRole("status")).toContainText("drag and drop");
    await expect(page.getByRole("button", { name: "Start" })).toBeDisabled();
    await page.reload();
    const remembered = await page.evaluate(async () => {
        const dir = await navigator.storage.getDirectory();
        await dir.getFileHandle("study.png");
        return await new Promise<boolean>((resolve, reject) => {
            const open = indexedDB.open("SketchSlidesDB");
            open.onsuccess = () => {
                const request = open.result.transaction("handles").objectStore("handles").get("lastFolder");
                request.onsuccess = () => resolve(Boolean(request.result));
                request.onerror = () => reject(request.error);
                open.result.close();
            };
            open.onerror = () => reject(open.error);
        });
    });
    expect(remembered).toBe(false);
});

test("schedule drafts survive resizing and only saved edits take effect", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 680 });
    await page.goto("/");
    await page.getByRole("button", { name: "Schedule" }).click();
    await page.getByRole("button", { name: "+ Create New Schedule" }).press("Enter");
    await page.getByLabel("Schedule name").fill("Quick studies");
    await page.getByLabel("Edit interval").click();
    await page.getByLabel("Number of slides").fill("3");
    await page.getByLabel("Seconds per slide").fill("45");
    await page.setViewportSize({ width: 1024, height: 768 });
    await expect(page.getByRole("button", { name: "Save Changes" })).toBeDisabled();
    await page.getByLabel("Seconds per slide").press("Enter");
    await expect(page.getByText("Total time: 2m 15s")).toBeVisible();
    await page.getByRole("button", { name: "+ Add interval" }).click();
    await page.getByLabel("Move interval up").last().click();
    await expect(page.getByRole("listitem").first()).toContainText("5 × 30s");
    await page.getByRole("button", { name: "Save Changes" }).click();
    await expect(page.getByRole("button", { name: /Quick studies/, pressed: true })).toContainText("5 × 30s · 3 × 45s");
    await page.getByLabel("Edit Quick studies").click();
    await page.getByLabel("Schedule name").fill("Discard this change");
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByText("Quick studies")).toBeVisible();
    await page.reload();
    await expect(page.getByText("Quick studies")).toBeVisible();
    await expect(page.getByText("Discard this change")).toHaveCount(0);
});

test("keyboard controls expose toggle states and the grid fits the image after rotation", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/");
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Select Files" }).click();
    await (await chooser).setFiles("public/screenshots/desktop.webp");
    await page.getByRole("button", { name: "Start" }).click();
    await page.keyboard.press("Space");
    await expect(page.getByRole("status")).toHaveText("Paused");
    await page.keyboard.press("Enter");
    const tools = page.getByRole("group", { name: "Slideshow tools" });
    const toggle = tools.getByRole("button", { name: "Toggle grid" });
    await expect(tools.getByLabel("Exit slideshow")).toBeVisible();
    await expect(tools.getByLabel("Image information")).toBeVisible();
    expect(await tools.evaluate(bar => {
        const rows = new Set(Array.from(bar.querySelectorAll("button"), button => button.offsetTop));
        return bar.scrollWidth <= bar.clientWidth && rows.size === 1;
    })).toBe(true);
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await toggle.press("Space");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("status")).toHaveText("Paused");

    // The 16:9 image leaves empty bands above and below, then on either side after rotation.
    const grid = page.getByTestId("image-grid");
    await expect.poll(() => grid.boundingBox()).toEqual({ x: 0, y: 268.75, width: 360, height: 202.5 });
    await page.setViewportSize({ width: 740, height: 360 });
    await expect.poll(() => grid.boundingBox()).toEqual({ x: 50, y: 0, width: 640, height: 360 });
    const info = page.waitForEvent("dialog");
    const click = tools.getByLabel("Image information").click();
    const dialog = await info;
    const message = dialog.message();
    await dialog.dismiss();
    await click;
    expect(message).toContain("Aspect ratio: 1.78");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
});
