// ============================================================
// UI - Menus, character select, HUD
// ============================================================
Game.ui = {
    selectedChar: [0, 1],  // character index for each player
    playerCount: 1,
    menuSelection: 0,      // 0=solo, 1=2player, 2=how to play

    drawMenu: function(ctx) {
        ctx.fillStyle = '#0a0a1a';
        ctx.fillRect(0, 0, Game.WIDTH, Game.HEIGHT);

        // Title
        ctx.fillStyle = '#f44';
        ctx.font = 'bold 24px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('HAMILL HOUSE', Game.WIDTH / 2, 60);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 16px monospace';
        ctx.fillText('LIBERATION', Game.WIDTH / 2, 82);

        // Subtitle
        ctx.fillStyle = '#888';
        ctx.font = '8px monospace';
        ctx.fillText('A Lawrenceville Campus Adventure', Game.WIDTH / 2, 100);

        // Menu options
        var options = ['SOLO MISSION', '2-PLAYER CO-OP', 'HOW TO PLAY'];
        for (var i = 0; i < options.length; i++) {
            var y = 140 + i * 28;
            if (i === this.menuSelection) {
                ctx.fillStyle = '#f44';
                ctx.fillText('> ' + options[i] + ' <', Game.WIDTH / 2, y);
            } else {
                ctx.fillStyle = '#666';
                ctx.fillText(options[i], Game.WIDTH / 2, y);
            }
        }

        // Instructions
        ctx.fillStyle = '#555';
        ctx.font = '7px monospace';
        ctx.fillText('W/S or UP/DOWN to select  |  ENTER to confirm', Game.WIDTH / 2, 240);

        // Version
        ctx.fillStyle = '#333';
        ctx.fillText('v0.1 - Tsai Dining Hall', Game.WIDTH / 2, 260);
    },

    updateMenu: function() {
        if (Game.input.wasPressed('w') || Game.input.wasPressed('arrowup')) {
            this.menuSelection = (this.menuSelection - 1 + 3) % 3;
        }
        if (Game.input.wasPressed('s') || Game.input.wasPressed('arrowdown')) {
            this.menuSelection = (this.menuSelection + 1) % 3;
        }
        if (Game.input.wasPressed('enter') || Game.input.wasPressed('f') || Game.input.wasPressed(' ')) {
            if (this.menuSelection === 0) {
                this.playerCount = 1;
                return 'SELECT';
            } else if (this.menuSelection === 1) {
                this.playerCount = 2;
                return 'SELECT';
            } else if (this.menuSelection === 2) {
                return 'HOWTO';
            }
        }
        return 'MENU';
    },

    showHowTo: false,

    drawHowTo: function(ctx) {
        ctx.fillStyle = '#0a0a1a';
        ctx.fillRect(0, 0, Game.WIDTH, Game.HEIGHT);

        ctx.fillStyle = '#f44';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('HOW TO PLAY', Game.WIDTH / 2, 30);

        ctx.fillStyle = '#ccc';
        ctx.font = '8px monospace';
        ctx.textAlign = 'left';

        var lines = [
            'PLAYER 1:',
            '  WASD - Move / Jump',
            '  F - Shoot / Attack',
            '  G - Special Attack',
            '',
            'PLAYER 2:',
            '  Arrow Keys - Move / Jump',
            '  . (period) - Shoot / Attack',
            '  / (slash) - Special Attack',
            '',
            'OBJECTIVE:',
            '  Defeat all enemies to liberate',
            '  the location! Destroy terrain',
            '  to find hidden paths.',
            '',
            'Press ENTER to go back'
        ];

        for (var i = 0; i < lines.length; i++) {
            ctx.fillText(lines[i], 80, 55 + i * 13);
        }
    },

    drawCharacterSelect: function(ctx) {
        ctx.fillStyle = '#0a0a1a';
        ctx.fillRect(0, 0, Game.WIDTH, Game.HEIGHT);

        ctx.fillStyle = '#f44';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SELECT YOUR LIBERATORS', Game.WIDTH / 2, 25);

        var chars = Game.characters;
        var cardW = 100;
        var totalW = chars.length * cardW + (chars.length - 1) * 10;
        var startX = (Game.WIDTH - totalW) / 2;

        for (var i = 0; i < chars.length; i++) {
            var cx = startX + i * (cardW + 10);
            var cy = 45;
            var isP1 = this.selectedChar[0] === i;
            var isP2 = this.playerCount === 2 && this.selectedChar[1] === i;

            // Card background
            ctx.fillStyle = (isP1 || isP2) ? '#1a2a3a' : '#111';
            ctx.fillRect(cx, cy, cardW, 160);

            // Border
            if (isP1) {
                ctx.strokeStyle = '#0f0';
                ctx.lineWidth = 2;
                ctx.strokeRect(cx, cy, cardW, 160);
            }
            if (isP2) {
                ctx.strokeStyle = '#ff0';
                ctx.lineWidth = 2;
                ctx.strokeRect(cx + 2, cy + 2, cardW - 4, 156);
            }

            // Character preview (drawn larger)
            var px = cx + cardW / 2 - 15;
            var py = cy + 15;
            var c = chars[i].colors;
            var scale = 3;

            // Head
            ctx.fillStyle = c.skin;
            ctx.fillRect(px + 4 * scale, py, 6 * scale, 5 * scale);
            ctx.fillStyle = c.hair;
            ctx.fillRect(px + 4 * scale, py, 4 * scale, 2 * scale);
            // Body
            ctx.fillStyle = c.shirt;
            ctx.fillRect(px + 4 * scale, py + 5 * scale, 6 * scale, 4 * scale);
            // Legs
            ctx.fillStyle = c.pants;
            ctx.fillRect(px + 4 * scale, py + 9 * scale, 3 * scale, 4 * scale);
            ctx.fillRect(px + 7 * scale, py + 9 * scale, 3 * scale, 4 * scale);
            // Shoes
            ctx.fillStyle = c.shoes;
            ctx.fillRect(px + 4 * scale, py + 13 * scale, 3 * scale, scale);
            ctx.fillRect(px + 7 * scale, py + 13 * scale, 3 * scale, scale);

            // Name
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 7px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(chars[i].name.split('"')[0].trim(), cx + cardW / 2, cy + 72);
            if (chars[i].name.includes('"')) {
                ctx.fillStyle = '#f44';
                ctx.fillText('"' + chars[i].name.split('"')[1] + '"', cx + cardW / 2, cy + 82);
            }

            // Desc
            ctx.fillStyle = '#888';
            ctx.font = '6px monospace';
            ctx.fillText(chars[i].desc, cx + cardW / 2, cy + 95);

            // Weapon info
            ctx.fillStyle = '#aaa';
            ctx.fillText('ATK: ' + chars[i].weapon.name, cx + cardW / 2, cy + 110);
            ctx.fillText('SPC: ' + chars[i].special.name, cx + cardW / 2, cy + 120);

            // Stats
            ctx.fillStyle = '#6a6';
            ctx.fillText('HP:' + chars[i].hp + ' SPD:' + chars[i].speed, cx + cardW / 2, cy + 135);

            // Selection labels
            if (isP1) {
                ctx.fillStyle = '#0f0';
                ctx.font = 'bold 8px monospace';
                ctx.fillText('P1', cx + cardW / 2, cy + 155);
            }
            if (isP2) {
                ctx.fillStyle = '#ff0';
                ctx.font = 'bold 8px monospace';
                ctx.fillText('P2', cx + cardW / 2, cy + 155);
            }
        }

        // Instructions
        ctx.fillStyle = '#555';
        ctx.font = '7px monospace';
        ctx.textAlign = 'center';
        if (this.playerCount === 1) {
            ctx.fillText('A/D to select  |  ENTER to start  |  ESC for menu', Game.WIDTH / 2, 220);
        } else {
            ctx.fillText('P1: A/D  |  P2: LEFT/RIGHT  |  ENTER to start  |  ESC for menu', Game.WIDTH / 2, 220);
        }

        // Level name
        ctx.fillStyle = '#f80';
        ctx.font = 'bold 9px monospace';
        ctx.fillText('MISSION: TSAI DINING HALL', Game.WIDTH / 2, 245);
        ctx.fillStyle = '#666';
        ctx.font = '7px monospace';
        ctx.fillText('"Liberate the lunch line!"', Game.WIDTH / 2, 258);
    },

    updateCharacterSelect: function() {
        // P1 selection
        if (Game.input.wasPressed('a')) {
            this.selectedChar[0] = (this.selectedChar[0] - 1 + Game.characters.length) % Game.characters.length;
        }
        if (Game.input.wasPressed('d')) {
            this.selectedChar[0] = (this.selectedChar[0] + 1) % Game.characters.length;
        }

        // P2 selection
        if (this.playerCount === 2) {
            if (Game.input.wasPressed('arrowleft')) {
                this.selectedChar[1] = (this.selectedChar[1] - 1 + Game.characters.length) % Game.characters.length;
            }
            if (Game.input.wasPressed('arrowright')) {
                this.selectedChar[1] = (this.selectedChar[1] + 1) % Game.characters.length;
            }
        }

        if (Game.input.wasPressed('escape')) {
            return 'MENU';
        }

        if (Game.input.wasPressed('enter') || Game.input.wasPressed(' ')) {
            return 'PLAY';
        }

        return 'SELECT';
    },

    drawHUD: function(ctx) {
        for (var i = 0; i < Game.state.players.length; i++) {
            var p = Game.state.players[i];
            var hx = 10 + i * 200;
            var hy = 8;

            // Player label
            ctx.fillStyle = i === 0 ? '#0f0' : '#ff0';
            ctx.font = 'bold 7px monospace';
            ctx.textAlign = 'left';
            ctx.fillText('P' + (i + 1) + ': ' + p.charDef.name.split('"')[0].trim(), hx, hy + 6);

            // HP bar
            var barW = 60;
            var hpPct = Math.max(0, p.hp / p.maxHp);
            ctx.fillStyle = '#300';
            ctx.fillRect(hx, hy + 10, barW, 5);
            ctx.fillStyle = hpPct > 0.5 ? '#0f0' : (hpPct > 0.25 ? '#ff0' : '#f00');
            ctx.fillRect(hx, hy + 10, Math.ceil(barW * hpPct), 5);
            ctx.fillStyle = '#fff';
            ctx.font = '6px monospace';
            ctx.fillText(Math.max(0, Math.ceil(p.hp)) + '/' + p.maxHp, hx + barW + 4, hy + 15);

            // Special cooldown
            var specPct = 1 - (p.specialCooldown / p.charDef.special.cooldown);
            ctx.fillStyle = '#226';
            ctx.fillRect(hx, hy + 18, 30, 3);
            ctx.fillStyle = specPct >= 1 ? '#88f' : '#448';
            ctx.fillRect(hx, hy + 18, Math.ceil(30 * specPct), 3);

            if (p.dead) {
                ctx.fillStyle = '#f00';
                ctx.font = 'bold 7px monospace';
                ctx.fillText('DEAD', hx + barW / 2 - 10, hy + 30);
            }
        }

        // Enemy counter
        var alive = 0;
        for (var i = 0; i < Game.state.enemies.length; i++) {
            if (!Game.state.enemies[i].dead) alive++;
        }
        ctx.fillStyle = '#f44';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'right';
        ctx.fillText('ENEMIES: ' + alive, Game.WIDTH - 10, 14);

        // Level name
        ctx.fillStyle = '#666';
        ctx.font = '6px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(Game.levels.current.name, Game.WIDTH / 2, 10);
    },

    drawWin: function(ctx) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(0, 0, Game.WIDTH, Game.HEIGHT);

        ctx.fillStyle = '#0f0';
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('LIBERATED!', Game.WIDTH / 2, Game.HEIGHT / 2 - 30);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(Game.levels.current.name + ' is FREE!', Game.WIDTH / 2, Game.HEIGHT / 2);

        ctx.fillStyle = '#888';
        ctx.font = '8px monospace';
        ctx.fillText('Press ENTER to continue', Game.WIDTH / 2, Game.HEIGHT / 2 + 30);

        // Draw Hamill House flag
        var fx = Game.WIDTH / 2 - 8;
        var fy = Game.HEIGHT / 2 + 50;
        ctx.fillStyle = '#ddd';
        ctx.fillRect(fx + 7, fy, 2, 20);
        ctx.fillStyle = '#f44';
        ctx.fillRect(fx + 9, fy + 2, 16, 10);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 8px monospace';
        ctx.fillText('H', fx + 17, fy + 10);
    },

    drawLose: function(ctx) {
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(0, 0, Game.WIDTH, Game.HEIGHT);

        ctx.fillStyle = '#f00';
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('DEFEATED!', Game.WIDTH / 2, Game.HEIGHT / 2 - 20);

        ctx.fillStyle = '#888';
        ctx.font = '8px monospace';
        ctx.fillText('Press ENTER to retry  |  ESC for menu', Game.WIDTH / 2, Game.HEIGHT / 2 + 20);
    }
};
