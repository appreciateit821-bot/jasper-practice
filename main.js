const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// Game constants
canvas.width = 800;
canvas.height = 500;
const GRAVITY = 0.5;
const GROUND_HEIGHT = canvas.height * 0.15; // Adjusted ground height for images

// Game state
let isGameOver = false;
let isGameWon = false;

// Image URLs
const IMAGE_URLS = {
    player: 'https://image.zdnet.co.kr/2025/04/02/83a8226fa3bf356e6b01d8212864c6f7.jpg',
    princess: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Donald_Trump_official_portrait_%28cropped_2%29.jpg/960px-Donald_Trump_official_portrait_%28cropped_2%29.jpg',
    monster: 'https://pds.joongang.co.kr/news/component/htmlphoto_mmdata/202201/31/4ece236e-1fee-4084-b7fc-40337ab4d318.jpg'
};

const images = {};
let imagesLoaded = 0;
const totalImages = Object.keys(IMAGE_URLS).length;

function loadImage(name, url) {
    images[name] = new Image();
    images[name].src = url;
    images[name].onload = () => {
        imagesLoaded++;
        if (imagesLoaded === totalImages) {
            gameLoop(); // Start game after all images are loaded
        }
    };
    images[name].onerror = () => {
        console.error(`Failed to load image: ${url}`);
        // Potentially handle error or use a fallback
    };
}

// Player
const player = {
    x: 100,
    y: canvas.height - GROUND_HEIGHT - 60, // Adjusted for player image height
    width: 60, // Adjusted for player image
    height: 60, // Adjusted for player image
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
        y: canvas.height - GROUND_HEIGHT - 50, // Adjusted for monster image height
        width: 50, // Adjusted for monster image
        height: 50, // Adjusted for monster image
        speed: 1,
        dx: -1,
        isAlive: true
    }
];

// Princess
const princess = {
    x: canvas.width - 100,
    y: canvas.height - GROUND_HEIGHT - 50, // Adjusted for princess image height
    width: 50, // Adjusted for princess image
    height: 50, // Adjusted for princess image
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
    if (images.player.complete) {
        ctx.drawImage(images.player, player.x, player.y, player.width, player.height);
    } else {
        ctx.fillStyle = 'blue'; // Fallback
        ctx.fillRect(player.x, player.y, player.width, player.height);
    }

    // Draw attack
    if (player.isAttacking) {
        ctx.fillStyle = 'yellow';
        const attackX = player.dx >= 0 ? player.x + player.width : player.x - player.attackBox.width;
        ctx.fillRect(attackX, player.y + player.height / 2 - player.attackBox.height / 2, player.attackBox.width, player.attackBox.height);
    }
}

function drawMonsters() {
    monsters.forEach(monster => {
        if (monster.isAlive) {
            if (images.monster.complete) {
                ctx.drawImage(images.monster, monster.x, monster.y, monster.width, monster.height);
            } else {
                ctx.fillStyle = 'red'; // Fallback
                ctx.fillRect(monster.x, monster.y, monster.width, monster.height);
            }
        }
    });
}

function drawPrincess() {
    if (images.princess.complete) {
        ctx.drawImage(images.princess, princess.x, princess.y, princess.width, princess.height);
    } else {
        ctx.fillStyle = 'pink'; // Fallback
        ctx.fillRect(princess.x, princess.y, princess.width, princess.height);
    }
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
        // Simple patrol AI - adjust patrol range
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

            // Attack box position relative to player facing direction
            const attackX = player.dx >= 0 ? player.x + player.width : player.x - player.attackBox.width;
            const attackY = player.y + player.height / 2 - player.attackBox.height / 2;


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
        drawPlayer();
        drawPrincess();
        showMessage('공주를 구했다!');
        return;
    }

    // 1. Update state
    updatePlayer();
    updateMonsters();
    checkCollisions();

    // 2. Clear canvas (background is handled by CSS now)
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 3. Draw everything
    drawPlayer();
    drawMonsters();
    drawPrincess();

    // 4. Request next frame
    requestAnimationFrame(gameLoop);
}

// Preload all images
for (const name in IMAGE_URLS) {
    loadImage(name, IMAGE_URLS[name]);
}