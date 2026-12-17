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
    await expect(page.getByText(/2 items/)).toBeVisible();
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
    await expect(page.getByText(/2 items/)).toBeVisible();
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
    await expect(page.getByText(/2 items/)).toBeVisible();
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
