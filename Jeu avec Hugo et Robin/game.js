const objects = [
    { name: "Lamborghini", size: 446.4, image: "objet/lamborgini.jpg" },
    { name: "Vase", size: 46.2, image: "objet/vase.jpg" },
    { name: "Twin Towers", size: 41700, image: "objet/twin_tower.jpg" },
    { name: "Tacos", size: 23.2, image: "objet/tacos.jpg" },
    { name: "Empire State Building", size: 44320, image: "objet/empire_state_building.jpg" },
    { name: "Baseball", size: 7.6, image: "objet/ball_de_base.jpg" }
];

const numberFormat = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
const form = document.querySelector("#guess-form");
const input = document.querySelector("#guess");
const submitButton = document.querySelector("#submit-button");
const roundNumber = document.querySelector("#round-number");
const currentScore = document.querySelector("#current-score");
const objectName = document.querySelector("#object-name");
const objectImage = document.querySelector("#object-image");
const feedback = document.querySelector("#feedback");
const restartButton = document.querySelector("#restart-button");

let shuffledObjects = [];
let currentRound = 0;
let totalScore = 0;
let answered = false;

function shuffle(items) {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
    }
    return result;
}

function formatSize(size) {
    return `${numberFormat.format(size)} cm`;
}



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



function showRound() {
    const object = shuffledObjects[currentRound];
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

function startGame() {
    shuffledObjects = shuffle(objects);
    currentRound = 0;
    totalScore = 0;
    objectImage.hidden = false;
    form.hidden = false;
    restartButton.hidden = true;
    currentScore.textContent = "— / 10";
    showRound();
}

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

    const guess = Number(input.value);
    if (input.value.trim() === "" || !Number.isFinite(guess) || guess < 0) {
        feedback.textContent = "Entre une taille valide, supérieure ou égale à 0 cm.";
        feedback.className = "feedback feedback--error";
        input.focus();
        return;
    }

    const actualSize = shuffledObjects[currentRound].size;
    const percentage = Math.max(0, (1 - Math.abs(guess - actualSize) / actualSize) * 100);
    const score = percentage / 10;
    totalScore += score;
    currentScore.textContent = `${numberFormat.format(totalScore / (currentRound + 1))} / 10`;
    feedback.textContent = `La taille était ${formatSize(actualSize)}. Précision : ${numberFormat.format(percentage)} % — note : ${numberFormat.format(score)} / 10.`;
    feedback.className = "feedback feedback--result";
    input.disabled = true;
    answered = true;
    submitButton.textContent = currentRound === shuffledObjects.length - 1 ? "Voir le résultat final" : "Objet suivant";
});

restartButton.addEventListener("click", startGame);
startGame();