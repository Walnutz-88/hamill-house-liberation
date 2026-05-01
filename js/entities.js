// ============================================================
// ENTITIES - Player, Enemy, Projectile
// ============================================================

// ------ PROJECTILE ------
Game.Projectile = function(x, y, vx, vy, opts) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.w = opts.size || 4;
    this.h = opts.size || 4;
    this.damage = opts.damage || 10;
    this.color = opts.color || '#ff0';
    this.gravity = opts.gravity || 0;
    this.life = opts.life || 120;
    this.owner = opts.owner || 'player'; // 'player' or 'enemy'
    this.piercing = opts.piercing || false;
    this.isGrenade = opts.isGrenade || false;
    this.blastRadius = opts.blastRadius || 0;
    this.dead = false;
};

Game.Projectile.prototype.update = function() {
    this.vy += this.gravity;
    this.x += this.vx;
    this.y += this.vy;
    this.life--;

    // Tile collision
    var T = Game.TILE;
    var tx = Math.floor((this.x + this.w / 2) / T);
    var ty = Math.floor((this.y + this.h / 2) / T);

    if (Game.levels.isSolid(tx, ty)) {
        if (this.isGrenade) {
            this.explode();
        } else {
            // Try to destroy the tile
            Game.levels.destroy(tx, ty);
            Game.particles.impact(this.x, this.y, this.color);
        }
        if (!this.piercing) this.dead = true;
    }

    if (this.life <= 0) {
        if (this.isGrenade) {
            this.explode();
        }
        this.dead = true;
    }
};

Game.Projectile.prototype.explode = function() {
    Game.particles.explosion(this.x, this.y, this.color);
    Game.utils.addShake(4, 10);

    // Destroy nearby tiles
    var T = Game.TILE;
    var radius = this.blastRadius || 32;
    var cx = this.x, cy = this.y;

    for (var dy = -3; dy <= 3; dy++) {
        for (var dx = -3; dx <= 3; dx++) {
            var tx = Math.floor(cx / T) + dx;
            var ty = Math.floor(cy / T) + dy;
            var dist = Game.utils.dist(cx, cy, tx * T + T / 2, ty * T + T / 2);
            if (dist < radius) {
                Game.levels.destroy(tx, ty);
            }
        }
    }

    // Damage nearby enemies/players
    if (this.owner === 'player') {
        for (var i = 0; i < Game.state.enemies.length; i++) {
            var e = Game.state.enemies[i];
            var d = Game.utils.dist(cx, cy, e.x + e.w / 2, e.y + e.h / 2);
            if (d < radius) {
                e.takeDamage(this.damage, cx < e.x ? 1 : -1);
            }
        }
    }
};

Game.Projectile.prototype.draw = function(ctx, cam) {
    ctx.fillStyle = this.color;
    ctx.fillRect(
        Math.floor(this.x - cam.x),
        Math.floor(this.y - cam.y),
        this.w, this.h
    );
    // Trail
    ctx.globalAlpha = 0.4;
    ctx.fillRect(
        Math.floor(this.x - this.vx - cam.x),
        Math.floor(this.y - this.vy - cam.y),
        this.w, this.h
    );
    ctx.globalAlpha = 1;
};

// ------ PLAYER ------
Game.Player = function(charDef, playerNum, x, y) {
    this.charDef = charDef;
    this.playerNum = playerNum;
    this.x = x;
    this.y = y;
    this.w = 10;
    this.h = 14;
    this.vx = 0;
    this.vy = 0;
    this.hp = charDef.hp;
    this.maxHp = charDef.hp;
    this.facing = 1; // 1=right, -1=left
    this.onGround = false;
    this.dead = false;
    this.shootCooldown = 0;
    this.specialCooldown = 0;
    this.animFrame = 0;
    this.animTimer = 0;
    this.invincible = 0;
    this.meleeAnim = 0;
};

Game.Player.prototype.update = function() {
    if (this.dead) return;

    var inp = Game.input.getPlayerInput(this.playerNum);
    var spd = this.charDef.speed;

    // Horizontal movement
    if (inp.left) {
        this.vx = -spd;
        this.facing = -1;
    } else if (inp.right) {
        this.vx = spd;
        this.facing = 1;
    } else {
        this.vx *= 0.7;
        if (Math.abs(this.vx) < 0.1) this.vx = 0;
    }

    // Jump
    if (inp.jump && this.onGround) {
        this.vy = -this.charDef.jumpPower;
        this.onGround = false;
    }

    // Gravity
    this.vy += Game.GRAVITY;
    if (this.vy > Game.MAX_FALL) this.vy = Game.MAX_FALL;

    // Move and collide
    this.moveAndCollide();

    // Shooting
    if (this.shootCooldown > 0) this.shootCooldown--;
    if (this.specialCooldown > 0) this.specialCooldown--;
    if (this.meleeAnim > 0) this.meleeAnim--;
    if (this.invincible > 0) this.invincible--;

    if (inp.shoot && this.shootCooldown <= 0) {
        this.attack(this.charDef.weapon);
        this.shootCooldown = this.charDef.weapon.cooldown;
    }

    if (inp.special && this.specialCooldown <= 0) {
        this.attack(this.charDef.special);
        this.specialCooldown = this.charDef.special.cooldown;
    }

    // Animation
    if (Math.abs(this.vx) > 0.5) {
        this.animTimer++;
        if (this.animTimer > 6) {
            this.animTimer = 0;
            this.animFrame = (this.animFrame + 1) % 4;
        }
    } else {
        this.animFrame = 0;
    }

    // Fall death
    if (this.y > Game.levels.height * Game.TILE + 50) {
        this.hp = 0;
        this.dead = true;
    }
};

Game.Player.prototype.attack = function(weaponDef) {
    var cx = this.x + this.w / 2;
    var cy = this.y + this.h / 2;

    if (weaponDef.type === 'projectile') {
        var proj = new Game.Projectile(
            cx + this.facing * 6, cy - 2,
            weaponDef.speed * this.facing,
            0,
            {
                damage: weaponDef.damage,
                color: weaponDef.color,
                size: weaponDef.size,
                gravity: weaponDef.gravity || 0,
                owner: 'player',
                piercing: weaponDef.piercing || false
            }
        );
        Game.state.projectiles.push(proj);
    } else if (weaponDef.type === 'melee') {
        this.meleeAnim = 8;
        // Check enemies in melee range
        var meleeBox = {
            x: this.facing > 0 ? cx : cx - weaponDef.range,
            y: cy - 8,
            w: weaponDef.range,
            h: 16
        };
        for (var i = 0; i < Game.state.enemies.length; i++) {
            var e = Game.state.enemies[i];
            if (Game.utils.overlap(meleeBox, e)) {
                e.takeDamage(weaponDef.damage, this.facing);
            }
        }
        // Destroy tiles in melee range
        var T = Game.TILE;
        for (var dx = 0; dx < 2; dx++) {
            var tx = Math.floor((cx + this.facing * dx * T) / T);
            var ty = Math.floor(cy / T);
            Game.levels.destroy(tx, ty);
            Game.levels.destroy(tx, ty - 1);
        }
        Game.utils.addShake(2, 5);
        Game.particles.impact(cx + this.facing * 12, cy, weaponDef.color);
    } else if (weaponDef.type === 'grenade') {
        var proj = new Game.Projectile(
            cx + this.facing * 6, cy - 4,
            weaponDef.speed * this.facing,
            -3,
            {
                damage: weaponDef.damage,
                color: weaponDef.color,
                size: weaponDef.size,
                gravity: weaponDef.gravity || 0.2,
                owner: 'player',
                isGrenade: true,
                blastRadius: weaponDef.blastRadius || 40,
                life: 45
            }
        );
        Game.state.projectiles.push(proj);
    } else if (weaponDef.type === 'burst') {
        for (var i = 0; i < (weaponDef.count || 3); i++) {
            var angle = -0.3 + i * (weaponDef.spread || 0.3);
            var proj = new Game.Projectile(
                cx + this.facing * 6, cy - 2,
                weaponDef.speed * this.facing,
                angle * weaponDef.speed,
                {
                    damage: weaponDef.damage,
                    color: weaponDef.color,
                    size: weaponDef.size || 4,
                    gravity: weaponDef.gravity || 0,
                    owner: 'player'
                }
            );
            Game.state.projectiles.push(proj);
        }
    }
};

Game.Player.prototype.takeDamage = function(dmg) {
    if (this.invincible > 0 || this.dead) return;
    this.hp -= dmg;
    this.invincible = 30;
    Game.utils.addShake(3, 8);
    Game.particles.blood(this.x + this.w / 2, this.y + this.h / 2, -this.facing);
    if (this.hp <= 0) {
        this.dead = true;
        Game.particles.explosion(this.x + this.w / 2, this.y + this.h / 2, '#c00');
    }
};

Game.Player.prototype.moveAndCollide = function() {
    var T = Game.TILE;

    // Move X
    this.x += this.vx;
    // Check tiles
    var left = Math.floor(this.x / T);
    var right = Math.floor((this.x + this.w - 1) / T);
    var top = Math.floor(this.y / T);
    var bot = Math.floor((this.y + this.h - 1) / T);

    for (var ty = top; ty <= bot; ty++) {
        for (var tx = left; tx <= right; tx++) {
            if (Game.levels.isSolid(tx, ty)) {
                if (this.vx > 0) {
                    this.x = tx * T - this.w;
                } else if (this.vx < 0) {
                    this.x = (tx + 1) * T;
                }
                this.vx = 0;
            }
        }
    }

    // Move Y
    this.y += this.vy;
    this.onGround = false;
    left = Math.floor(this.x / T);
    right = Math.floor((this.x + this.w - 1) / T);
    top = Math.floor(this.y / T);
    bot = Math.floor((this.y + this.h - 1) / T);

    for (var ty = top; ty <= bot; ty++) {
        for (var tx = left; tx <= right; tx++) {
            if (Game.levels.isSolid(tx, ty)) {
                if (this.vy > 0) {
                    this.y = ty * T - this.h;
                    this.onGround = true;
                } else if (this.vy < 0) {
                    this.y = (ty + 1) * T;
                }
                this.vy = 0;
            }
        }
    }

    // Platform collision (one-way)
    if (this.vy >= 0) {
        left = Math.floor(this.x / T);
        right = Math.floor((this.x + this.w - 1) / T);
        var footTy = Math.floor((this.y + this.h) / T);
        for (var tx = left; tx <= right; tx++) {
            if (Game.levels.isPlatform(tx, footTy)) {
                var platTop = footTy * T;
                if (this.y + this.h >= platTop && this.y + this.h <= platTop + 6) {
                    this.y = platTop - this.h;
                    this.vy = 0;
                    this.onGround = true;
                }
            }
        }
    }
};

Game.Player.prototype.draw = function(ctx, cam) {
    if (this.dead) return;
    if (this.invincible > 0 && Math.floor(this.invincible / 3) % 2 === 0) return;

    var sx = Math.floor(this.x - cam.x);
    var sy = Math.floor(this.y - cam.y);
    var c = this.charDef.colors;
    var f = this.facing;

    // Head
    ctx.fillStyle = c.skin;
    ctx.fillRect(sx + 2, sy, 6, 5);

    // Hair
    ctx.fillStyle = c.hair;
    ctx.fillRect(sx + (f > 0 ? 2 : 5), sy, 4, 2);

    // Eyes
    ctx.fillStyle = '#000';
    ctx.fillRect(sx + (f > 0 ? 6 : 3), sy + 2, 1, 1);

    // Body
    ctx.fillStyle = c.shirt;
    ctx.fillRect(sx + 2, sy + 5, 6, 4);

    // Arms
    if (this.meleeAnim > 0) {
        // Melee swing animation
        var armX = f > 0 ? sx + 8 : sx - 4;
        ctx.fillStyle = c.skin;
        ctx.fillRect(armX, sy + 4 + (this.meleeAnim > 4 ? -2 : 2), 4, 2);
        ctx.fillStyle = this.charDef.weapon.color || '#888';
        ctx.fillRect(armX + f * 2, sy + 3 + (this.meleeAnim > 4 ? -3 : 3), 3, 2);
    } else {
        ctx.fillStyle = c.skin;
        ctx.fillRect(sx + (f > 0 ? 8 : 0), sy + 5, 2, 3);
    }

    // Legs (animated)
    ctx.fillStyle = c.pants;
    var legOff = this.animFrame % 2 === 0 ? 0 : 1;
    ctx.fillRect(sx + 2, sy + 9, 3, 3 + legOff);
    ctx.fillRect(sx + 5, sy + 9, 3, 3 - legOff + 1);

    // Shoes
    ctx.fillStyle = c.shoes;
    ctx.fillRect(sx + 2, sy + 12 + legOff, 3, 2);
    ctx.fillRect(sx + 5, sy + 13 - legOff, 3, 2);

    // Player number indicator
    ctx.fillStyle = this.playerNum === 0 ? '#0f0' : '#ff0';
    ctx.fillRect(sx + 4, sy - 3, 2, 2);
};

// ------ ENEMY ------
Game.enemyDefs = {
    staff: {
        name: 'Dining Staff',
        hp: 40,
        speed: 0.8,
        damage: 10,
        color: '#e8e8e8',
        shirtColor: '#ddd',
        pantsColor: '#444',
        behavior: 'patrol',
        attackType: 'ranged',
        attackRange: 120,
        attackCooldown: 60,
        projectileSpeed: 3,
        projectileColor: '#a52'  // thrown food
    },
    lunchLady: {
        name: 'Lunch Lady',
        hp: 70,
        speed: 0.6,
        damage: 20,
        color: '#f0c0a0',
        shirtColor: '#f5f5dc',
        pantsColor: '#666',
        behavior: 'patrol',
        attackType: 'melee',
        attackRange: 18,
        attackCooldown: 40
    },
    hallMonitor: {
        name: 'Hall Monitor',
        hp: 30,
        speed: 1.6,
        damage: 15,
        color: '#f0c0a0',
        shirtColor: '#2244aa',
        pantsColor: '#333',
        behavior: 'chase',
        attackType: 'melee',
        attackRange: 14,
        attackCooldown: 30
    }
};

Game.Enemy = function(type, x, y) {
    var def = Game.enemyDefs[type];
    this.type = type;
    this.def = def;
    this.x = x;
    this.y = y;
    this.w = 10;
    this.h = 14;
    this.vx = 0;
    this.vy = 0;
    this.hp = def.hp;
    this.maxHp = def.hp;
    this.facing = -1;
    this.onGround = false;
    this.dead = false;
    this.attackCooldown = 0;
    this.animFrame = 0;
    this.animTimer = 0;
    this.hitFlash = 0;
    this.patrolDir = Math.random() > 0.5 ? 1 : -1;
    this.patrolTimer = Game.utils.randInt(60, 180);
    this.activated = false;
};

Game.Enemy.prototype.update = function() {
    if (this.dead) return;

    // Find nearest player
    var nearest = this.findNearestPlayer();
    var distToPlayer = nearest ? Game.utils.dist(
        this.x + this.w / 2, this.y + this.h / 2,
        nearest.x + nearest.w / 2, nearest.y + nearest.h / 2
    ) : 9999;

    // Activate when player is nearby
    if (distToPlayer < 200) this.activated = true;
    if (!this.activated) return;

    // AI behavior
    if (this.def.behavior === 'chase' && nearest && distToPlayer < 180) {
        // Chase player
        this.facing = nearest.x > this.x ? 1 : -1;
        this.vx = this.def.speed * this.facing;
        // Jump if blocked
        if (this.onGround && this.isBlockedAhead()) {
            this.vy = -5;
        }
    } else {
        // Patrol
        this.vx = this.def.speed * this.patrolDir * 0.5;
        this.facing = this.patrolDir;
        this.patrolTimer--;
        if (this.patrolTimer <= 0 || this.isBlockedAhead() || this.isEdgeAhead()) {
            this.patrolDir *= -1;
            this.patrolTimer = Game.utils.randInt(60, 180);
        }
    }

    // Attack
    if (this.attackCooldown > 0) this.attackCooldown--;
    if (nearest && distToPlayer < this.def.attackRange && this.attackCooldown <= 0) {
        this.doAttack(nearest);
        this.attackCooldown = this.def.attackCooldown;
    }

    // Gravity
    this.vy += Game.GRAVITY;
    if (this.vy > Game.MAX_FALL) this.vy = Game.MAX_FALL;

    // Move and collide
    this.moveAndCollide();

    // Animation
    if (Math.abs(this.vx) > 0.2) {
        this.animTimer++;
        if (this.animTimer > 8) {
            this.animTimer = 0;
            this.animFrame = (this.animFrame + 1) % 4;
        }
    }

    if (this.hitFlash > 0) this.hitFlash--;

    // Fall death
    if (this.y > Game.levels.height * Game.TILE + 50) {
        this.dead = true;
    }
};

Game.Enemy.prototype.findNearestPlayer = function() {
    var best = null, bestDist = Infinity;
    for (var i = 0; i < Game.state.players.length; i++) {
        var p = Game.state.players[i];
        if (p.dead) continue;
        var d = Game.utils.dist(this.x, this.y, p.x, p.y);
        if (d < bestDist) { bestDist = d; best = p; }
    }
    return best;
};

Game.Enemy.prototype.isBlockedAhead = function() {
    var T = Game.TILE;
    var checkX = Math.floor((this.x + this.w / 2 + this.facing * 10) / T);
    var checkY = Math.floor((this.y + this.h / 2) / T);
    return Game.levels.isSolid(checkX, checkY);
};

Game.Enemy.prototype.isEdgeAhead = function() {
    var T = Game.TILE;
    var checkX = Math.floor((this.x + this.w / 2 + this.facing * 10) / T);
    var checkY = Math.floor((this.y + this.h + 2) / T);
    return !Game.levels.isSolid(checkX, checkY) && !Game.levels.isPlatform(checkX, checkY);
};

Game.Enemy.prototype.doAttack = function(target) {
    if (this.def.attackType === 'melee') {
        var meleeBox = {
            x: this.facing > 0 ? this.x + this.w : this.x - this.def.attackRange,
            y: this.y,
            w: this.def.attackRange,
            h: this.h
        };
        if (Game.utils.overlap(meleeBox, target)) {
            target.takeDamage(this.def.damage);
        }
    } else if (this.def.attackType === 'ranged') {
        var cx = this.x + this.w / 2;
        var cy = this.y + this.h / 2;
        var dx = target.x + target.w / 2 - cx;
        var dy = target.y + target.h / 2 - cy;
        var len = Math.sqrt(dx * dx + dy * dy);
        if (len > 0) {
            dx /= len; dy /= len;
        }
        var proj = new Game.Projectile(
            cx + this.facing * 6, cy,
            dx * (this.def.projectileSpeed || 3),
            dy * (this.def.projectileSpeed || 3),
            {
                damage: this.def.damage,
                color: this.def.projectileColor || '#f80',
                size: 3,
                owner: 'enemy',
                life: 90
            }
        );
        Game.state.projectiles.push(proj);
    }
};

Game.Enemy.prototype.takeDamage = function(dmg, knockDir) {
    this.hp -= dmg;
    this.hitFlash = 6;
    this.vx = knockDir * 3;
    this.vy = -2;
    Game.particles.blood(this.x + this.w / 2, this.y + this.h / 2, knockDir);
    if (this.hp <= 0) {
        this.dead = true;
        Game.particles.explosion(this.x + this.w / 2, this.y + this.h / 2, '#c00');
        Game.utils.addShake(3, 6);
    }
};

Game.Enemy.prototype.moveAndCollide = function() {
    var T = Game.TILE;

    this.x += this.vx;
    var left = Math.floor(this.x / T);
    var right = Math.floor((this.x + this.w - 1) / T);
    var top = Math.floor(this.y / T);
    var bot = Math.floor((this.y + this.h - 1) / T);

    for (var ty = top; ty <= bot; ty++) {
        for (var tx = left; tx <= right; tx++) {
            if (Game.levels.isSolid(tx, ty)) {
                if (this.vx > 0) this.x = tx * T - this.w;
                else if (this.vx < 0) this.x = (tx + 1) * T;
                this.vx = 0;
            }
        }
    }

    this.y += this.vy;
    this.onGround = false;
    left = Math.floor(this.x / T);
    right = Math.floor((this.x + this.w - 1) / T);
    top = Math.floor(this.y / T);
    bot = Math.floor((this.y + this.h - 1) / T);

    for (var ty = top; ty <= bot; ty++) {
        for (var tx = left; tx <= right; tx++) {
            if (Game.levels.isSolid(tx, ty)) {
                if (this.vy > 0) { this.y = ty * T - this.h; this.onGround = true; }
                else if (this.vy < 0) this.y = (ty + 1) * T;
                this.vy = 0;
            }
        }
    }

    // Platform support
    if (this.vy >= 0) {
        left = Math.floor(this.x / T);
        right = Math.floor((this.x + this.w - 1) / T);
        var footTy = Math.floor((this.y + this.h) / T);
        for (var tx = left; tx <= right; tx++) {
            if (Game.levels.isPlatform(tx, footTy)) {
                var platTop = footTy * T;
                if (this.y + this.h >= platTop && this.y + this.h <= platTop + 6) {
                    this.y = platTop - this.h;
                    this.vy = 0;
                    this.onGround = true;
                }
            }
        }
    }
};

Game.Enemy.prototype.draw = function(ctx, cam) {
    if (this.dead) return;

    var sx = Math.floor(this.x - cam.x);
    var sy = Math.floor(this.y - cam.y);
    var f = this.facing;

    if (this.hitFlash > 0) {
        // Flash white when hit
        ctx.fillStyle = '#fff';
        ctx.fillRect(sx, sy, this.w, this.h);
        return;
    }

    // Head
    ctx.fillStyle = this.def.color;
    ctx.fillRect(sx + 2, sy, 6, 5);

    // Eyes (red for enemies)
    ctx.fillStyle = '#f00';
    ctx.fillRect(sx + (f > 0 ? 6 : 3), sy + 2, 1, 1);

    // Body
    ctx.fillStyle = this.def.shirtColor;
    ctx.fillRect(sx + 1, sy + 5, 8, 4);

    // Legs
    ctx.fillStyle = this.def.pantsColor;
    var legOff = this.animFrame % 2 === 0 ? 0 : 1;
    ctx.fillRect(sx + 2, sy + 9, 3, 3 + legOff);
    ctx.fillRect(sx + 5, sy + 9, 3, 3 - legOff + 1);

    // HP bar (only when damaged)
    if (this.hp < this.maxHp) {
        var hpPct = this.hp / this.maxHp;
        ctx.fillStyle = '#300';
        ctx.fillRect(sx, sy - 4, this.w, 2);
        ctx.fillStyle = hpPct > 0.5 ? '#0f0' : (hpPct > 0.25 ? '#ff0' : '#f00');
        ctx.fillRect(sx, sy - 4, Math.ceil(this.w * hpPct), 2);
    }
};
