
const objects = [];
const MAX_OBJECTS_PER_GAME = 10;


// Charge une image et retourne une promesse qui se résout lorsque l'image est chargée
function loadImage(imagePath) {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = resolve;
        image.onerror = () => reject(new Error(`Impossible de charger ${imagePath}.`));
        image.src = imagePath;
    });
}


// Charge les objets à partir du manifeste et des fichiers JSON et images correspondants
async function createConstObjets() {
    const manifestResponse = await fetch("objet/manifest.json");
    if (!manifestResponse.ok) {
        throw new Error(`Impossible de charger objet/manifest.json (${manifestResponse.status}).`);
    }
    // Vérifie que le manifeste est un tableau d'objets
    const files = await manifestResponse.json();
    if (!Array.isArray(files) || files.length === 0) {
        throw new Error("Le manifeste ne contient aucun objet.");
    }
    // Vérifie que chaque entrée du manifeste contient les propriétés attendues
    return Promise.all(files.map(async ({ json, image }) => {
        const response = await fetch(`objet/${encodeURIComponent(json)}`);
        if (!response.ok) {
            throw new Error(`Impossible de charger objet/${json}.`);
        }

        const object = await response.json();
        if (
            typeof object.name !== "string" ||
            !Number.isFinite(object.size) ||
            object.size <= 0
        ) {
            throw new Error(`Données invalides dans objet/${json}.`);
        }

        const imagePath = `objet/${encodeURIComponent(image)}`;
        await loadImage(imagePath);
        return { ...object, image: imagePath };
    }));
}

// Formate les nombres avec une seule décimale et en utilisant la notation française
const numberFormat = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
const form = document.querySelector("#guess-form");
const input = document.querySelector("#guess");
const guessLabel = document.querySelector('label[for="guess"]');
const question = document.querySelector(".question");
const submitButton = document.querySelector("#submit-button");
const roundNumber = document.querySelector("#round-number");
const currentScore = document.querySelector("#current-score");
const objectName = document.querySelector("#object-name");
const objectImage = document.querySelector("#object-image");
const feedback = document.querySelector("#feedback"); // Montre les erreurs et les résultats
const restartButton = document.querySelector("#restart-button");
// Variables pour suivre l'état du jeu
let shuffledObjects = [];
let currentRound = 0;
let totalScore = 0;
let answered = false;
// Mélange un tableau d'éléments et retourne un nouveau tableau mélangé
function shuffle(items) {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
    }
    return result;
}
// Détermine l'unité de mesure en fonction de la taille en centimètres
function getUnit(sizeInCm) {
    return sizeInCm >= 100 ? "m" : "cm";
}
// Formate la taille en centimètres ou en mètres avec une seule décimale
function formatSize(sizeInCm) {
    const isMeters = sizeInCm >= 100;
    const value = isMeters ? sizeInCm / 100 : sizeInCm;
    return `${numberFormat.format(value)} ${isMeters ? "m" : "cm"}`;
}


// Redimensionne une image pour qu'elle tienne dans les dimensions maximales spécifiées tout en conservant ses proportions
function redimensionnerImage(img, maxWidth, maxHeight) {
  const appliquerDimensions = () => {
    const largeurOrigine = img.naturalWidth;
    const hauteurOrigine = img.naturalHeight;

    if (!largeurOrigine || !hauteurOrigine) return;

    // Calcul du ratio pour conserver les proportions
    let ratio = 1;
    if (maxWidth && maxHeight) {
      ratio = Math.min(maxWidth / largeurOrigine, maxHeight / hauteurOrigine);
    } else if (maxWidth) {
      ratio = maxWidth / largeurOrigine;
    } else if (maxHeight) {
      ratio = maxHeight / hauteurOrigine;
    }

    // Application de la nouvelle taille via le style CSS
    img.style.width = `${Math.round(largeurOrigine * ratio)}px`;
    img.style.height = `${Math.round(hauteurOrigine * ratio)}px`;
  };

  // Exécute immédiatement si déjà chargée, sinon attend le chargement
  if (img.complete) {
    appliquerDimensions();
  } else {
    img.addEventListener('load', appliquerDimensions, { once: true });
  }
}


// Affiche les informations pour le tour actuel du jeu
function showRound() {
    const object = shuffledObjects[currentRound];
    const unit = getUnit(object.size);
    guessLabel.textContent = `Ton estimation (${unit})`;
    question.textContent = `Quelle est sa taille en ${unit === "m" ? "mètres" : "centimètres"} ?`;
    roundNumber.textContent = `${currentRound + 1} / ${shuffledObjects.length}`;
    objectName.textContent = object.name;
    objectImage.src = object.image;
    objectImage.alt = object.name;
    redimensionnerImage(objectImage, 200, 200);
    input.value = "";
    input.disabled = false;
    submitButton.disabled = false;
    submitButton.textContent = "Valider";
    feedback.textContent = "";
    feedback.className = "feedback";
    answered = false;
    input.focus();
}
// Affiche le score final après la dernière estimation
function showFinalScore() {
    const average = totalScore / shuffledObjects.length;
    roundNumber.textContent = `${shuffledObjects.length} / ${shuffledObjects.length}`;
    currentScore.textContent = `${numberFormat.format(average)} / 10`;
    objectName.textContent = "Partie terminée !";
    objectImage.hidden = true;
    form.hidden = true;
    feedback.textContent = `Ta note finale est de ${numberFormat.format(average)} / 10. Bien joué !`;
    feedback.className = "feedback feedback--result";
    restartButton.hidden = false;
}
// Démarre une nouvelle partie en mélangeant les objets et en réinitialisant les variables de jeu
function startGame() {
    shuffledObjects = shuffle(objects).slice(0, MAX_OBJECTS_PER_GAME);
    currentRound = 0;
    totalScore = 0;
    objectImage.hidden = false;
    form.hidden = false;
    restartButton.hidden = true;
    currentScore.textContent = "— / 10";
    showRound();
}

// Gère la soumission du formulaire pour valider l'estimation ou passer à l'objet suivant
form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (answered) {
        currentRound += 1;
        if (currentRound === shuffledObjects.length) {
            showFinalScore();
        } else {
            showRound();
        }
        return;
    }

    const object = shuffledObjects[currentRound];
    const unit = getUnit(object.size);
    const guess = Number(input.value);
    // Vérifie que l'estimation est un nombre valide et supérieur ou égal à 0
    if (input.value.trim() === "" || !Number.isFinite(guess) || guess < 0) {
        feedback.textContent = `Entre une estimation valide, supérieure ou égale à 0 ${unit}.`;
        feedback.className = "feedback feedback--error";
        input.focus();
        return;
    }   
    // Calcule le score basé sur la précision de l'estimation
    const actualSize = object.size; 
    const guessInCm = unit === "m" ? guess * 100 : guess;
    const percentage = Math.max(
        0,
        (1 - Math.abs(guessInCm - actualSize) / actualSize) * 100
    );
    const score = percentage / 10;
    totalScore += score;
    currentScore.textContent = `${numberFormat.format(totalScore / (currentRound + 1))} / 10`;
    feedback.textContent = `La taille était ${formatSize(actualSize)}. Précision : ${numberFormat.format(percentage)} % — note : ${numberFormat.format(score)} / 10.`;
    feedback.className = "feedback feedback--result";
    input.disabled = true;
    answered = true;
    submitButton.textContent = currentRound === shuffledObjects.length - 1 ? "Voir le résultat final" : "Objet suivant";
});
// Redémarre le jeu lorsque le bouton de redémarrage est cliqué
restartButton.addEventListener("click", startGame);
// Charge les objets et démarre le jeu, ou affiche une erreur si le chargement échoue à partir du manifeste.json
createConstObjets()
    .then((loadedObjects) => {
        objects.push(...loadedObjects);
        startGame();
    })
    .catch((error) => {
        console.error("Le chargement des objets a échoué.", error);
        input.disabled = true;
        submitButton.disabled = true;
        feedback.textContent = error instanceof Error
            ? error.message
            : "Impossible de charger les objets.";
        feedback.className = "feedback feedback--error";
    });