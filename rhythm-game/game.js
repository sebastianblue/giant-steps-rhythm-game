// Giant Steps - Rhythm Game
// A rhythm game about performance anxiety

class RhythmGame {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');

        // Set canvas size
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());

        // Game state
        this.state = 'title'; // title, playing, ended
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.anxiety = 0; // 0-100
        this.isBreathing = false;

        // Stats
        this.stats = {
            perfect: 0,
            good: 0,
            miss: 0
        };

        // Game settings
        this.lanes = 4; // D, F, J, K
        this.laneKeys = ['d', 'f', 'j', 'k'];
        this.laneWidth = 0;
        this.noteSpeed = 2; // Base speed (reduced from 3)
        this.hitLineY = 0;

        // Note timing windows (in pixels from hit line) - More forgiving
        this.perfectWindow = 40;
        this.goodWindow = 80;

        // Lane colors - vibrant pixel art palette
        this.laneColors = [
            { note: '#FF6B9D', glow: '#FF1A75', trail: '#FF8FB3' },  // Pink (D)
            { note: '#4ECDC4', glow: '#00B4A6', trail: '#7FE0D9' },  // Cyan (F)
            { note: '#FFE66D', glow: '#FFD700', trail: '#FFEF9E' },  // Yellow (J)
            { note: '#A78BFA', glow: '#8B5CF6', trail: '#C4B5FD' }   // Purple (K)
        ];

        // Difficulty settings
        this.difficulty = 'normal'; // easy, normal, hard
        this.difficultySettings = {
            easy: {
                noteSpeed: 1.5,
                perfectWindow: 50,
                goodWindow: 100,
                anxietyIncrease: 8,
                anxietyPassive: 0.01
            },
            normal: {
                noteSpeed: 2,
                perfectWindow: 40,
                goodWindow: 80,
                anxietyIncrease: 12,
                anxietyPassive: 0.02
            },
            hard: {
                noteSpeed: 3,
                perfectWindow: 30,
                goodWindow: 60,
                anxietyIncrease: 15,
                anxietyPassive: 0.03
            }
        };

        // Notes array
        this.notes = [];
        this.nextNoteId = 0;

        // Visual effects
        this.hitEffects = [];
        this.particles = [];
        this.backgroundStars = [];

        // Generate background stars
        for (let i = 0; i < 100; i++) {
            this.backgroundStars.push({
                x: Math.random() * window.innerWidth,
                y: Math.random() * window.innerHeight,
                size: Math.random() * 2 + 1,
                speed: Math.random() * 0.5 + 0.1,
                alpha: Math.random() * 0.5 + 0.3
            });
        }

        // Input tracking
        this.keysPressed = new Set();
        this.keyFlash = new Map(); // Track key press visual feedback

        // Song timing
        this.songTime = 0;
        this.songDuration = 60000; // 60 seconds
        this.bpm = 180; // Giant Steps is fast!
        this.beatInterval = (60 / this.bpm) * 1000;

        // Anxiety mechanics (defaults for normal difficulty)
        this.anxietyDecayRate = 0.05;
        this.anxietyIncreaseOnMiss = 12;
        this.anxietyIncreasePassive = 0.02;
        this.breathingReductionRate = 0.5;
        this.heartbeatRate = 1000; // ms

        // Animation
        this.lastTime = 0;
        this.animationId = null;

        // Audio context (for future sound implementation)
        this.audioContext = null;

        this.init();
    }

    init() {
        // Setup UI listeners
        document.getElementById('start-button').addEventListener('click', () => this.startGame());
        document.getElementById('replay-button').addEventListener('click', () => this.restartGame());

        // Difficulty button listeners
        const difficultyButtons = document.querySelectorAll('.difficulty-btn');
        difficultyButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                difficultyButtons.forEach(b => b.classList.remove('selected'));
                e.target.classList.add('selected');
                this.difficulty = e.target.dataset.difficulty;
                this.applyDifficulty();
            });
        });

        // Setup keyboard input
        window.addEventListener('keydown', (e) => this.handleKeyDown(e));
        window.addEventListener('keyup', (e) => this.handleKeyUp(e));

        // Generate note chart
        this.generateNoteChart();
    }

    applyDifficulty() {
        const settings = this.difficultySettings[this.difficulty];
        this.noteSpeed = settings.noteSpeed;
        this.perfectWindow = settings.perfectWindow;
        this.goodWindow = settings.goodWindow;
        this.anxietyIncreaseOnMiss = settings.anxietyIncrease;
        this.anxietyIncreasePassive = settings.anxietyPassive;
    }

    resizeCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.laneWidth = this.canvas.width / this.lanes;
        this.hitLineY = this.canvas.height - 150;
    }

    generateNoteChart() {
        // Generate a chart inspired by Giant Steps chord progression
        // The actual Giant Steps progression: B, D7, G, Bb7, Eb, Am7, D7, G, Bb7, Eb7, F#7, B...
        // We'll create patterns that follow this feel

        const patterns = [
            // Pattern 1: Descending runs
            [0, 1, 2, 3],
            // Pattern 2: Alternating
            [0, 2, 1, 3],
            // Pattern 3: Chromatic
            [0, 1, 0, 1, 2, 3, 2, 3],
            // Pattern 4: Wide jumps (like Giant Steps!)
            [0, 3, 1, 2],
            // Pattern 5: Fast runs
            [0, 0, 1, 1, 2, 2, 3, 3],
        ];

        let time = 2000; // Start 2 seconds in
        const quarterNote = this.beatInterval;
        const eighthNote = quarterNote / 2;
        const sixteenthNote = quarterNote / 4;

        // Generate 32 bars of music
        for (let bar = 0; bar < 32; bar++) {
            const patternIndex = Math.floor(bar / 4) % patterns.length;
            const pattern = patterns[patternIndex];

            // Intensity increases as song progresses
            const intensity = Math.min(1, bar / 24);
            const noteValue = intensity > 0.7 ? sixteenthNote : (intensity > 0.4 ? eighthNote : quarterNote);

            // Add notes based on pattern
            for (let i = 0; i < pattern.length; i++) {
                this.notes.push({
                    id: this.nextNoteId++,
                    lane: pattern[i],
                    y: -100, // Start above screen
                    spawnTime: time,
                    hit: false,
                    missed: false
                });

                time += noteValue;

                // Add some variation
                if (Math.random() > 0.7 && intensity > 0.5) {
                    this.notes.push({
                        id: this.nextNoteId++,
                        lane: (pattern[i] + 1) % 4,
                        y: -100,
                        spawnTime: time,
                        hit: false,
                        missed: false
                    });
                    time += noteValue / 2;
                }
            }

            // Add rest between phrases
            if ((bar + 1) % 4 === 0) {
                time += quarterNote * 2;
            }
        }

        this.songDuration = time + 3000; // Add 3 seconds at the end
    }

    startGame() {
        this.state = 'playing';
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.anxiety = 20; // Start with some anxiety
        this.songTime = 0;
        this.stats = { perfect: 0, good: 0, miss: 0 };

        // Reset notes
        this.notes.forEach(note => {
            note.hit = false;
            note.missed = false;
            note.y = -100;
        });

        this.hitEffects = [];
        this.particles = [];

        // Switch screens
        document.getElementById('title-screen').classList.remove('active');
        document.getElementById('game-screen').classList.add('active');

        // Start game loop
        this.lastTime = performance.now();
        this.gameLoop(this.lastTime);

        // Update anxiety heartbeat
        this.updateHeartbeat();
    }

    restartGame() {
        // Reset everything
        this.notes = [];
        this.nextNoteId = 0;
        this.generateNoteChart();

        document.getElementById('end-screen').classList.remove('active');
        document.getElementById('title-screen').classList.add('active');
    }

    handleKeyDown(e) {
        if (this.state !== 'playing') return;

        const key = e.key.toLowerCase();

        // Breathing mechanic
        if (key === ' ') {
            e.preventDefault();
            if (!this.isBreathing) {
                this.isBreathing = true;
                document.getElementById('breathing-overlay').classList.remove('hidden');
            }
            return;
        }

        // Check if key is a lane key and not already pressed
        const laneIndex = this.laneKeys.indexOf(key);
        if (laneIndex !== -1 && !this.keysPressed.has(key)) {
            this.keysPressed.add(key);
            this.keyFlash.set(laneIndex, Date.now());
            this.checkNoteHit(laneIndex);
        }
    }

    handleKeyUp(e) {
        const key = e.key.toLowerCase();

        if (key === ' ') {
            e.preventDefault();
            this.isBreathing = false;
            document.getElementById('breathing-overlay').classList.add('hidden');
            return;
        }

        this.keysPressed.delete(key);
    }

    checkNoteHit(lane) {
        // Can't hit notes while breathing!
        if (this.isBreathing) {
            return;
        }

        // Find the closest note in this lane that hasn't been hit
        let closestNote = null;
        let closestDistance = Infinity;

        for (const note of this.notes) {
            if (note.lane === lane && !note.hit && !note.missed) {
                const distance = Math.abs(note.y - this.hitLineY);
                if (distance < closestDistance && distance < this.goodWindow) {
                    closestDistance = distance;
                    closestNote = note;
                }
            }
        }

        if (closestNote) {
            closestNote.hit = true;

            // Determine judgment
            let judgment, points, anxietyChange;
            if (closestDistance <= this.perfectWindow) {
                judgment = 'perfect';
                points = 100;
                anxietyChange = -2;
                this.stats.perfect++;
                this.combo++;
            } else {
                judgment = 'good';
                points = 50;
                anxietyChange = -1;
                this.stats.good++;
                this.combo++;
            }

            this.score += points * (1 + this.combo * 0.1);
            this.anxiety = Math.max(0, this.anxiety + anxietyChange);
            this.maxCombo = Math.max(this.maxCombo, this.combo);

            // Visual feedback
            this.showJudgment(judgment);
            this.createHitEffect(lane, judgment);
            this.updateUI();
        }
    }

    showJudgment(judgment) {
        const judgmentEl = document.getElementById('judgment');
        judgmentEl.textContent = judgment;
        judgmentEl.className = judgment;

        setTimeout(() => {
            judgmentEl.textContent = '';
            judgmentEl.className = '';
        }, 500);
    }

    createHitEffect(lane, judgment) {
        const x = lane * this.laneWidth + this.laneWidth / 2;
        const y = this.hitLineY;
        const color = this.laneColors[lane];

        // Main hit ring effect
        this.hitEffects.push({
            x, y,
            radius: 0,
            maxRadius: 60,
            alpha: 1,
            color: judgment === 'perfect' ? color.glow : color.note
        });

        // Create colored particles
        const particleCount = judgment === 'perfect' ? 25 : 15;
        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 * i) / particleCount;
            const speed = judgment === 'perfect' ? 3 + Math.random() * 4 : 2 + Math.random() * 3;
            this.particles.push({
                x, y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 2,
                alpha: 1,
                size: judgment === 'perfect' ? 4 + Math.random() * 4 : 3 + Math.random() * 3,
                color: judgment === 'perfect' ? color.glow : color.trail
            });
        }
    }

    updateHeartbeat() {
        if (this.state !== 'playing') return;

        // Update heartbeat animation speed based on anxiety
        const anxietyFactor = 1 + (this.anxiety / 100);
        const newDuration = this.heartbeatRate / anxietyFactor;

        const heartbeat = document.getElementById('heartbeat-indicator');
        heartbeat.style.animationDuration = `${newDuration}ms`;

        setTimeout(() => this.updateHeartbeat(), 100);
    }

    updateUI() {
        document.getElementById('score').textContent = Math.floor(this.score);

        const comboEl = document.getElementById('combo');
        comboEl.textContent = this.combo;

        // Add visual excitement for high combos
        if (this.combo >= 20) {
            comboEl.classList.add('combo-high');
        } else {
            comboEl.classList.remove('combo-high');
        }

        const anxietyBar = document.getElementById('anxiety-bar');
        anxietyBar.style.width = `${this.anxiety}%`;
    }

    update(deltaTime) {
        if (this.state !== 'playing') return;

        this.songTime += deltaTime;

        // Handle breathing
        if (this.isBreathing) {
            this.anxiety = Math.max(0, this.anxiety - this.breathingReductionRate);
            // Slow down time slightly while breathing
            deltaTime *= 0.3;
        } else {
            // Passive anxiety increase
            this.anxiety = Math.min(100, this.anxiety + this.anxietyIncreasePassive);
        }

        // Calculate current note speed based on anxiety
        const anxietyMultiplier = 1 + (this.anxiety / 200); // Up to 1.5x speed at max anxiety
        const currentSpeed = this.noteSpeed * anxietyMultiplier;

        // Update notes
        for (const note of this.notes) {
            if (note.hit || note.missed) continue;

            // Spawn note if it's time
            if (this.songTime >= note.spawnTime && note.y === -100) {
                note.y = 0;
            }

            // Move note down
            if (note.y >= 0) {
                note.y += currentSpeed * (deltaTime / 16);

                // Check if note was missed
                if (note.y > this.hitLineY + this.goodWindow) {
                    note.missed = true;
                    this.combo = 0;
                    this.anxiety = Math.min(100, this.anxiety + this.anxietyIncreaseOnMiss);
                    this.stats.miss++;
                    this.showJudgment('miss');
                    this.updateUI();
                }
            }
        }

        // Update hit effects
        this.hitEffects = this.hitEffects.filter(effect => {
            effect.radius += 2;
            effect.alpha -= 0.02;
            return effect.alpha > 0;
        });

        // Update particles
        this.particles = this.particles.filter(particle => {
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.vy += 0.1; // Gravity
            particle.alpha -= 0.02;
            return particle.alpha > 0;
        });

        // Update background stars (slow drift)
        for (const star of this.backgroundStars) {
            star.y += star.speed;
            star.alpha = 0.3 + Math.sin(this.songTime * 0.001 + star.x) * 0.2;

            // Wrap around
            if (star.y > this.canvas.height) {
                star.y = 0;
                star.x = Math.random() * this.canvas.width;
            }
        }

        this.updateUI();

        // Check if song is over
        if (this.songTime >= this.songDuration) {
            this.endGame();
        }
    }

    render() {
        const ctx = this.ctx;

        // Clear canvas
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw background stars
        for (const star of this.backgroundStars) {
            ctx.fillStyle = `rgba(255, 255, 255, ${star.alpha})`;
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            ctx.fill();
        }

        // Draw lanes with colors
        for (let i = 0; i < this.lanes; i++) {
            const x = i * this.laneWidth;
            const color = this.laneColors[i];

            // Lane background tint
            ctx.fillStyle = `${color.note}08`;
            ctx.fillRect(x, 80, this.laneWidth, this.canvas.height - 80);

            // Lane dividers (colored)
            ctx.strokeStyle = `${color.note}40`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(x, 80);
            ctx.lineTo(x, this.canvas.height);
            ctx.stroke();

            // Lane labels (colored and pixel-style)
            ctx.fillStyle = color.note;
            ctx.font = 'bold 28px "Courier New", monospace';
            ctx.textAlign = 'center';
            ctx.shadowBlur = 10;
            ctx.shadowColor = color.glow;
            ctx.fillText(this.laneKeys[i].toUpperCase(), x + this.laneWidth / 2, this.canvas.height - 50);
            ctx.shadowBlur = 0;

            // Key flash effect (colored)
            if (this.keyFlash.has(i)) {
                const flashTime = Date.now() - this.keyFlash.get(i);
                if (flashTime < 200) {
                    const alpha = 1 - (flashTime / 200);
                    // Parse hex color and create rgba
                    const hex = color.note.replace('#', '');
                    const r = parseInt(hex.substr(0, 2), 16);
                    const g = parseInt(hex.substr(2, 2), 16);
                    const b = parseInt(hex.substr(4, 2), 16);
                    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha * 0.4})`;
                    ctx.fillRect(x, this.hitLineY - 50, this.laneWidth, 100);
                } else {
                    this.keyFlash.delete(i);
                }
            }
        }

        // Draw hit line
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, this.hitLineY);
        ctx.lineTo(this.canvas.width, this.hitLineY);
        ctx.stroke();

        // Draw perfect/good timing indicators
        ctx.strokeStyle = 'rgba(0, 255, 136, 0.2)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, this.hitLineY - this.perfectWindow);
        ctx.lineTo(this.canvas.width, this.hitLineY - this.perfectWindow);
        ctx.moveTo(0, this.hitLineY + this.perfectWindow);
        ctx.lineTo(this.canvas.width, this.hitLineY + this.perfectWindow);
        ctx.stroke();

        // Draw notes - PIXEL ART STYLE with colors!
        for (const note of this.notes) {
            if (note.hit || note.missed || note.y < 0) continue;

            const x = note.lane * this.laneWidth + this.laneWidth / 2;
            const size = 48;
            const color = this.laneColors[note.lane];

            // Glow effect
            ctx.shadowBlur = 20;
            ctx.shadowColor = color.glow;

            // Note trail (motion blur effect)
            ctx.globalAlpha = 0.3;
            ctx.fillStyle = color.trail;
            ctx.fillRect(x - size / 2, note.y - size / 2 - 10, size, 10);
            ctx.globalAlpha = 1;

            // Note shadow (pixel style - offset)
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#000';
            ctx.fillRect(x - size / 2 + 4, note.y - size / 2 + 4, size, size);

            // Note body - main color
            ctx.fillStyle = color.note;
            ctx.fillRect(x - size / 2, note.y - size / 2, size, size);

            // Pixel art style highlight (top-left)
            ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.fillRect(x - size / 2 + 4, note.y - size / 2 + 4, size - 24, 4);
            ctx.fillRect(x - size / 2 + 4, note.y - size / 2 + 4, 4, size - 24);

            // Pixel art style shadow (bottom-right)
            ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            ctx.fillRect(x + size / 2 - 8, note.y - size / 2 + 8, 4, size - 12);
            ctx.fillRect(x - size / 2 + 8, note.y + size / 2 - 8, size - 12, 4);

            // Note border (chunky pixel style)
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 3;
            ctx.strokeRect(x - size / 2, note.y - size / 2, size, size);

            ctx.shadowBlur = 0;
        }

        // Draw hit effects
        for (const effect of this.hitEffects) {
            ctx.strokeStyle = effect.color;
            ctx.globalAlpha = effect.alpha;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(effect.x, effect.y, effect.radius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
        }

        // Draw particles
        for (const particle of this.particles) {
            ctx.fillStyle = particle.color;
            ctx.globalAlpha = particle.alpha;
            ctx.beginPath();
            ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        }

        // Draw anxiety vignette effect
        if (this.anxiety > 30) {
            const gradient = ctx.createRadialGradient(
                this.canvas.width / 2, this.canvas.height / 2, 0,
                this.canvas.width / 2, this.canvas.height / 2, this.canvas.width / 2
            );
            const intensity = (this.anxiety - 30) / 70;
            gradient.addColorStop(0, 'rgba(255, 68, 68, 0)');
            gradient.addColorStop(1, `rgba(255, 68, 68, ${intensity * 0.3})`);
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }
    }

    gameLoop(currentTime) {
        if (this.state !== 'playing') return;

        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;

        this.update(deltaTime);
        this.render();

        this.animationId = requestAnimationFrame((time) => this.gameLoop(time));
    }

    endGame() {
        this.state = 'ended';

        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }

        // Calculate performance
        const totalNotes = this.stats.perfect + this.stats.good + this.stats.miss;
        const accuracy = totalNotes > 0 ? ((this.stats.perfect + this.stats.good) / totalNotes) * 100 : 0;

        // Update end screen
        document.getElementById('final-score').textContent = Math.floor(this.score);
        document.getElementById('max-combo').textContent = this.maxCombo;
        document.getElementById('perfect-count').textContent = this.stats.perfect;
        document.getElementById('good-count').textContent = this.stats.good;
        document.getElementById('miss-count').textContent = this.stats.miss;

        // Generate ending message based on performance
        let message = '';
        if (accuracy >= 95 && this.stats.miss < 5) {
            message = '"You played beautifully," Mr. Tall says, nodding slowly. "Like you were born to do this." The anxiety is still there, but for the first time in years, it feels... manageable.';
            document.getElementById('end-title').textContent = 'BRILLIANT PERFORMANCE';
        } else if (accuracy >= 80) {
            message = 'The last note fades. Your hands are shaking, but you did it. You actually did it. The anxiety didn\'t win tonight.';
            document.getElementById('end-title').textContent = 'SOLID PERFORMANCE';
        } else if (accuracy >= 60) {
            message = 'You made it through, somehow. It wasn\'t perfect—far from it. But you showed up. You played. That counts for something.';
            document.getElementById('end-title').textContent = 'YOU SURVIVED';
        } else {
            message = 'The anxiety won tonight. Notes slipped through your fingers like water. But you tried. And sometimes, trying is enough.';
            document.getElementById('end-title').textContent = 'YOU TRIED';
        }

        document.getElementById('ending-message').textContent = message;

        // Switch screens
        document.getElementById('game-screen').classList.remove('active');
        document.getElementById('end-screen').classList.add('active');
    }
}

// Initialize game when page loads
window.addEventListener('DOMContentLoaded', () => {
    const game = new RhythmGame();
});
