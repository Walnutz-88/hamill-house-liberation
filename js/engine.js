// ============================================================
// ENGINE - Camera, collision resolution, game state updates
// ============================================================
Game.camera = {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,

    follow: function(players) {
        // Follow average position of alive players
        var cx = 0, cy = 0, count = 0;
        for (var i = 0; i < players.length; i++) {
            if (!players[i].dead) {
                cx += players[i].x + players[i].w / 2;
                cy += players[i].y + players[i].h / 2;
                count++;
            }
        }
        if (count === 0) return;

        cx /= count;
        cy /= count;

        this.targetX = cx - Game.WIDTH / 2;
        this.targetY = cy - Game.HEIGHT / 2;

        // Clamp to level bounds
        var maxX = Game.levels.width * Game.TILE - Game.WIDTH;
        var maxY = Game.levels.height * Game.TILE - Game.HEIGHT;
        this.targetX = Game.utils.clamp(this.targetX, 0, Math.max(0, maxX));
        this.targetY = Game.utils.clamp(this.targetY, 0, Math.max(0, maxY));

        // Smooth follow
        this.x = Game.utils.lerp(this.x, this.targetX, 0.1);
        this.y = Game.utils.lerp(this.y, this.targetY, 0.1);
    },

    getShaken: function() {
        return {
            x: Math.floor(this.x + Game.utils.shake.x),
            y: Math.floor(this.y + Game.utils.shake.y)
        };
    }
};

Game.engine = {
    updateProjectiles: function() {
        var projs = Game.state.projectiles;
        for (var i = projs.length - 1; i >= 0; i--) {
            var p = projs[i];
            p.update();

            // Check hits
            if (p.owner === 'player') {
                for (var j = 0; j < Game.state.enemies.length; j++) {
                    var e = Game.state.enemies[j];
                    if (!e.dead && Game.utils.overlap(p, e)) {
                        e.takeDamage(p.damage, p.vx > 0 ? 1 : -1);
                        if (!p.piercing && !p.isGrenade) {
                            p.dead = true;
                            Game.particles.impact(p.x, p.y, p.color);
                        }
                    }
                }
            } else if (p.owner === 'enemy') {
                for (var j = 0; j < Game.state.players.length; j++) {
                    var pl = Game.state.players[j];
                    if (!pl.dead && Game.utils.overlap(p, pl)) {
                        pl.takeDamage(p.damage);
                        p.dead = true;
                        Game.particles.impact(p.x, p.y, p.color);
                    }
                }
            }

            if (p.dead) {
                projs.splice(i, 1);
            }
        }
    },

    checkPlayerEnemyCollision: function() {
        for (var i = 0; i < Game.state.players.length; i++) {
            var p = Game.state.players[i];
            if (p.dead) continue;
            for (var j = 0; j < Game.state.enemies.length; j++) {
                var e = Game.state.enemies[j];
                if (e.dead) continue;
                if (Game.utils.overlap(p, e)) {
                    // Push player away
                    p.takeDamage(5);
                    p.vx = (p.x < e.x ? -3 : 3);
                    p.vy = -2;
                }
            }
        }
    },

    checkWinCondition: function() {
        // All enemies dead = level liberated
        var allDead = true;
        for (var i = 0; i < Game.state.enemies.length; i++) {
            if (!Game.state.enemies[i].dead) {
                allDead = false;
                break;
            }
        }
        return allDead;
    },

    checkLoseCondition: function() {
        // All players dead
        for (var i = 0; i < Game.state.players.length; i++) {
            if (!Game.state.players[i].dead) return false;
        }
        return true;
    },

    drawBackground: function(ctx, cam) {
        var level = Game.levels.current;

        // Sky gradient
        ctx.fillStyle = level.skyColor || '#2d3a4a';
        ctx.fillRect(0, 0, Game.WIDTH, Game.HEIGHT);

        // Parallax clouds
        var time = Date.now() / 5000;
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        for (var i = 0; i < 8; i++) {
            var cx = ((i * 100 + time * 25) % (Game.WIDTH + 80)) - 40;
            var cy = 20 + i * 30;
            ctx.fillRect(cx - cam.x * 0.1, cy, 50, 8);
            ctx.fillRect(cx + 12 - cam.x * 0.1, cy - 4, 30, 6);
        }

        // Building silhouettes in background
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        for (var i = 0; i < 10; i++) {
            var bx = i * 90 - (cam.x * 0.15) % 90;
            var bh = 50 + (i * 37 % 70);
            ctx.fillRect(bx, Game.HEIGHT - bh - 40, 55, bh);
        }

        // Trees in far background
        ctx.fillStyle = 'rgba(30,60,30,0.2)';
        for (var i = 0; i < 12; i++) {
            var tx = i * 70 - (cam.x * 0.08) % 70;
            ctx.fillRect(tx + 10, Game.HEIGHT - 60, 8, 30);
            ctx.beginPath();
            ctx.arc(tx + 14, Game.HEIGHT - 65, 15, 0, Math.PI * 2);
            ctx.fill();
        }
    }
};
