// ============================================================
// LEVELS - Tile types, rendering, and level data
// ============================================================

Game.TILES = {
    EMPTY: 0,
    GROUND: 1,
    BRICK: 2,
    PLATFORM: 3,
    TABLE: 4,
    METAL: 5,
    SPAWN: 6,
    PLAYER: 7,
    FLAG: 8,
    WOOD: 9
};

Game.tileColors = {
    1: '#5a4a3a',
    2: '#8b7355',
    3: '#6b5b4b',
    4: '#a08060',
    5: '#778899',
    8: '#ff4444',
    9: '#8B6B4A'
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
               t === Game.TILES.METAL || t === Game.TILES.TABLE || t === Game.TILES.WOOD;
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
                    ctx.fillStyle = '#ddd';
                    ctx.fillRect(sx + 7, sy, 2, T);
                    ctx.fillStyle = '#f44';
                    ctx.fillRect(sx + 9, sy + 1, 7, 5);
                    ctx.fillStyle = '#fff';
                    ctx.fillRect(sx + 10, sy + 2, 1, 3);
                    ctx.fillRect(sx + 14, sy + 2, 1, 3);
                    ctx.fillRect(sx + 11, sy + 3, 3, 1);
                    continue;
                }

                ctx.fillStyle = Game.tileColors[t] || '#888';
                ctx.fillRect(sx, sy, T, T);

                if (t === Game.TILES.BRICK) {
                    ctx.fillStyle = 'rgba(0,0,0,0.15)';
                    ctx.fillRect(sx, sy + T / 2, T, 1);
                    ctx.fillRect(sx + T / 2, sy, 1, T / 2);
                    ctx.fillRect(sx + T / 4, sy + T / 2, 1, T / 2);
                } else if (t === Game.TILES.GROUND) {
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
                } else if (t === Game.TILES.WOOD) {
                    ctx.fillStyle = 'rgba(0,0,0,0.08)';
                    ctx.fillRect(sx + 3, sy, 1, T);
                    ctx.fillRect(sx + 8, sy, 1, T);
                    ctx.fillRect(sx + 13, sy, 1, T);
                    if (!this.isSolid(x, y - 1)) {
                        ctx.fillStyle = 'rgba(255,200,100,0.15)';
                        ctx.fillRect(sx, sy, T, 2);
                    }
                } else if (t === Game.TILES.TABLE) {
                    ctx.fillStyle = 'rgba(0,0,0,0.2)';
                    ctx.fillRect(sx + 2, sy, T - 4, 2);
                    ctx.fillRect(sx + 6, sy + 2, 2, T - 2);
                }
            }
        }
    }
};

// ============================================================
// LEVEL BUILDER - Tsai Field House
// ============================================================
Game.buildTsaiLevel = function() {
    var W = 100, H = 22;
    var map = [];
    for (var y = 0; y < H; y++) {
        map[y] = [];
        for (var x = 0; x < W; x++) map[y][x] = 0;
    }

    function fill(x1, y1, x2, y2, tile) {
        for (var y = y1; y <= y2; y++)
            for (var x = x1; x <= x2; x++)
                if (x >= 0 && x < W && y >= 0 && y < H) map[y][x] = tile;
    }
    function set(x, y, tile) {
        if (x >= 0 && x < W && y >= 0 && y < H) map[y][x] = tile;
    }

    // === GROUND (rows 18-21) ===
    fill(0, 18, W - 1, H - 1, 1);

    // === PLAYER SPAWN ===
    set(3, 16, 7);

    // === OUTDOOR SECTION (x 0-17) ===
    // Trees (brick trunks + canopy)
    fill(6, 14, 7, 17, 2);    // tree trunk
    fill(4, 11, 9, 13, 2);    // canopy
    fill(14, 15, 15, 17, 2);  // small tree trunk
    fill(12, 13, 17, 14, 2);  // canopy

    // Outdoor enemy
    set(10, 17, 6);

    // === HARKNESS COURTYARD (x 18-28) ===
    // Oval courtyard with metal pillars (representing the pergola columns)
    fill(19, 13, 19, 17, 5);  // pillar
    fill(23, 13, 23, 17, 5);  // pillar
    fill(27, 13, 27, 17, 5);  // pillar
    // Wooden pergola canopy overhead
    fill(18, 12, 28, 12, 3);  // platform overhang

    // Courtyard enemy
    set(22, 17, 6);

    // === BUILDING ENTRY (x 29-34) ===
    // Building walls (metal frame) - curved roofline
    fill(29, 4, 29, 17, 5);   // left wall of building
    fill(29, 4, 98, 4, 5);    // roof line across entire building
    fill(98, 4, 98, 17, 5);   // right wall of building

    // Entry door gap
    fill(29, 15, 29, 17, 0);  // door opening

    // Lobby wood floor accent
    fill(30, 17, 34, 17, 9);  // wooden floor section
    // Glass entrance panels (breakable)
    fill(30, 5, 31, 7, 2);

    // === DINING HALL (x 35-60) ===
    // Clerestory windows (breakable brick letting in "light")
    fill(36, 5, 38, 5, 2);
    fill(47, 5, 49, 5, 2);
    fill(57, 5, 59, 5, 2);

    // Dining tables
    fill(37, 16, 39, 16, 4);
    fill(44, 16, 46, 16, 4);
    fill(51, 16, 53, 16, 4);
    fill(57, 16, 59, 16, 4);

    // Food station counters
    set(36, 15, 4);
    set(43, 15, 4);
    set(50, 15, 4);
    set(56, 15, 4);

    // Mezzanine level (platforms - upper dining area for freshmen)
    fill(36, 11, 45, 11, 3);
    fill(49, 11, 59, 11, 3);
    // Mezzanine support pillars
    fill(36, 12, 36, 17, 9);  // wood pillar
    fill(45, 12, 45, 17, 9);  // wood pillar
    fill(49, 12, 49, 17, 9);  // wood pillar
    fill(59, 12, 59, 17, 9);  // wood pillar

    // Upper platforms (above mezzanine - for parkour)
    fill(39, 8, 42, 8, 3);
    fill(53, 8, 56, 8, 3);

    // Dining hall enemies
    set(41, 17, 6);   // staff on ground
    set(48, 17, 6);   // lunch lady on ground
    set(55, 17, 6);   // staff on ground
    set(38, 10, 6);   // hall monitor on mezzanine
    set(54, 10, 6);   // staff on mezzanine
    set(40, 7, 6);    // enemy on upper platform

    // === BRIDGE / CONNECTION (x 61-71) ===
    // Glass bridge (elevated walkway connecting dining to arena)
    fill(61, 12, 71, 12, 3);  // bridge platform
    // Glass walls (breakable)
    fill(61, 9, 61, 11, 2);   // left glass wall
    fill(71, 9, 71, 11, 2);   // right glass wall
    // Bridge roof connection
    fill(61, 8, 71, 8, 5);    // metal roof beam

    // Below bridge - open for ground-level play
    // Enemy on bridge
    set(66, 11, 6);
    // Enemy below bridge
    set(65, 17, 6);

    // === FIELD HOUSE ARENA (x 72-96) ===
    // Large vaulted interior - wide open space
    // Spectator platforms (upper level)
    fill(74, 9, 78, 9, 3);
    fill(84, 9, 88, 9, 3);
    fill(92, 9, 96, 9, 3);

    // Mid-level platforms
    fill(76, 13, 80, 13, 3);
    fill(86, 13, 90, 13, 3);

    // Lower platforms near ground
    fill(79, 16, 83, 16, 3);

    // Destructible divider walls (for parkour)
    fill(81, 9, 81, 12, 2);
    fill(91, 9, 91, 12, 2);

    // Arena enemies
    set(76, 8, 6);   // on upper platform
    set(87, 8, 6);   // on upper platform
    set(78, 12, 6);  // on mid platform
    set(88, 12, 6);  // on mid platform
    set(83, 17, 6);  // ground level
    set(93, 17, 6);  // ground level

    // === LIBERATION FLAG ===
    set(96, 17, 8);

    return {
        name: 'Tsai Field House',
        subtitle: 'Liberate the dining hall!',
        width: W,
        height: H,
        bgColor: '#1a1a2e',
        skyColor: '#2d3a4a',
        map: map,
        enemyTypes: ['staff', 'lunchLady', 'hallMonitor']
    };
};

Game.levelData = {
    tsai: Game.buildTsaiLevel()
};
