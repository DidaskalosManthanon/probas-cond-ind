/* ──────────────────────────────────────────────────────────────
   1. NAVIGATION DYNAMIQUE (Mise à jour)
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

        // --- NOUVEAUTÉS ---
        initQuizListeners(); // Active les clics sur les options
        generateDynamicQuiz(); // Génère les nombres aléatoires si le conteneur existe
        
        // Indique à MathJax de transformer les nouveaux symboles $...$
        if (window.MathJax) {
            MathJax.typesetPromise();
        }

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

function generateDynamicQuiz() {
    const quizContainer = document.getElementById('quiz-dynamic-area');
    if (!quizContainer) return;

    // Génération de valeurs aléatoires réalistes
    const pa = (Math.random() * (0.8 - 0.2) + 0.2).toFixed(1); // P(A) entre 0.2 et 0.8
    const proba_cond = (Math.random() * (0.6 - 0.1) + 0.1).toFixed(1); // P_A(B)
    const p_inter = (pa * proba_cond).toFixed(2); // P(A ∩ B)

    quizContainer.innerHTML = `
        <div class="question" data-answer="${proba_cond}">
            <h4>Calculer une probabilité conditionnelle</h4>
            <p>On donne $P(A) = ${pa}$ et $P(A \\cap B) = ${p_inter}$.<br>
            Que vaut la probabilité de $B$ sachant $A$, notée $P_A(B)$ ?</p>
            <div class="options">
                <div class="option" data-value="${proba_cond}">${proba_cond}</div>
                <div class="option" data-value="${(parseFloat(pa) + 0.1).toFixed(1)}">${(parseFloat(pa) + 0.1).toFixed(1)}</div>
                <div class="option" data-value="${(p_inter / 2).toFixed(2)}">${(p_inter / 2).toFixed(2)}</div>
                <div class="option" data-value="1.0">1.0</div>
            </div>
        </div>
        <div id="result-dynamic" class="result-container"></div>
    `;

    // Ré-attacher les écouteurs de clics sur les nouvelles options créées
    initQuizListeners();
    // Demander à MathJax de traiter les nouveaux symboles injectés
    if (window.MathJax) MathJax.typesetPromise();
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

function downloadCode(areaId) {
    const code = document.getElementById(areaId).value;
    const blob = new Blob([code], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = areaId + '.py';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
}