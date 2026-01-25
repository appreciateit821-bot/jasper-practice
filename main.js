const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// Game constants
canvas.width = 800;
canvas.height = 500;
const GRAVITY = 0.5;
const GROUND_HEIGHT = canvas.height * 0.3;

// Game state
let isGameOver = false;
let isGameWon = false;

// Player
const player = {
    x: 100,
    y: canvas.height - GROUND_HEIGHT - 50,
    width: 40,
    height: 50,
    color: 'blue',
    speed: 5,
    dx: 0,
    dy: 0,
    isJumping: false,
    isAttacking: false,
    attackBox: { width: 50, height: 10 }
};

// Monster
let monsters = [
    {
        x: 500,
        y: canvas.height - GROUND_HEIGHT - 40,
        width: 40,
        height: 40,
        color: 'red',
        speed: 1,
        dx: -1,
        isAlive: true
    }
];

// Princess
const princess = {
    x: canvas.width - 100,
    y: canvas.height - GROUND_HEIGHT - 45,
    width: 30,
    height: 45,
    color: 'pink'
};

// Input Handling
const keys = {
    right: { pressed: false },
    left: { pressed: false }
};

window.addEventListener('keydown', (e) => {
    switch (e.code) {
        case 'ArrowRight': keys.right.pressed = true; break;
        case 'ArrowLeft': keys.left.pressed = true; break;
        case 'Space': if (!player.isJumping) { player.isJumping = true; player.dy = -12; } break;
        case 'KeyX': if (!player.isAttacking) { player.isAttacking = true; setTimeout(() => { player.isAttacking = false; }, 300); } break;
    }
});

window.addEventListener('keyup', (e) => {
    switch (e.code) {
        case 'ArrowRight': keys.right.pressed = false; break;
        case 'ArrowLeft': keys.left.pressed = false; break;
    }
});


// --- Game Logic ---

function drawPlayer() {
    ctx.fillStyle = player.color;
    ctx.fillRect(player.x, player.y, player.width, player.height);

    // Draw attack
    if (player.isAttacking) {
        ctx.fillStyle = 'yellow';
        const attackX = player.dx >= 0 ? player.x + player.width : player.x - player.attackBox.width;
        ctx.fillRect(attackX, player.y + 15, player.attackBox.width, player.attackBox.height);
    }
}

function drawMonsters() {
    monsters.forEach(monster => {
        if (monster.isAlive) {
            ctx.fillStyle = monster.color;
            ctx.fillRect(monster.x, monster.y, monster.width, monster.height);
        }
    });
}

function drawPrincess() {
    ctx.fillStyle = princess.color;
    ctx.fillRect(princess.x, princess.y, princess.width, princess.height);
}

function drawNamsanTower() {
    ctx.fillStyle = '#666';
    // Base
    ctx.fillRect(canvas.width / 2 - 15, canvas.height - GROUND_HEIGHT - 50, 30, 50);
    // Spire
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, canvas.height - GROUND_HEIGHT - 150);
    ctx.lineTo(canvas.width / 2 - 10, canvas.height - GROUND_HEIGHT - 50);
    ctx.lineTo(canvas.width / 2 + 10, canvas.height - GROUND_HEIGHT - 50);
    ctx.closePath();
    ctx.fill();
}

function updatePlayer() {
    // Movement
    player.dx = 0;
    if (keys.right.pressed && player.x < canvas.width - player.width) {
        player.dx = player.speed;
    }
    if (keys.left.pressed && player.x > 0) {
        player.dx = -player.speed;
    }
    player.x += player.dx;

    // Jumping & Gravity
    player.y += player.dy;
    const groundLevel = canvas.height - GROUND_HEIGHT - player.height;
    if (player.y < groundLevel) {
        player.dy += GRAVITY;
    } else {
        player.dy = 0;
        player.isJumping = false;
        player.y = groundLevel;
    }
}

function updateMonsters() {
    monsters.forEach(monster => {
        if (!monster.isAlive) return;
        monster.x += monster.dx * monster.speed;
        // Simple patrol AI
        if (monster.x < 400 || monster.x > 600) {
            monster.dx *= -1;
        }
    });
}

function checkCollisions() {
    // Player attack vs Monster
    if (player.isAttacking) {
        monsters.forEach(monster => {
            if (!monster.isAlive) return;

            const attackX = player.dx >= 0 ? player.x + player.width : player.x - player.attackBox.width;
            const attackY = player.y + 15;

            if (attackX < monster.x + monster.width &&
                attackX + player.attackBox.width > monster.x &&
                attackY < monster.y + monster.height &&
                attackY + player.attackBox.height > monster.y) {
                monster.isAlive = false;
            }
        });
    }

    // Player vs Princess (Win condition)
    if (player.x < princess.x + princess.width &&
        player.x + player.width > princess.x &&
        player.y < princess.y + princess.height &&
        player.y + player.height > princess.y) {
        isGameWon = true;
    }
}

function showMessage(text) {
    ctx.fillStyle = 'white';
    ctx.font = '50px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
}

// --- Main Game Loop ---
function gameLoop() {
    if (isGameWon) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawNamsanTower();
        drawPlayer();
        drawPrincess();
        showMessage('공주를 구했다!');
        return;
    }

    // 1. Update state
    updatePlayer();
    updateMonsters();
    checkCollisions();

    // 2. Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 3. Draw everything
    drawNamsanTower();
    drawPlayer();
    drawMonsters();
    drawPrincess();

    // 4. Request next frame
    requestAnimationFrame(gameLoop);
}

gameLoop();
