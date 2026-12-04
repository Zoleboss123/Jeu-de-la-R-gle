import { readdir, writeFile } from "node:fs/promises";

const directory = new URL("./objet/", import.meta.url);
const files = await readdir(directory);

const jsonFiles = new Map(
    files
        .filter((name) =>
            name.toLowerCase().endsWith(".json") &&
            name.toLowerCase() !== "manifest.json"
        )
        .map((name) => [name.slice(0, -5).toLowerCase(), name])
);

const jpgFiles = new Map(
    files
        .filter((name) => name.toLowerCase().endsWith(".jpg"))
        .map((name) => [name.slice(0, -4).toLowerCase(), name])
);

const keys = new Set([...jsonFiles.keys(), ...jpgFiles.keys()]);
const unmatched = [...keys].filter(
    (key) => !jsonFiles.has(key) || !jpgFiles.has(key)
);

if (unmatched.length > 0) {
    throw new Error(`Paires JSON/JPG manquantes : ${unmatched.join(", ")}`);
}
if (keys.size === 0) {
    throw new Error("Aucun objet trouvé dans objet/.");
}

const manifest = [...jsonFiles].map(([key, json]) => ({
    json,
    image: jpgFiles.get(key)
}));

await writeFile(
    new URL("./objet/manifest.json", import.meta.url),
    JSON.stringify(manifest, null, 2)
);