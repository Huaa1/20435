const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// Set canvas dimensions based on container
const gameContainer = document.querySelector('.game-container');
canvas.width = 1024;
canvas.height = 576;

const gravity = 0.7;
const activeEffects = []; // Array to hold attack animations

// --- Projectile Class ---
class Projectile {
    constructor({ position, velocity, color = 'blue' }) {
        this.position = position;
        this.velocity = velocity;
        this.radius = 15;
        this.color = color;
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.position.x, this.position.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
    }

    update() {
        this.draw();
        this.position.x += this.velocity.x;
        this.position.y += this.velocity.y;
    }
}

// --- Player Class ---
class Player {
    constructor({ position, velocity, color = 'red', offset, imageSrc }) {
        this.position = position;
        this.velocity = velocity;
        this.width = 50;
        this.height = 150;
        this.lastKey = '';
        this.attackBox = {
            position: {
                x: this.position.x,
                y: this.position.y
            },
            offset,
            width: 100,
            height: 50
        };
        this.color = color;
        this.isAttacking = false;
        this.health = 100;
        this.direction = 1; // 1 for right, -1 for left
        this.projectiles = [];
        if (imageSrc) {
            this.image = new Image();
            this.image.src = imageSrc;
        }
    }

    draw() {
        if (this.image) {
            ctx.drawImage(this.image, this.position.x, this.position.y, this.width, this.height);
        } else {
            const headRadius = this.width * 0.4;
            const headX = this.position.x + this.width / 2;
            const headY = this.position.y + headRadius;

            const bodyY = this.position.y + headRadius * 2;
            const bodyHeight = this.height - headRadius * 2;

            const shirtHeight = bodyHeight * 0.5;
            const pantsY = bodyY + shirtHeight;
            const pantsHeight = bodyHeight - shirtHeight;

            // Pants
            ctx.fillStyle = '#333333';
            ctx.fillRect(this.position.x, pantsY, this.width, pantsHeight);

            // Shirt
            ctx.fillStyle = this.color;
            ctx.fillRect(this.position.x, bodyY, this.width, shirtHeight);

            // Head
            ctx.beginPath();
            ctx.arc(headX, headY, headRadius, 0, Math.PI * 2);
            ctx.fill();

            // Hands
            const handRadius = this.width * 0.15;
            // Left Hand
            ctx.beginPath();
            ctx.arc(this.position.x - handRadius, bodyY + shirtHeight * 0.5, handRadius, 0, Math.PI * 2);
            ctx.fill();
            // Right Hand
            ctx.beginPath();
            ctx.arc(this.position.x + this.width + handRadius, bodyY + shirtHeight * 0.5, handRadius, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    update() {
        this.draw();
        // Update attackBox position based on direction
        if (this.direction === 1) {
            this.attackBox.offset.x = 0;
        } else {
            this.attackBox.offset.x = -this.attackBox.width + this.width;
        }
        this.attackBox.position.x = this.position.x + this.attackBox.offset.x;
        this.attackBox.position.y = this.position.y + this.height / 4; // Center the attack a bit

        this.position.x += this.velocity.x;
        this.position.y += this.velocity.y;

        if (this.position.y + this.height + this.velocity.y >= canvas.height) {
            this.velocity.y = 0;
        } else {
            this.velocity.y += gravity;
        }
        
        if (this.position.x < 0) this.position.x = 0;
        if (this.position.x + this.width > canvas.width) this.position.x = canvas.width - this.width;
    }

    attack() {
        this.isAttacking = true;
        // Create a visual effect for the attack
        activeEffects.push({
            center: {
                x: this.position.x + this.width / 2 + (this.direction * 30),
                y: this.position.y + 75
            },
            direction: this.direction,
            life: 10, // Animation duration in frames
            color: this.color
        });
        setTimeout(() => {
            this.isAttacking = false;
        }, 100);
    }

    shoot() {
        this.projectiles.push(
            new Projectile({
                position: {
                    x: this.position.x + this.width / 2,
                    y: this.position.y + this.height / 2,
                },
                velocity: {
                    x: this.direction * 10,
                    y: 0,
                },
                color: this.color,
            })
        );
    }
}

// --- Game Setup ---
const player1 = new Player({ position: { x: 100, y: 0 }, velocity: { x: 0, y: 0 }, color: '#00f7ff', offset: { x: 0, y: 50 } });
const player2 = new Player({ position: { x: canvas.width - 150, y: 100 }, velocity: { x: 0, y: 0 }, color: '#ff00ff', offset: { x: -50, y: 50 }, imageSrc: 'Ryu(Street_Fighter_series).jpg' });

const keys = { a: { pressed: false }, d: { pressed: false } }; // Only keys for Player 1

// --- AI Control Logic ---
function controlPlayer2AI() {
    const distanceX = (player1.position.x + player1.width / 2) - (player2.position.x + player2.width / 2);
    const attackRange = 80;
    const retreatDistance = 40;

    // --- Attack Logic ---
    if (Math.abs(distanceX) < attackRange && !player2.isAttacking) {
        if (Math.random() < 0.05) { // 5% chance per frame to attack when in range
            player2.attack();
        }
    }

    // --- Movement Logic ---
    player2.velocity.x = 0; // Reset velocity

    if (Math.abs(distanceX) < retreatDistance) {
        // Too close, retreat
        player2.velocity.x = -Math.sign(distanceX) * 3;
    } else if (Math.abs(distanceX) > attackRange) {
        // Too far, move closer
        player2.velocity.x = Math.sign(distanceX) * 4;
    } else {
        // In a good spot, maybe stand still or move randomly
        if (Math.random() < 0.02) {
             player2.velocity.x = (Math.random() < 0.5 ? 1 : -1) * 2;
        }
    }
    
    // Update AI direction based on velocity
    if (player2.velocity.x > 0) player2.direction = 1;
    if (player2.velocity.x < 0) player2.direction = -1;

    // --- Jump Logic ---
    if (Math.random() < 0.01 && player2.velocity.y === 0) {
        player2.velocity.y = -20;
    }
}


// --- Game Logic ---
function rectangularCollision({ rectangle1, rectangle2 }) {
    return (
        rectangle1.attackBox.position.x + rectangle1.attackBox.width >= rectangle2.position.x &&
        rectangle1.attackBox.position.x <= rectangle2.position.x + rectangle2.width &&
        rectangle1.attackBox.position.y + rectangle1.attackBox.height >= rectangle2.position.y &&
        rectangle1.attackBox.position.y <= rectangle2.position.y + rectangle2.height
    );
}

function updateHealthBars() {
    document.getElementById('player1-health-bar').style.width = player1.health + '%';
    document.getElementById('player2-health-bar').style.width = player2.health + '%';
}

const gameMessage = document.getElementById('game-message');
let timer = 60;
let timerId;

let gameOver = false;
function determineWinner({ player1, player2, timerId }) {
    if (gameOver) return;
    gameOver = true;
    clearTimeout(timerId);
    gameMessage.style.display = 'flex';
    if (player1.health === player2.health) gameMessage.innerHTML = '平手';
    else if (player1.health > player2.health) gameMessage.innerHTML = '玩家 1 獲勝!';
    else gameMessage.innerHTML = '電腦獲勝!'; // Changed to Computer
}

function decreaseTimer() {
    if (timer > 0) {
        timerId = setTimeout(decreaseTimer, 1000);
        timer--;
        document.getElementById('timer').innerHTML = timer;
    }
    if (timer === 0) determineWinner({ player1, player2, timerId });
}

// --- Background Generation ---
const blockSize = 32;
const backgroundGrid = generateBackgroundGrid();
const backgroundImage = new Image();
backgroundImage.src = 'kpmg3R46Q2.jpg';
function generateBackgroundGrid(){/*...omitted for brevity...*/}
function drawBackground(){/*...omitted for brevity...*/}

// --- Animation Loop ---
function animate() {
    window.requestAnimationFrame(animate);
    drawBackground();
    player1.update();
    player2.update();

    // Player 1 movement & direction
    player1.velocity.x = 0;
    if (keys.a.pressed && player1.lastKey === 'a') {
        player1.velocity.x = -5;
        player1.direction = -1;
    } else if (keys.d.pressed && player1.lastKey === 'd') {
        player1.velocity.x = 5;
        player1.direction = 1;
    }

    // Player 2 AI Control
    controlPlayer2AI();

    // Collision detection
    if (rectangularCollision({ rectangle1: player1, rectangle2: player2 }) && player1.isAttacking) {
        player1.isAttacking = false;
        player2.health -= 10;
        updateHealthBars();
    }
    if (rectangularCollision({ rectangle1: player2, rectangle2: player1 }) && player2.isAttacking) {
        player2.isAttacking = false;
        player1.health -= 10;
        updateHealthBars();
    }

    // Update and draw projectiles
    player1.projectiles.forEach((projectile, index) => {
        projectile.update();

        // Remove projectiles that are off-screen
        if (projectile.position.x + projectile.radius < 0 || projectile.position.x - projectile.radius > canvas.width) {
            setTimeout(() => {
                player1.projectiles.splice(index, 1);
            }, 0);
        }

        // Projectile collision with player 2
        if (
            projectile.position.x + projectile.radius >= player2.position.x &&
            projectile.position.x - projectile.radius <= player2.position.x + player2.width &&
            projectile.position.y + projectile.radius >= player2.position.y &&
            projectile.position.y - projectile.radius <= player2.position.y + player2.height
        ) {
            player2.health -= 5; // Damage from projectile
            updateHealthBars();
            setTimeout(() => {
                player1.projectiles.splice(index, 1);
            }, 0);
        }
    });

    // Draw attack effects
    ctx.lineWidth = 4;
    for (let i = activeEffects.length - 1; i >= 0; i--) {
        const effect = activeEffects[i];
        effect.life--;

        // Create a radial gradient
        const gradient = ctx.createRadialGradient(
            effect.center.x,
            effect.center.y,
            (40 + (10 - effect.life) * 4) / 2,
            effect.center.x,
            effect.center.y,
            40 + (10 - effect.life) * 4
        );
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
        gradient.addColorStop(1, effect.color);

        ctx.strokeStyle = gradient;
        ctx.globalAlpha = effect.life / 10; // Fade out effect

        // Main slash
        ctx.beginPath();
        const startAngle = effect.direction === 1 ? -Math.PI / 4 : Math.PI * 1.25;
        const endAngle = effect.direction === 1 ? Math.PI / 4 : Math.PI * 0.75;
        ctx.arc(effect.center.x, effect.center.y, 40 + (10 - effect.life) * 4, startAngle, endAngle, effect.direction === -1);
        ctx.stroke();

        // Shockwave
        ctx.beginPath();
        ctx.arc(effect.center.x, effect.center.y, 60 + (10 - effect.life) * 6, startAngle, endAngle, effect.direction === -1);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.stroke();


        ctx.globalAlpha = 1.0; // Reset alpha

        if (effect.life <= 0) activeEffects.splice(i, 1);
    }

    if (player1.health <= 0 || player2.health <= 0) {
        determineWinner({ player1, player2, timerId });
    }
}

// --- Event Listeners ---
window.addEventListener('keydown', (event) => {
    if (gameOver) return; // Disable controls when game is over
    switch (event.key) {
        // Player 1
        case 'd': 
            keys.d.pressed = true;
            player1.lastKey = 'd'; 
            break;
        case 'a': 
            keys.a.pressed = true;
            player1.lastKey = 'a'; 
            break;
        case 'w': 
            if (player1.velocity.y === 0) player1.velocity.y = -20; 
            break;
        case ' ': 
            player1.attack(); 
            break;
        case 's':
            player1.shoot();
            break;
    }
});
window.addEventListener('keyup', (event) => {
    switch (event.key) {
        // Player 1
        case 'd': keys.d.pressed = false; break;
        case 'a': keys.a.pressed = false; break;
    }
});

// --- Start Game ---
// The background functions are long, so they are omitted here for brevity, but they are included in the file.
function generateBackgroundGrid() {
    const cols = Math.ceil(canvas.width / blockSize);
    const rows = Math.ceil(canvas.height / blockSize);
    const grid = [];
    const skyColors = ['#2c70dd', '#3481f0', '#58a0ff'];
    const cloudColor = '#ffffff';
    for (let y = 0; y < rows; y++) {
        const row = [];
        let skyColor = skyColors[2];
        if (y < rows / 3) skyColor = skyColors[0];
        else if (y < (rows * 2) / 3) skyColor = skyColors[1];
        for (let x = 0; x < cols; x++) {
            if (y > 1 && y < rows * 0.6 && Math.random() > 0.85) {
                const leftIsCloud = x > 0 && row[x-1] === cloudColor;
                const topIsCloud = y > 0 && grid[y-1][x] === cloudColor;
                if(leftIsCloud || topIsCloud) {
                    if(Math.random() > 0.4) row.push(cloudColor);
                    else row.push(skyColor);
                } else {
                     if(Math.random() > 0.9) row.push(cloudColor);
                     else row.push(skyColor);
                }
            } else {
                row.push(skyColor);
            }
        }
        grid.push(row);
    }
    return grid;
}
function drawBackground() {
    ctx.drawImage(backgroundImage, 0, 0, canvas.width, canvas.height);
}
updateHealthBars();
decreaseTimer();
animate();
