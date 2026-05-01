// ============================================================
// LEVELS - Level data, tile management, destructible terrain
// ============================================================

// Tile types
Game.TILES = {
    EMPTY: 0,
    GROUND: 1,
    BRICK: 2,      // destructible
    PLATFORM: 3,
    TABLE: 4,       // destructible, shorter
    METAL: 5,       // indestructible
    SPAWN: 6,       // enemy spawn (invisible)
    PLAYER: 7,      // player start
    FLAG: 8         // level end / liberation point
};

Game.tileColors = {
    1: '#5a4a3a',  // ground - dark brown
    2: '#8b7355',  // brick - lighter brown
    3: '#6b5b4b',  // platform
    4: '#a08060',  // table
    5: '#778899',  // metal - slate
    8: '#ff4444'   // flag
};

Game.levels = {
    current: null,
    tiles: [],
    width: 0,
    height: 0,
    enemies: [],
    playerSpawns: [],
    flagPos: null,

    load: function(levelData) {
        this.tiles = [];
        this.enemies = [];
        this.playerSpawns = [];
        this.flagPos = null;
        this.width = levelData.width;
        this.height = levelData.height;
        this.current = levelData;

        // Parse tile map
        for (var y = 0; y < levelData.height; y++) {
            this.tiles[y] = [];
            for (var x = 0; x < levelData.width; x++) {
                var tile = levelData.map[y][x];
                this.tiles[y][x] = tile;

                if (tile === Game.TILES.SPAWN) {
                    this.enemies.push({ x: x, y: y });
                    this.tiles[y][x] = Game.TILES.EMPTY;
                } else if (tile === Game.TILES.PLAYER) {
                    this.playerSpawns.push({ x: x * Game.TILE, y: y * Game.TILE });
                    this.tiles[y][x] = Game.TILES.EMPTY;
                } else if (tile === Game.TILES.FLAG) {
                    this.flagPos = { x: x * Game.TILE, y: y * Game.TILE };
                }
            }
        }
    },

    getTile: function(tx, ty) {
        if (tx < 0 || tx >= this.width || ty < 0 || ty >= this.height) return Game.TILES.GROUND;
        return this.tiles[ty][tx];
    },

    isSolid: function(tx, ty) {
        var t = this.getTile(tx, ty);
        return t === Game.TILES.GROUND || t === Game.TILES.BRICK ||
               t === Game.TILES.METAL || t === Game.TILES.TABLE;
    },

    isPlatform: function(tx, ty) {
        return this.getTile(tx, ty) === Game.TILES.PLATFORM;
    },

    destroy: function(tx, ty) {
        var t = this.getTile(tx, ty);
        if (t === Game.TILES.BRICK || t === Game.TILES.TABLE) {
            this.tiles[ty][tx] = Game.TILES.EMPTY;
            Game.particles.debris(
                tx * Game.TILE + Game.TILE / 2,
                ty * Game.TILE + Game.TILE / 2,
                Game.tileColors[t]
            );
            return true;
        }
        return false;
    },

    draw: function(ctx, cam) {
        var T = Game.TILE;
        // Only draw tiles visible on screen
        var startX = Math.max(0, Math.floor(cam.x / T));
        var startY = Math.max(0, Math.floor(cam.y / T));
        var endX = Math.min(this.width, Math.ceil((cam.x + Game.WIDTH) / T) + 1);
        var endY = Math.min(this.height, Math.ceil((cam.y + Game.HEIGHT) / T) + 1);

        for (var y = startY; y < endY; y++) {
            for (var x = startX; x < endX; x++) {
                var t = this.tiles[y][x];
                if (t === Game.TILES.EMPTY) continue;

                var sx = x * T - cam.x;
                var sy = y * T - cam.y;

                if (t === Game.TILES.FLAG) {
                    // Draw flag
                    ctx.fillStyle = '#ddd';
                    ctx.fillRect(sx + 7, sy, 2, T);
                    ctx.fillStyle = '#f44';
                    ctx.fillRect(sx + 9, sy + 1, 7, 5);
                    // "H" for Hamill
                    ctx.fillStyle = '#fff';
                    ctx.fillRect(sx + 10, sy + 2, 1, 3);
                    ctx.fillRect(sx + 14, sy + 2, 1, 3);
                    ctx.fillRect(sx + 11, sy + 3, 3, 1);
                    continue;
                }

                ctx.fillStyle = Game.tileColors[t] || '#888';
                ctx.fillRect(sx, sy, T, T);

                // Add detail lines for visual texture
                if (t === Game.TILES.BRICK) {
                    ctx.fillStyle = 'rgba(0,0,0,0.15)';
                    ctx.fillRect(sx, sy + T / 2, T, 1);
                    ctx.fillRect(sx + T / 2, sy, 1, T / 2);
                    ctx.fillRect(sx + T / 4, sy + T / 2, 1, T / 2);
                } else if (t === Game.TILES.GROUND) {
                    // Top edge grass
                    if (!this.isSolid(x, y - 1)) {
                        ctx.fillStyle = '#4a7a3a';
                        ctx.fillRect(sx, sy, T, 3);
                    }
                } else if (t === Game.TILES.METAL) {
                    ctx.fillStyle = 'rgba(255,255,255,0.1)';
                    ctx.fillRect(sx + 1, sy + 1, T - 2, 2);
                } else if (t === Game.TILES.PLATFORM) {
                    ctx.fillStyle = 'rgba(0,0,0,0.2)';
                    ctx.fillRect(sx, sy + T - 2, T, 2);
                }
            }
        }
    }
};

// ============================================================
// LEVEL 1: TSAI DINING HALL
// ============================================================
// Legend: 0=empty, 1=ground, 2=brick, 3=platform, 4=table, 5=metal, 6=enemy spawn, 7=player start, 8=flag
Game.levelData = {
    tsai: {
        name: 'Tsai Dining Hall',
        subtitle: 'Liberate the lunch line!',
        width: 60,
        height: 17,
        bgColor: '#1a1a2e',
        skyColor: '#2d3a4a',
        map: [
            [0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 5,5,5,5,5,5,5,5,5,5, 5,5,5,5,5,5,5,5,5,5, 5,5,5,5,5,5,5,5,5,5, 5,5,5,5,5,5,5,5,0,0],
            [0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 5,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,5,0,0],
            [0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 5,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,6,0,0,0, 0,0,0,0,0,0,0,5,0,0],
            [0,0,0,0,0,0,0,0,0,0, 0,0,0,0,6,0,0,0,0,0, 5,0,0,0,0,0,0,0,0,0, 0,0,0,3,3,3,3,0,0,0, 0,0,0,3,3,3,3,3,0,0, 0,0,0,0,0,6,0,5,0,0],
            [0,0,0,0,0,0,0,0,0,0, 0,0,3,3,3,3,0,0,0,0, 5,0,0,0,0,6,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 2,2,0,0,3,3,3,5,0,0],
            [0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 5,0,0,2,2,2,2,0,0,0, 0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,5,0,0],
            [7,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 5,0,0,0,0,0,0,0,0,0, 6,0,0,0,0,6,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,5,0,0],
            [7,0,0,0,0,6,0,0,0,0, 0,0,0,0,0,0,0,0,0,2, 5,0,0,0,0,0,0,0,3,3, 3,3,3,0,0,3,3,3,3,0, 0,0,0,0,6,0,0,0,0,0, 0,0,6,0,0,0,8,5,0,0],
            [0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,2,2, 5,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 0,3,3,3,3,0,0,0,0,0, 0,0,0,0,0,0,0,5,0,0],
            [0,0,0,0,0,0,0,0,0,0, 0,0,4,0,0,4,0,2,2,2, 5,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,4,0,0, 4,0,0,0,0,4,0,5,0,0],
            [1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,1,1, 5,5,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,5,0,0],
            [1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,0,0],
            [1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,0,0],
            [1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,0,0],
            [1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,1,1, 1,1,1,1,1,1,1,1,0,0]
        ],
        // Enemy definitions for this level
        enemyTypes: ['staff', 'lunchLady', 'hallMonitor']
    }
};
