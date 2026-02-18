/* ──────────────────────────────────────────────────────────────
   1. NAVIGATION DYNAMIQUE
────────────────────────────────────────────────────────────── */
async function loadSection(sectionName) {
    try {
        const home = document.getElementById('home');
        if (home) home.classList.remove('active');

        const response = await fetch(`sections/${sectionName}.html`);
        if (!response.ok) throw new Error(`Fichier introuvable : ${sectionName}.html`);

        const html = await response.text();
        const container = document.getElementById('dynamic-content');
        container.innerHTML = html;
        container.style.display = 'block';

        window.scrollTo(0, 0);

        // Gestion des boutons retour
        container.querySelectorAll('.back-btn').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                showHome();
            });
        });

        // Initialisation des options de QCM après chargement
        initQuizListeners();

    } catch (err) {
        console.error(err);
        alert('Erreur de chargement : ' + err.message);
    }
}

function showHome() {
    document.getElementById('dynamic-content').style.display = 'none';
    document.getElementById('home').classList.add('active');
}

/* ──────────────────────────────────────────────────────────────
   2. GESTION DES QCM (Dynamique)
────────────────────────────────────────────────────────────── */
function initQuizListeners() {
    const options = document.querySelectorAll('.option');
    options.forEach(opt => {
        opt.addEventListener('click', function() {
            const parent = this.parentElement;
            parent.querySelectorAll('.option').forEach(o => o.classList.remove('selected'));
            this.classList.add('selected');
        });
    });
}

function checkAnswers(sectionId) {
    const questions = document.querySelectorAll(`#quiz-${sectionId} .question`);
    let score = 0;

    questions.forEach(q => {
        const answer = q.dataset.answer;
        const selected = q.querySelector('.option.selected');
        
        q.querySelectorAll('.option').forEach(opt => {
            opt.classList.remove('correct', 'incorrect');
            if (opt.dataset.value === answer) opt.classList.add('correct');
            else if (selected === opt) opt.classList.add('incorrect');
        });

        if (selected && selected.dataset.value === answer) score++;
    });

    const resultDiv = document.getElementById(`result-${sectionId}`);
    const pct = (score / questions.length) * 100;
    let message = pct === 100 ? "Excellent !" : pct >= 50 ? "Pas mal !" : "À revoir.";
    
    resultDiv.innerHTML = `<div class="result-message shadow">${score} / ${questions.length} - ${message}</div>`;
}

/* ──────────────────────────────────────────────────────────────
   3. EXÉCUTION PYTHON (Pyodide)
────────────────────────────────────────────────────────────── */
let pyodideReady = false;
async function setupPyodide() {
    if (!window.loadPyodide) return;
    window.pyodide = await loadPyodide();
    pyodideReady = true;
}
setupPyodide();

async function runPython(areaId) {
    const output = document.getElementById('out-' + areaId);
    if (!pyodideReady) {
        output.innerText = "Pyodide est en cours de chargement...";
        return;
    }
    const code = document.getElementById(areaId).value;
    try {
        output.innerText = "Exécution...";
        // Capture des logs
        window.pyodide.runPython(`
            import sys
            import io
            sys.stdout = io.StringIO()
        `);
        await window.pyodide.runPythonAsync(code);
        const stdout = window.pyodide.runPython("sys.stdout.getvalue()");
        output.innerText = stdout || "Code exécuté avec succès (pas de sortie).";
    } catch (err) {
        output.innerText = "Erreur Python :\n" + err;
    }
}