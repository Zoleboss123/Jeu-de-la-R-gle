// Ce fichier sert uniquement au serveur pour générer le fichier manifest.json à partir des fichiers JSON et JPG dans le dossier objet/


import { readdir, writeFile } from "node:fs/promises";

// Génère le fichier manifest.json à partir des fichiers JSON et JPG dans le dossier objet/

const directory = new URL("./objet/", import.meta.url);
const files = await readdir(directory);


// Crée des maps pour les fichiers JSON et JPG, en utilisant le nom de base (sans extension) comme clé
const jsonFiles = new Map(
    files
        .filter((name) =>
            name.toLowerCase().endsWith(".json") &&
            name.toLowerCase() !== "manifest.json"
        )
        .map((name) => [name.slice(0, -5).toLowerCase(), name])
);

// Crée une map pour les fichiers JPG, en utilisant le nom de base (sans extension) comme clé

const jpgFiles = new Map(
    files
        .filter((name) => name.toLowerCase().endsWith(".jpg"))
        .map((name) => [name.slice(0, -4).toLowerCase(), name])
);

// Compare les noms entre les fichiers JSON et JPG pour s'assurer qu'ils correspondent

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

// Crée le tableau manifest.json avec les paires JSON et JPG correspondantes

const manifest = [...jsonFiles].map(([key, json]) => ({
    json,
    image: jpgFiles.get(key)
}));

// Écrit le fichier manifest.json dans le dossier objet/

await writeFile(
    new URL("./objet/manifest.json", import.meta.url),
    JSON.stringify(manifest, null, 2)
);