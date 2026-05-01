// ============================================================
// MAIN - Game loop, state machine, initialization
// ============================================================
Game.state = {
    current: 'MENU',
    players: [],
    enemies: [],
    projectiles: [],
    winTimer: 0,
    loseTimer: 0
};

Game.init = function() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.canvas.width = Game.WIDTH;
    this.canvas.height = Game.HEIGHT;
    this.ctx.imageSmoothingEnabled = false;

    this.resize();
    window.addEventListener('resize', function() { Game.resize(); });

    // Init input with canvas reference (for mouse tracking)
    Game.input.init(this.canvas);

    this.lastTime = performance.now();
    this.accumulator = 0;
    this.tickRate = 1000 / 60;
    requestAnimationFrame(function(t) { Game.loop(t); });
};

Game.resize = function() {
    var w = window.innerWidth;
    var h = window.innerHeight;
    var scaleX = w / Game.WIDTH;
    var scaleY = h / Game.HEIGHT;
    var scale = Math.min(scaleX, scaleY);
    // Use integer scale if close to one, otherwise allow fractional for better fill
    if (scale >= 1 && scale < 1.2) scale = 1;
    else if (scale >= 2 && scale < 2.3) scale = 2;
    else if (scale >= 3 && scale < 3.3) scale = 3;

    this.canvas.style.width = Math.floor(Game.WIDTH * scale) + 'px';
    this.canvas.style.height = Math.floor(Game.HEIGHT * scale) + 'px';
};

Game.startLevel = function() {
    Game.levels.load(Game.levelData.tsai);

    Game.state.players = [];
    Game.state.projectiles = [];
    Game.state.enemies = [];
    Game.state.winTimer = 0;
    Game.state.loseTimer = 0;

    // Single player
    var spawn = Game.levels.playerSpawns[0] || { x: 48, y: 256 };
    var charDef = Game.characters[Game.ui.selectedChar];
    Game.state.players.push(new Game.Player(charDef, spawn.x, spawn.y));

    // Spawn enemies
    var enemySpawns = Game.levels.enemies;
    var T = Game.TILE;
    var types = Game.levels.current.enemyTypes;

    for (var i = 0; i < enemySpawns.length; i++) {
        var sp = enemySpawns[i];
        var type = types[i % types.length];
        Game.state.enemies.push(new Game.Enemy(type, sp.x * T, sp.y * T));
    }

    // Position camera at player
    Game.camera.x = spawn.x - Game.WIDTH / 2;
    Game.camera.y = spawn.y - Game.HEIGHT / 2;

    Game.particles.clear();
};

Game.loop = function(time) {
    var dt = time - Game.lastTime;
    Game.lastTime = time;
    Game.accumulator += dt;

    // Cap accumulator to prevent spiral of death
    if (Game.accumulator > Game.tickRate * 4) {
        Game.accumulator = Game.tickRate * 4;
    }

    // Poll input BEFORE game update so justPressed is fresh
    Game.input.update();

    // Run full timestep loop; clear single-fire inputs after first tick
    var ticked = false;
    while (Game.accumulator >= Game.tickRate) {
        Game.update();
        Game.accumulator -= Game.tickRate;
        if (!ticked) {
            Game.input.consumePressed();
            ticked = true;
        }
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
            if (Game.input.wasPressed('enter') || Game.input.wasPressed('escape') || Game.input.wasPressed('space')) {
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
            for (var i = 0; i < st.players.length; i++) st.players[i].update();
            for (var i = 0; i < st.enemies.length; i++) st.enemies[i].update();

            Game.engine.updateProjectiles();
            Game.engine.checkPlayerEnemyCollision();
            Game.particles.update();
            Game.utils.updateShake();
            Game.camera.follow(st.players);

            if (Game.engine.checkWinCondition()) {
                st.winTimer++;
                if (st.winTimer > 60) st.current = 'WIN';
            }
            if (Game.engine.checkLoseCondition()) {
                st.loseTimer++;
                if (st.loseTimer > 60) st.current = 'LOSE';
            }

            if (Game.input.wasPressed('escape')) st.current = 'MENU';
            break;

        case 'WIN':
            if (Game.input.wasPressed('enter') || Game.input.wasPressed('space')) st.current = 'MENU';
            break;

        case 'LOSE':
            if (Game.input.wasPressed('enter') || Game.input.wasPressed('space')) {
                Game.startLevel();
                st.current = 'PLAY';
            }
            if (Game.input.wasPressed('escape')) st.current = 'MENU';
            break;
    }
};

Game.draw = function() {
    var ctx = Game.ctx;
    var st = Game.state;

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

            Game.engine.drawBackground(ctx, cam);
            Game.levels.draw(ctx, cam);

            for (var i = 0; i < st.enemies.length; i++) st.enemies[i].draw(ctx, cam);
            for (var i = 0; i < st.players.length; i++) st.players[i].draw(ctx, cam);
            for (var i = 0; i < st.projectiles.length; i++) st.projectiles[i].draw(ctx, cam);

            Game.particles.draw(ctx, cam);
            Game.ui.drawHUD(ctx);

            if (st.current === 'WIN') Game.ui.drawWin(ctx);
            else if (st.current === 'LOSE') Game.ui.drawLose(ctx);
            break;
    }
};

window.addEventListener('load', function() {
    Game.init();
});
