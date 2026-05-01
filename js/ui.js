// ============================================================
// UI - Menus, character select, HUD
// ============================================================
Game.ui = {
    selectedChar: 0,
    menuSelection: 0,

    drawMenu: function(ctx) {
        ctx.fillStyle = '#0a0a1a';
        ctx.fillRect(0, 0, Game.WIDTH, Game.HEIGHT);

        ctx.fillStyle = '#f44';
        ctx.font = 'bold 32px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('HAMILL HOUSE', Game.WIDTH / 2, 80);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 20px monospace';
        ctx.fillText('LIBERATION', Game.WIDTH / 2, 108);

        ctx.fillStyle = '#888';
        ctx.font = '10px monospace';
        ctx.fillText('A Lawrenceville Campus Adventure', Game.WIDTH / 2, 130);

        var options = ['SOLO MISSION', 'ONLINE CO-OP (COMING SOON)', 'HOW TO PLAY'];
        for (var i = 0; i < options.length; i++) {
            var y = 180 + i * 35;
            if (i === 1) {
                // Greyed out - coming soon
                ctx.fillStyle = '#444';
                ctx.font = '12px monospace';
                ctx.fillText(options[i], Game.WIDTH / 2, y);
            } else if (i === this.menuSelection) {
                ctx.fillStyle = '#f44';
                ctx.font = 'bold 14px monospace';
                ctx.fillText('> ' + options[i] + ' <', Game.WIDTH / 2, y);
            } else {
                ctx.fillStyle = '#666';
                ctx.font = '12px monospace';
                ctx.fillText(options[i], Game.WIDTH / 2, y);
            }
        }

        ctx.fillStyle = '#555';
        ctx.font = '9px monospace';
        ctx.fillText('W/S to select  |  ENTER to confirm', Game.WIDTH / 2, 310);

        ctx.fillStyle = '#333';
        ctx.font = '8px monospace';
        ctx.fillText('v0.2 - Tsai Field House', Game.WIDTH / 2, 340);
    },

    updateMenu: function() {
        if (Game.input.wasPressed('w') || Game.input.wasPressed('arrowup')) {
            this.menuSelection = this.menuSelection === 2 ? 0 : 2; // skip 1 (coming soon)
        }
        if (Game.input.wasPressed('s') || Game.input.wasPressed('arrowdown')) {
            this.menuSelection = this.menuSelection === 0 ? 2 : 0; // skip 1
        }
        if (Game.input.wasPressed('enter') || Game.input.wasPressed('space')) {
            if (this.menuSelection === 0) return 'SELECT';
            if (this.menuSelection === 2) return 'HOWTO';
        }
        return 'MENU';
    },

    drawHowTo: function(ctx) {
        ctx.fillStyle = '#0a0a1a';
        ctx.fillRect(0, 0, Game.WIDTH, Game.HEIGHT);

        ctx.fillStyle = '#f44';
        ctx.font = 'bold 18px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('HOW TO PLAY', Game.WIDTH / 2, 40);

        ctx.fillStyle = '#ccc';
        ctx.font = '10px monospace';
        ctx.textAlign = 'left';

        var lines = [
            'CONTROLS:',
            '  A / D          - Move left / right',
            '  SPACE          - Jump',
            '  LEFT CLICK     - Attack',
            '  E              - Special attack',
            '',
            'PARKOUR:',
            '  Hold toward a wall while falling to wall-slide',
            '  Press SPACE while wall-sliding to wall-jump',
            '',
            'OBJECTIVE:',
            '  Defeat all enemies to liberate the location!',
            '  Destroy terrain to find hidden paths.',
            '',
            'Online co-op multiplayer is in development.',
            '',
            'Press ENTER to go back'
        ];

        for (var i = 0; i < lines.length; i++) {
            ctx.fillText(lines[i], 100, 75 + i * 17);
        }
    },

    drawCharacterSelect: function(ctx) {
        ctx.fillStyle = '#0a0a1a';
        ctx.fillRect(0, 0, Game.WIDTH, Game.HEIGHT);

        ctx.fillStyle = '#f44';
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SELECT YOUR LIBERATOR', Game.WIDTH / 2, 30);

        var chars = Game.characters;
        var cardW = 130;
        var totalW = chars.length * cardW + (chars.length - 1) * 12;
        var startX = (Game.WIDTH - totalW) / 2;

        for (var i = 0; i < chars.length; i++) {
            var cx = startX + i * (cardW + 12);
            var cy = 50;
            var selected = this.selectedChar === i;

            ctx.fillStyle = selected ? '#1a2a3a' : '#111';
            ctx.fillRect(cx, cy, cardW, 200);

            if (selected) {
                ctx.strokeStyle = '#0f0';
                ctx.lineWidth = 2;
                ctx.strokeRect(cx, cy, cardW, 200);
            }

            // Character preview
            var px = cx + cardW / 2 - 18;
            var py = cy + 20;
            var c = chars[i].colors;
            var scale = 4;

            ctx.fillStyle = c.skin;
            ctx.fillRect(px + 4 * scale, py, 6 * scale, 5 * scale);
            ctx.fillStyle = c.hair;
            ctx.fillRect(px + 4 * scale, py, 4 * scale, 2 * scale);
            ctx.fillStyle = c.shirt;
            ctx.fillRect(px + 4 * scale, py + 5 * scale, 6 * scale, 4 * scale);
            ctx.fillStyle = c.pants;
            ctx.fillRect(px + 4 * scale, py + 9 * scale, 3 * scale, 4 * scale);
            ctx.fillRect(px + 7 * scale, py + 9 * scale, 3 * scale, 4 * scale);
            ctx.fillStyle = c.shoes;
            ctx.fillRect(px + 4 * scale, py + 13 * scale, 3 * scale, scale);
            ctx.fillRect(px + 7 * scale, py + 13 * scale, 3 * scale, scale);

            // Name
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 8px monospace';
            ctx.textAlign = 'center';
            var nameParts = chars[i].name.split('"');
            ctx.fillText(nameParts[0].trim(), cx + cardW / 2, cy + 90);
            if (nameParts.length > 1) {
                ctx.fillStyle = '#f44';
                ctx.fillText('"' + nameParts[1] + '"', cx + cardW / 2, cy + 102);
            }

            ctx.fillStyle = '#888';
            ctx.font = '7px monospace';
            ctx.fillText(chars[i].desc, cx + cardW / 2, cy + 118);

            ctx.fillStyle = '#aaa';
            ctx.fillText('ATK: ' + chars[i].weapon.name, cx + cardW / 2, cy + 136);
            ctx.fillText('SPC: ' + chars[i].special.name, cx + cardW / 2, cy + 148);

            ctx.fillStyle = '#6a6';
            ctx.fillText('HP:' + chars[i].hp + ' SPD:' + chars[i].speed, cx + cardW / 2, cy + 165);

            if (selected) {
                ctx.fillStyle = '#0f0';
                ctx.font = 'bold 10px monospace';
                ctx.fillText('SELECTED', cx + cardW / 2, cy + 190);
            }
        }

        ctx.fillStyle = '#555';
        ctx.font = '9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('A/D to select  |  ENTER to start  |  ESC for menu', Game.WIDTH / 2, 270);

        ctx.fillStyle = '#f80';
        ctx.font = 'bold 11px monospace';
        ctx.fillText('MISSION: TSAI FIELD HOUSE', Game.WIDTH / 2, 300);
        ctx.fillStyle = '#666';
        ctx.font = '8px monospace';
        ctx.fillText('"Liberate the dining hall!"', Game.WIDTH / 2, 315);
    },

    updateCharacterSelect: function() {
        if (Game.input.wasPressed('a')) {
            this.selectedChar = (this.selectedChar - 1 + Game.characters.length) % Game.characters.length;
        }
        if (Game.input.wasPressed('d')) {
            this.selectedChar = (this.selectedChar + 1) % Game.characters.length;
        }
        if (Game.input.wasPressed('escape')) return 'MENU';
        if (Game.input.wasPressed('enter') || Game.input.wasPressed('space')) return 'PLAY';
        return 'SELECT';
    },

    drawHUD: function(ctx) {
        var p = Game.state.players[0];
        if (!p) return;

        // Player info
        ctx.fillStyle = '#0f0';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(p.charDef.name.split('"')[0].trim(), 10, 16);

        // HP bar
        var barW = 80;
        var hpPct = Math.max(0, p.hp / p.maxHp);
        ctx.fillStyle = '#300';
        ctx.fillRect(10, 20, barW, 6);
        ctx.fillStyle = hpPct > 0.5 ? '#0f0' : (hpPct > 0.25 ? '#ff0' : '#f00');
        ctx.fillRect(10, 20, Math.ceil(barW * hpPct), 6);
        ctx.fillStyle = '#fff';
        ctx.font = '7px monospace';
        ctx.fillText(Math.max(0, Math.ceil(p.hp)) + '/' + p.maxHp, barW + 14, 26);

        // Special cooldown
        var specPct = 1 - (p.specialCooldown / p.charDef.special.cooldown);
        ctx.fillStyle = '#226';
        ctx.fillRect(10, 29, 40, 4);
        ctx.fillStyle = specPct >= 1 ? '#88f' : '#448';
        ctx.fillRect(10, 29, Math.ceil(40 * specPct), 4);
        if (specPct >= 1) {
            ctx.fillStyle = '#aaf';
            ctx.font = '6px monospace';
            ctx.fillText('[E] READY', 54, 33);
        }

        // Wall slide indicator
        if (p.onWall) {
            ctx.fillStyle = '#ff8';
            ctx.font = 'bold 7px monospace';
            ctx.fillText('WALL SLIDE', 10, 42);
        }

        if (p.dead) {
            ctx.fillStyle = '#f00';
            ctx.font = 'bold 9px monospace';
            ctx.fillText('DEAD', 10, 42);
        }

        // Enemy counter
        var alive = 0;
        for (var i = 0; i < Game.state.enemies.length; i++) {
            if (!Game.state.enemies[i].dead) alive++;
        }
        ctx.fillStyle = '#f44';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'right';
        ctx.fillText('ENEMIES: ' + alive, Game.WIDTH - 10, 16);

        // Level name
        ctx.fillStyle = '#666';
        ctx.font = '7px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(Game.levels.current.name, Game.WIDTH / 2, 12);
    },

    drawWin: function(ctx) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(0, 0, Game.WIDTH, Game.HEIGHT);

        ctx.fillStyle = '#0f0';
        ctx.font = 'bold 28px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('LIBERATED!', Game.WIDTH / 2, Game.HEIGHT / 2 - 40);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px monospace';
        ctx.fillText(Game.levels.current.name + ' is FREE!', Game.WIDTH / 2, Game.HEIGHT / 2);

        ctx.fillStyle = '#888';
        ctx.font = '10px monospace';
        ctx.fillText('Press ENTER to continue', Game.WIDTH / 2, Game.HEIGHT / 2 + 35);

        var fx = Game.WIDTH / 2 - 10;
        var fy = Game.HEIGHT / 2 + 60;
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
        ctx.font = 'bold 28px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('DEFEATED!', Game.WIDTH / 2, Game.HEIGHT / 2 - 20);

        ctx.fillStyle = '#888';
        ctx.font = '10px monospace';
        ctx.fillText('Press ENTER to retry  |  ESC for menu', Game.WIDTH / 2, Game.HEIGHT / 2 + 25);
    }
};
