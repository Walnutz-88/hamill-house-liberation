// ============================================================
// MAIN - Game loop, state machine, initialization
// ============================================================
Game.state = {
    current: 'MENU', // MENU, HOWTO, SELECT, PLAY, WIN, LOSE
    players: [],
    enemies: [],
    projectiles: [],
    winTimer: 0,
    loseTimer: 0
};

Game.init = function() {
    // Setup canvas
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.canvas.width = Game.WIDTH;
    this.canvas.height = Game.HEIGHT;
    this.ctx.imageSmoothingEnabled = false;

    // Handle window resize
    this.resize();
    window.addEventListener('resize', function() { Game.resize(); });

    // Init input
    Game.input.init();

    // Start loop
    this.lastTime = performance.now();
    this.accumulator = 0;
    this.tickRate = 1000 / 60; // 60fps
    requestAnimationFrame(function(t) { Game.loop(t); });
};

Game.resize = function() {
    var container = document.getElementById('gameContainer');
    var w = window.innerWidth;
    var h = window.innerHeight;

    // Scale canvas to fit window while maintaining aspect ratio
    var scaleX = w / Game.WIDTH;
    var scaleY = h / Game.HEIGHT;
    var scale = Math.floor(Math.min(scaleX, scaleY));
    if (scale < 1) scale = 1;

    this.canvas.style.width = (Game.WIDTH * scale) + 'px';
    this.canvas.style.height = (Game.HEIGHT * scale) + 'px';
};

Game.startLevel = function() {
    // Load level
    Game.levels.load(Game.levelData.tsai);

    // Create players
    Game.state.players = [];
    Game.state.projectiles = [];
    Game.state.enemies = [];
    Game.state.winTimer = 0;
    Game.state.loseTimer = 0;

    var spawns = Game.levels.playerSpawns;
    for (var i = 0; i < Game.ui.playerCount; i++) {
        var charIdx = Game.ui.selectedChar[i];
        var spawn = spawns[i] || spawns[0];
        var player = new Game.Player(
            Game.characters[charIdx],
            i,
            spawn.x, spawn.y
        );
        Game.state.players.push(player);
    }

    // Spawn enemies
    var enemySpawns = Game.levels.enemies;
    var T = Game.TILE;
    var scale = Game.ui.playerCount === 2 ? 1.5 : 1;

    for (var i = 0; i < enemySpawns.length; i++) {
        var sp = enemySpawns[i];
        // Pick random enemy type from level's available types
        var types = Game.levels.current.enemyTypes;
        var type = types[i % types.length];

        var enemy = new Game.Enemy(type, sp.x * T, sp.y * T);

        // Scale enemy stats for multiplayer
        if (scale > 1) {
            enemy.hp = Math.floor(enemy.hp * scale);
            enemy.maxHp = enemy.hp;
        }

        Game.state.enemies.push(enemy);
    }

    // Reset camera
    if (spawns.length > 0) {
        Game.camera.x = spawns[0].x - Game.WIDTH / 2;
        Game.camera.y = spawns[0].y - Game.HEIGHT / 2;
    }

    // Reset particles
    Game.particles.clear();
};

Game.loop = function(time) {
    var dt = time - Game.lastTime;
    Game.lastTime = time;
    Game.accumulator += dt;

    // Fixed timestep updates
    while (Game.accumulator >= Game.tickRate) {
        Game.update();
        Game.input.update();
        Game.accumulator -= Game.tickRate;
    }

    Game.draw();
    requestAnimationFrame(function(t) { Game.loop(t); });
};

Game.update = function() {
    var st = Game.state;

    switch (st.current) {
        case 'MENU':
            var result = Game.ui.updateMenu();
            if (result !== 'MENU') st.current = result;
            break;

        case 'HOWTO':
            if (Game.input.wasPressed('enter') || Game.input.wasPressed('escape') || Game.input.wasPressed(' ')) {
                st.current = 'MENU';
            }
            break;

        case 'SELECT':
            var result = Game.ui.updateCharacterSelect();
            if (result === 'PLAY') {
                Game.startLevel();
                st.current = 'PLAY';
            } else if (result === 'MENU') {
                st.current = 'MENU';
            }
            break;

        case 'PLAY':
            // Update all entities
            for (var i = 0; i < st.players.length; i++) {
                st.players[i].update();
            }
            for (var i = 0; i < st.enemies.length; i++) {
                st.enemies[i].update();
            }

            Game.engine.updateProjectiles();
            Game.engine.checkPlayerEnemyCollision();
            Game.particles.update();
            Game.utils.updateShake();
            Game.camera.follow(st.players);

            // Check win/lose
            if (Game.engine.checkWinCondition()) {
                st.winTimer++;
                if (st.winTimer > 60) {
                    st.current = 'WIN';
                }
            }
            if (Game.engine.checkLoseCondition()) {
                st.loseTimer++;
                if (st.loseTimer > 60) {
                    st.current = 'LOSE';
                }
            }

            // Pause
            if (Game.input.wasPressed('escape')) {
                st.current = 'MENU';
            }
            break;

        case 'WIN':
            if (Game.input.wasPressed('enter') || Game.input.wasPressed(' ')) {
                st.current = 'MENU';
            }
            break;

        case 'LOSE':
            if (Game.input.wasPressed('enter') || Game.input.wasPressed(' ')) {
                // Retry
                Game.startLevel();
                st.current = 'PLAY';
            }
            if (Game.input.wasPressed('escape')) {
                st.current = 'MENU';
            }
            break;
    }
};

Game.draw = function() {
    var ctx = Game.ctx;
    var st = Game.state;

    // Clear
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, Game.WIDTH, Game.HEIGHT);

    switch (st.current) {
        case 'MENU':
            Game.ui.drawMenu(ctx);
            break;

        case 'HOWTO':
            Game.ui.drawHowTo(ctx);
            break;

        case 'SELECT':
            Game.ui.drawCharacterSelect(ctx);
            break;

        case 'PLAY':
        case 'WIN':
        case 'LOSE':
            var cam = Game.camera.getShaken();

            // Background
            Game.engine.drawBackground(ctx, cam);

            // Level
            Game.levels.draw(ctx, cam);

            // Enemies
            for (var i = 0; i < st.enemies.length; i++) {
                st.enemies[i].draw(ctx, cam);
            }

            // Players
            for (var i = 0; i < st.players.length; i++) {
                st.players[i].draw(ctx, cam);
            }

            // Projectiles
            for (var i = 0; i < st.projectiles.length; i++) {
                st.projectiles[i].draw(ctx, cam);
            }

            // Particles
            Game.particles.draw(ctx, cam);

            // HUD
            Game.ui.drawHUD(ctx);

            // Overlay for win/lose
            if (st.current === 'WIN') {
                Game.ui.drawWin(ctx);
            } else if (st.current === 'LOSE') {
                Game.ui.drawLose(ctx);
            }
            break;
    }
};

// Start when page loads
window.addEventListener('load', function() {
    Game.init();
});
