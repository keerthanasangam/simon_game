// Game state
let gameSeq = [];
let userSeq = [];
let started = false;
let level = 0;
let maxScore = 0;
let currentDifficulty = 'easy';
let gameActive = true;
let soundEnabled = true;
let currentStreak = 0;
let isPaused = false;

const colors = ['red', 'yellow', 'green', 'purple'];
const colorMap = {
    'red': 'btn-red',
    'yellow': 'btn-yellow',
    'green': 'btn-green',
    'purple': 'btn-purple'
};

// Difficulty settings
const difficultySettings = {
    easy: { flashDuration: 600, pauseBetweenFlash: 300, userResponseTime: 3000 },
    medium: { flashDuration: 400, pauseBetweenFlash: 200, userResponseTime: 2000 },
    hard: { flashDuration: 300, pauseBetweenFlash: 150, userResponseTime: 1500 },
    extreme: { flashDuration: 200, pauseBetweenFlash: 100, userResponseTime: 1000 }
};

// DOM elements
const gameBtns = document.querySelectorAll('.btn');
const messageBox = document.getElementById('message-box');
const levelDisplay = document.getElementById('level-display');
const highScoreDisplay = document.getElementById('high-score-display');
const streakDisplay = document.getElementById('streak-display');
const difficultyDisplay = document.getElementById('difficulty-display');
const progressFill = document.getElementById('progress-fill');
const resetBtn = document.getElementById('reset-btn');
const pauseBtn = document.getElementById('pause-btn');
const difficultySelector = document.getElementById('difficulty-selector');
const gameArea = document.getElementById('game-area');
const difficultyBtns = document.querySelectorAll('.diff-btn');
const soundToggleBtn = document.getElementById('sound-toggle-btn');

// Load high score from localStorage
function loadHighScore() {
    const saved = localStorage.getItem('simonGameHighScore');
    return saved ? parseInt(saved) : 0;
}

// Save high score to localStorage
function saveHighScore(score) {
    localStorage.setItem('simonGameHighScore', score);
}

// Initialize
maxScore = loadHighScore();
highScoreDisplay.innerText = maxScore;

// Difficulty selection
difficultyBtns.forEach(btn => {
    btn.addEventListener('click', function () {
        difficultyBtns.forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        currentDifficulty = this.getAttribute('data-difficulty');
        difficultyDisplay.innerText = currentDifficulty.charAt(0).toUpperCase() + currentDifficulty.slice(1);
        startNewGame();
    });
});

// Sound toggle
soundToggleBtn.addEventListener('click', function () {
    soundEnabled = !soundEnabled;
    soundToggleBtn.classList.toggle('muted');
    soundToggleBtn.innerText = soundEnabled ? '🔊' : '🔇';
});

// Pause/Resume functionality
pauseBtn.addEventListener('click', function () {
    if (isPaused) {
        resumeGame();
    } else {
        pauseGame();
    }
});

function pauseGame() {
    isPaused = true;
    gameActive = false;
    pauseBtn.innerText = '▶️ Resume';
    pauseBtn.classList.add('resume');
    messageBox.innerText = '⏸️ PAUSED - Click Resume to continue';
}

function resumeGame() {
    isPaused = false;
    gameActive = true;
    pauseBtn.innerText = '⏸️ Pause';
    pauseBtn.classList.remove('resume');
    messageBox.innerText = 'Your turn! Copy the sequence';
};

// Sound effects (using Web Audio API)
function playSound(frequency, duration) {
    if (!soundEnabled) return;
    
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.value = frequency;
        oscillator.type = 'sine';
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration / 1000);
    } catch (e) {
        // Audio context not supported
    }
}

// Button sounds based on color
const buttonSounds = {
    red: 400,
    yellow: 600,
    green: 800,
    purple: 1000
};

// Flash button with animation
function gameFlash(btn) {
    btn.classList.add('flash');
    const color = btn.getAttribute('data-color');
    playSound(buttonSounds[color], difficultySettings[currentDifficulty].flashDuration);
    
    setTimeout(() => {
        btn.classList.remove('flash');
    }, difficultySettings[currentDifficulty].flashDuration);
}

// User button press feedback
function userFlash(btn) {
    btn.classList.add('userflash');
    const color = btn.getAttribute('data-color');
    playSound(buttonSounds[color], 150);
    
    setTimeout(() => {
        btn.classList.remove('userflash');
    }, 150);
}

// Button press event listener
gameBtns.forEach(btn => {
    btn.addEventListener('click', function () {
        if (!gameActive || !started || isPaused) return;
        
        userFlash(this);
        const userColor = this.getAttribute('data-color');
        userSeq.push(userColor);
        checkAnswer(userSeq.length - 1);
    });
});

// Check user's answer
function checkAnswer(idx) {
    if (userSeq[idx] === gameSeq[idx]) {
        if (userSeq.length === gameSeq.length) {
            gameActive = false;
            setTimeout(levelUp, 1000);
        }
    } else {
        gameOver();
    }
    
    updateProgressBar();
}

// Level up
function levelUp() {
    level++;
    currentStreak++;
    userSeq = [];
    gameActive = true;
    
    levelDisplay.innerText = level;
    streakDisplay.innerText = currentStreak;
    messageBox.innerText = `Level ${level}! Get ready...`;
    
    playSequence();
}

// Play the game sequence
async function playSequence() {
    gameActive = false;
    
    const randIdx = Math.floor(Math.random() * colors.length);
    const randColor = colors[randIdx];
    gameSeq.push(randColor);
    
    messageBox.innerText = `Watch the sequence! Level ${level}`;
    
    for (let i = 0; i < gameSeq.length; i++) {
        await new Promise(resolve => {
            setTimeout(() => {
                const btn = document.getElementById(gameSeq[i]);
                gameFlash(btn);
                resolve();
            }, difficultySettings[currentDifficulty].pauseBetweenFlash);
        });
    }
    
    gameActive = true;
    messageBox.innerText = 'Your turn! Copy the sequence';
}

// Game over
function gameOver() {
    gameActive = false;
    started = false;
    isPaused = false;
    currentStreak = 0;
    streakDisplay.innerText = '0';
    pauseBtn.style.display = 'none';
    pauseBtn.innerText = '⏸️ Pause';
    pauseBtn.classList.remove('resume');
    stopTipInterval();
    
    if (level > maxScore) {
        maxScore = level;
        saveHighScore(maxScore);
        highScoreDisplay.innerText = maxScore;
        messageBox.innerText = `🎉 New High Score! ${level}\n\nPress any key to play again`;
        playSound(800, 200);
        setTimeout(() => playSound(1000, 200), 200);
    } else {
        messageBox.innerText = `Game Over! Your Score: ${level}\nHigh Score: ${maxScore}\n\nPress any key to play again`;
        playSound(300, 400);
    }
    
    // Flash screen
    document.body.style.animation = 'shake 0.5s';
    setTimeout(() => {
        document.body.style.animation = '';
    }, 500);
}

// Update progress bar
function updateProgressBar() {
    const progress = (userSeq.length / gameSeq.length) * 100;
    progressFill.style.width = progress + '%';
}

// Reset game
function resetGame() {
    gameSeq = [];
    userSeq = [];
    level = 0;
    currentStreak = 0;
    started = false;
    isPaused = false;
    gameActive = true;
    levelDisplay.innerText = '0';
    streakDisplay.innerText = '0';
    progressFill.style.width = '0%';
    messageBox.innerText = 'Press any key to start!';
    difficultySelector.style.display = 'flex';
    gameArea.style.display = 'none';
    pauseBtn.style.display = 'none';
    pauseBtn.innerText = '⏸️ Pause';
    pauseBtn.classList.remove('resume');
    difficultyBtns.forEach(btn => btn.classList.remove('active'));
    stopTipInterval();
    tipsBox.style.display = 'none';
}

// Start new game
function startNewGame() {
    gameSeq = [];
    userSeq = [];
    level = 0;
    started = true;
    gameActive = true;
    isPaused = false;
    
    difficultySelector.style.display = 'none';
    gameArea.style.display = 'block';
    pauseBtn.style.display = 'inline-block';
    
    levelDisplay.innerText = '0';
    progressFill.style.width = '0%';
    messageBox.innerText = 'Get ready!';
    
    startTipInterval();
    
    setTimeout(levelUp, 1500);
}

// Keyboard start
document.addEventListener('keypress', function () {
    if (!started && gameArea.style.display !== 'none') {
        startNewGame();
    }
});

// Reset button
resetBtn.addEventListener('click', resetGame);

// Shake animation
const style = document.createElement('style');
style.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-10px); }
        75% { transform: translateX(10px); }
    }
`;
document.head.appendChild(style);

// ========== HELP & TIPS SYSTEM ==========

// Tips array
const gameTips = [
    "Each color has a unique sound - listen carefully!",
    "Focus on the first few colors in the sequence.",
    "React quickly but don't panic - take your time.",
    "Your high score is saved - try to beat it!",
    "Visualize the color pattern in groups of 2-3.",
    "Start with Easy difficulty to practice.",
    "Extreme mode is for experts only!",
    "The game gets faster with each level - stay sharp!",
    "Watch the screen carefully during the sequence.",
    "You can see your progress bar on the left!"
];

// Help modal elements
const helpBtn = document.getElementById('help-btn');
const helpModal = document.getElementById('help-modal');
const closeHelp = document.getElementById('close-help');
const closeModalBtn = document.getElementById('close-modal-btn');
const tipsBox = document.getElementById('tips-box');
const tipsClose = document.getElementById('tips-close');
const tipText = document.getElementById('tip-text');

// Open help modal
helpBtn.addEventListener('click', function () {
    helpModal.classList.add('show');
});

// Close help modal
closeHelp.addEventListener('click', function () {
    helpModal.classList.remove('show');
});

closeModalBtn.addEventListener('click', function () {
    helpModal.classList.remove('show');
});

// Close modal when clicking outside
window.addEventListener('click', function (event) {
    if (event.target === helpModal) {
        helpModal.classList.remove('show');
    }
});

// Close tips box
tipsClose.addEventListener('click', function () {
    tipsBox.style.display = 'none';
});

// Show random tip
function showRandomTip() {
    const randomTip = gameTips[Math.floor(Math.random() * gameTips.length)];
    tipText.innerText = randomTip;
    tipsBox.style.display = 'block';
    
    // Auto-hide tips after 5 seconds
    setTimeout(() => {
        tipsBox.style.display = 'none';
    }, 5000);
}

// Show tips at random intervals during gameplay
let tipInterval;
function startTipInterval() {
    clearInterval(tipInterval);
    tipInterval = setInterval(() => {
        if (started && gameActive && Math.random() > 0.7) {
            showRandomTip();
        }
    }, 8000);
}

function stopTipInterval() {
    clearInterval(tipInterval);
}