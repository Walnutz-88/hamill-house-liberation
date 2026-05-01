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
    this.owner = opts.owner || 'player';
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

    var T = Game.TILE;
    var tx = Math.floor((this.x + this.w / 2) / T);
    var ty = Math.floor((this.y + this.h / 2) / T);

    if (Game.levels.isSolid(tx, ty)) {
        if (this.isGrenade) {
            this.explode();
        } else {
            Game.levels.destroy(tx, ty);
            Game.particles.impact(this.x, this.y, this.color);
        }
        if (!this.piercing) this.dead = true;
    }

    if (this.life <= 0) {
        if (this.isGrenade) this.explode();
        this.dead = true;
    }
};

Game.Projectile.prototype.explode = function() {
    Game.particles.explosion(this.x, this.y, this.color);
    Game.utils.addShake(4, 10);

    var T = Game.TILE;
    var radius = this.blastRadius || 32;
    var cx = this.x, cy = this.y;

    for (var dy = -3; dy <= 3; dy++) {
        for (var dx = -3; dx <= 3; dx++) {
            var ttx = Math.floor(cx / T) + dx;
            var tty = Math.floor(cy / T) + dy;
            if (Game.utils.dist(cx, cy, ttx * T + T / 2, tty * T + T / 2) < radius) {
                Game.levels.destroy(ttx, tty);
            }
        }
    }

    if (this.owner === 'player') {
        for (var i = 0; i < Game.state.enemies.length; i++) {
            var e = Game.state.enemies[i];
            if (!e.dead && Game.utils.dist(cx, cy, e.x + e.w / 2, e.y + e.h / 2) < radius) {
                e.takeDamage(this.damage, cx < e.x ? 1 : -1);
            }
        }
    }
};

Game.Projectile.prototype.draw = function(ctx, cam) {
    ctx.fillStyle = this.color;
    ctx.fillRect(Math.floor(this.x - cam.x), Math.floor(this.y - cam.y), this.w, this.h);
    ctx.globalAlpha = 0.4;
    ctx.fillRect(Math.floor(this.x - this.vx - cam.x), Math.floor(this.y - this.vy - cam.y), this.w, this.h);
    ctx.globalAlpha = 1;
};

// ------ PLAYER ------
Game.Player = function(charDef, x, y) {
    this.charDef = charDef;
    this.x = x;
    this.y = y;
    this.w = 10;
    this.h = 14;
    this.vx = 0;
    this.vy = 0;
    this.hp = charDef.hp;
    this.maxHp = charDef.hp;
    this.facing = 1;
    this.onGround = false;
    this.dead = false;
    this.shootCooldown = 0;
    this.specialCooldown = 0;
    this.animFrame = 0;
    this.animTimer = 0;
    this.invincible = 0;
    this.meleeAnim = 0;

    // Wall jump / parkour
    this.wallLeft = false;
    this.wallRight = false;
    this.onWall = false;
    this.wallDir = 0;
    this.wallSlideSpeed = 1.8;
    this.wallJumpLock = 0;

    // Coyote time & jump buffer for responsive jumping
    this.coyoteTime = 0;
    this.jumpBuffer = 0;
    this.jumpHeld = false;
};

Game.Player.prototype.update = function() {
    if (this.dead) return;

    var inp = Game.input.getPlayerInput();
    var spd = this.charDef.speed;

    // --- Coyote time ---
    if (this.onGround) {
        this.coyoteTime = 6;
    } else if (this.coyoteTime > 0) {
        this.coyoteTime--;
    }

    // --- Jump buffer ---
    if (inp.jump) {
        this.jumpBuffer = 8;
    }
    if (this.jumpBuffer > 0) {
        this.jumpBuffer--;
    }

    // --- Horizontal movement ---
    if (this.wallJumpLock > 0) {
        this.wallJumpLock--;
    } else {
        var accel = this.onGround ? 0.45 : 0.3; // ground is snappier than air
        var fric = this.onGround ? 0.82 : 0.9;   // air has more momentum
        if (inp.left) {
            this.vx = Game.utils.lerp(this.vx, -spd, accel);
            this.facing = -1;
        } else if (inp.right) {
            this.vx = Game.utils.lerp(this.vx, spd, accel);
            this.facing = 1;
        } else {
            this.vx *= fric;
            if (Math.abs(this.vx) < 0.15) this.vx = 0;
        }
    }

    // --- Ground / wall jump ---
    if (this.jumpBuffer > 0 && this.coyoteTime > 0) {
        // Normal jump
        this.vy = -this.charDef.jumpPower;
        this.coyoteTime = 0;
        this.jumpBuffer = 0;
        this.onGround = false;
        this.jumpHeld = true;
    } else if (this.jumpBuffer > 0 && this.onWall && !this.onGround) {
        // Wall jump - strong kick away from wall
        this.vy = -this.charDef.jumpPower * 0.85;
        this.vx = -this.wallDir * 5.5;
        this.facing = -this.wallDir;
        this.jumpBuffer = 0;
        this.coyoteTime = 0;
        this.wallJumpLock = 7;
        this.jumpHeld = true;
    }

    // --- Variable jump height (release to cut jump short) ---
    if (!inp.jumpHeld) this.jumpHeld = false;
    if (!this.jumpHeld && this.vy < -2) {
        this.vy *= 0.55;
    }

    // --- Gravity (slightly stronger on the way down for snappy feel) ---
    var grav = this.vy > 0 ? Game.GRAVITY * 1.15 : Game.GRAVITY;
    this.vy += grav;
    if (this.vy > Game.MAX_FALL) this.vy = Game.MAX_FALL;

    // --- Wall slide ---
    this.detectWalls();
    if (!this.onGround && this.vy > 0 && (this.wallLeft || this.wallRight)) {
        var pushingWall = (this.wallLeft && inp.left) || (this.wallRight && inp.right);
        if (pushingWall) {
            if (this.vy > this.wallSlideSpeed) {
                this.vy = this.wallSlideSpeed;
            }
            this.onWall = true;
            this.wallDir = this.wallRight ? 1 : -1;
        } else {
            this.onWall = false;
        }
    } else {
        this.onWall = false;
    }

    // --- Move and collide ---
    this.moveAndCollide();

    // --- Shooting ---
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

    // --- Animation ---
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

Game.Player.prototype.detectWalls = function() {
    var T = Game.TILE;
    var midY = Math.floor((this.y + this.h * 0.4) / T);
    var botY = Math.floor((this.y + this.h - 2) / T);

    var leftTx = Math.floor((this.x - 1) / T);
    var rightTx = Math.floor((this.x + this.w) / T);

    this.wallLeft = Game.levels.isSolid(leftTx, midY) || Game.levels.isSolid(leftTx, botY);
    this.wallRight = Game.levels.isSolid(rightTx, midY) || Game.levels.isSolid(rightTx, botY);
};

Game.Player.prototype.attack = function(weaponDef) {
    var cx = this.x + this.w / 2;
    var cy = this.y + this.h / 2;

    if (weaponDef.type === 'projectile') {
        Game.state.projectiles.push(new Game.Projectile(
            cx + this.facing * 6, cy - 2,
            weaponDef.speed * this.facing, 0,
            { damage: weaponDef.damage, color: weaponDef.color, size: weaponDef.size,
              gravity: weaponDef.gravity || 0, owner: 'player', piercing: weaponDef.piercing || false }
        ));
    } else if (weaponDef.type === 'melee') {
        this.meleeAnim = 8;
        var meleeBox = {
            x: this.facing > 0 ? cx : cx - weaponDef.range,
            y: cy - 8, w: weaponDef.range, h: 16
        };
        for (var i = 0; i < Game.state.enemies.length; i++) {
            var e = Game.state.enemies[i];
            if (!e.dead && Game.utils.overlap(meleeBox, e)) {
                e.takeDamage(weaponDef.damage, this.facing);
            }
        }
        var T = Game.TILE;
        for (var dx = 0; dx < 2; dx++) {
            var ttx = Math.floor((cx + this.facing * dx * T) / T);
            Game.levels.destroy(ttx, Math.floor(cy / T));
            Game.levels.destroy(ttx, Math.floor(cy / T) - 1);
        }
        Game.utils.addShake(2, 5);
        Game.particles.impact(cx + this.facing * 12, cy, weaponDef.color);
    } else if (weaponDef.type === 'grenade') {
        Game.state.projectiles.push(new Game.Projectile(
            cx + this.facing * 6, cy - 4,
            weaponDef.speed * this.facing, -3,
            { damage: weaponDef.damage, color: weaponDef.color, size: weaponDef.size,
              gravity: weaponDef.gravity || 0.2, owner: 'player', isGrenade: true,
              blastRadius: weaponDef.blastRadius || 40, life: 45 }
        ));
    } else if (weaponDef.type === 'burst') {
        for (var i = 0; i < (weaponDef.count || 3); i++) {
            var angle = -0.3 + i * (weaponDef.spread || 0.3);
            Game.state.projectiles.push(new Game.Projectile(
                cx + this.facing * 6, cy - 2,
                weaponDef.speed * this.facing, angle * weaponDef.speed,
                { damage: weaponDef.damage, color: weaponDef.color, size: weaponDef.size || 4,
                  gravity: weaponDef.gravity || 0, owner: 'player' }
            ));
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

    // One-way platforms (only when falling)
    if (this.vy >= 0) {
        left = Math.floor(this.x / T);
        right = Math.floor((this.x + this.w - 1) / T);
        var footTy = Math.floor((this.y + this.h) / T);
        for (var tx = left; tx <= right; tx++) {
            if (Game.levels.isPlatform(tx, footTy)) {
                var platTop = footTy * T;
                if (this.y + this.h >= platTop && this.y + this.h <= platTop + 8) {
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

    // Wall slide visual
    if (this.onWall) {
        // Flatten against wall
        ctx.fillStyle = c.skin;
        ctx.fillRect(sx + 2, sy + 1, 6, 4);
        ctx.fillStyle = c.hair;
        ctx.fillRect(sx + 2, sy, 6, 2);
        ctx.fillStyle = c.shirt;
        ctx.fillRect(sx + 2, sy + 5, 6, 4);
        ctx.fillStyle = c.pants;
        ctx.fillRect(sx + 2, sy + 9, 6, 4);
        ctx.fillStyle = c.shoes;
        ctx.fillRect(sx + 2, sy + 13, 6, 1);
        // Slide sparks
        if (Math.random() > 0.6) {
            Game.particles.spawn(
                this.x + (this.wallDir > 0 ? this.w : 0),
                this.y + this.h - 4,
                { count: 1, vxMin: -1, vxMax: 1, vyMin: -1, vyMax: 0,
                  life: 8, size: 1, color: '#ff8', gravity: 0 }
            );
        }
        return;
    }

    // Head
    ctx.fillStyle = c.skin;
    ctx.fillRect(sx + 2, sy, 6, 5);
    ctx.fillStyle = c.hair;
    ctx.fillRect(sx + (f > 0 ? 2 : 5), sy, 4, 2);
    ctx.fillStyle = '#000';
    ctx.fillRect(sx + (f > 0 ? 6 : 3), sy + 2, 1, 1);

    // Body
    ctx.fillStyle = c.shirt;
    ctx.fillRect(sx + 2, sy + 5, 6, 4);

    // Arms
    if (this.meleeAnim > 0) {
        var armX = f > 0 ? sx + 8 : sx - 4;
        ctx.fillStyle = c.skin;
        ctx.fillRect(armX, sy + 4 + (this.meleeAnim > 4 ? -2 : 2), 4, 2);
        ctx.fillStyle = this.charDef.weapon.color || '#888';
        ctx.fillRect(armX + f * 2, sy + 3 + (this.meleeAnim > 4 ? -3 : 3), 3, 2);
    } else {
        ctx.fillStyle = c.skin;
        ctx.fillRect(sx + (f > 0 ? 8 : 0), sy + 5, 2, 3);
    }

    // Legs
    ctx.fillStyle = c.pants;
    var legOff = this.animFrame % 2 === 0 ? 0 : 1;
    ctx.fillRect(sx + 2, sy + 9, 3, 3 + legOff);
    ctx.fillRect(sx + 5, sy + 9, 3, 3 - legOff + 1);
    ctx.fillStyle = c.shoes;
    ctx.fillRect(sx + 2, sy + 12 + legOff, 3, 2);
    ctx.fillRect(sx + 5, sy + 13 - legOff, 3, 2);

    // Player indicator
    ctx.fillStyle = '#0f0';
    ctx.fillRect(sx + 4, sy - 3, 2, 2);
};

// ------ ENEMY ------
Game.enemyDefs = {
    staff: {
        name: 'Dining Staff',
        hp: 35, speed: 0.5, damage: 8,
        color: '#e8e8e8', shirtColor: '#ddd', pantsColor: '#444',
        behavior: 'patrol', attackType: 'ranged',
        attackRange: 100, attackCooldown: 80,
        projectileSpeed: 2.5, projectileColor: '#a52'
    },
    lunchLady: {
        name: 'Lunch Lady',
        hp: 50, speed: 0.4, damage: 12,
        color: '#f0c0a0', shirtColor: '#f5f5dc', pantsColor: '#666',
        behavior: 'patrol', attackType: 'melee',
        attackRange: 20, attackCooldown: 60
    },
    hallMonitor: {
        name: 'Hall Monitor',
        hp: 25, speed: 0.9, damage: 10,
        color: '#f0c0a0', shirtColor: '#2244aa', pantsColor: '#333',
        behavior: 'chase', attackType: 'melee',
        attackRange: 20, attackCooldown: 45
    }
};

Game.Enemy = function(type, x, y) {
    var def = Game.enemyDefs[type];
    this.type = type;
    this.def = def;
    this.x = x; this.y = y;
    this.w = 10; this.h = 14;
    this.vx = 0; this.vy = 0;
    this.hp = def.hp; this.maxHp = def.hp;
    this.facing = -1;
    this.onGround = false;
    this.dead = false;
    this.attackCooldown = 0;
    this.animFrame = 0; this.animTimer = 0;
    this.hitFlash = 0;
    this.patrolDir = Math.random() > 0.5 ? 1 : -1;
    this.patrolTimer = Game.utils.randInt(60, 180);
    this.activated = false;
};

Game.Enemy.prototype.update = function() {
    if (this.dead) return;

    var nearest = this.findNearestPlayer();
    var distToPlayer = nearest ? Game.utils.dist(
        this.x + this.w / 2, this.y + this.h / 2,
        nearest.x + nearest.w / 2, nearest.y + nearest.h / 2
    ) : 9999;

    if (distToPlayer < 200) this.activated = true;
    if (!this.activated) return;

    if (this.def.behavior === 'chase' && nearest && distToPlayer < 180) {
        this.facing = nearest.x > this.x ? 1 : -1;
        if (distToPlayer > this.def.attackRange * 1.2) {
            // Move toward player, but stop near attack range
            this.vx = this.def.speed * this.facing;
            if (this.onGround && this.isBlockedAhead()) this.vy = -5;
        } else {
            // Close enough — stop and face player
            this.vx *= 0.5;
        }
    } else {
        this.vx = this.def.speed * this.patrolDir * 0.5;
        this.facing = this.patrolDir;
        this.patrolTimer--;
        if (this.patrolTimer <= 0 || this.isBlockedAhead() || this.isEdgeAhead()) {
            this.patrolDir *= -1;
            this.patrolTimer = Game.utils.randInt(60, 180);
        }
    }

    if (this.attackCooldown > 0) this.attackCooldown--;
    if (nearest && distToPlayer < this.def.attackRange && this.attackCooldown <= 0) {
        this.doAttack(nearest);
        this.attackCooldown = this.def.attackCooldown;
    }

    this.vy += Game.GRAVITY;
    if (this.vy > Game.MAX_FALL) this.vy = Game.MAX_FALL;
    this.moveAndCollide();

    if (Math.abs(this.vx) > 0.2) {
        this.animTimer++;
        if (this.animTimer > 8) { this.animTimer = 0; this.animFrame = (this.animFrame + 1) % 4; }
    }
    if (this.hitFlash > 0) this.hitFlash--;
    if (this.y > Game.levels.height * Game.TILE + 50) this.dead = true;
};

Game.Enemy.prototype.findNearestPlayer = function() {
    var best = null, bestDist = Infinity;
    for (var i = 0; i < Game.state.players.length; i++) {
        var p = Game.state.players[i];
        if (!p.dead) {
            var d = Game.utils.dist(this.x, this.y, p.x, p.y);
            if (d < bestDist) { bestDist = d; best = p; }
        }
    }
    return best;
};

Game.Enemy.prototype.isBlockedAhead = function() {
    var T = Game.TILE;
    return Game.levels.isSolid(
        Math.floor((this.x + this.w / 2 + this.facing * 10) / T),
        Math.floor((this.y + this.h / 2) / T)
    );
};

Game.Enemy.prototype.isEdgeAhead = function() {
    var T = Game.TILE;
    var cx = Math.floor((this.x + this.w / 2 + this.facing * 10) / T);
    var cy = Math.floor((this.y + this.h + 2) / T);
    return !Game.levels.isSolid(cx, cy) && !Game.levels.isPlatform(cx, cy);
};

Game.Enemy.prototype.doAttack = function(target) {
    if (this.def.attackType === 'melee') {
        var box = {
            x: this.facing > 0 ? this.x + this.w : this.x - this.def.attackRange,
            y: this.y, w: this.def.attackRange, h: this.h
        };
        if (Game.utils.overlap(box, target)) target.takeDamage(this.def.damage);
    } else if (this.def.attackType === 'ranged') {
        var cx = this.x + this.w / 2, cy = this.y + this.h / 2;
        var dx = target.x + target.w / 2 - cx;
        var dy = target.y + target.h / 2 - cy;
        var len = Math.sqrt(dx * dx + dy * dy);
        if (len > 0) { dx /= len; dy /= len; }
        Game.state.projectiles.push(new Game.Projectile(
            cx + this.facing * 6, cy,
            dx * (this.def.projectileSpeed || 3), dy * (this.def.projectileSpeed || 3),
            { damage: this.def.damage, color: this.def.projectileColor || '#f80',
              size: 3, owner: 'enemy', life: 90 }
        ));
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
    var left = Math.floor(this.x / T), right = Math.floor((this.x + this.w - 1) / T);
    var top = Math.floor(this.y / T), bot = Math.floor((this.y + this.h - 1) / T);
    for (var ty = top; ty <= bot; ty++)
        for (var tx = left; tx <= right; tx++)
            if (Game.levels.isSolid(tx, ty)) {
                if (this.vx > 0) this.x = tx * T - this.w;
                else if (this.vx < 0) this.x = (tx + 1) * T;
                this.vx = 0;
            }

    this.y += this.vy;
    this.onGround = false;
    left = Math.floor(this.x / T); right = Math.floor((this.x + this.w - 1) / T);
    top = Math.floor(this.y / T); bot = Math.floor((this.y + this.h - 1) / T);
    for (var ty = top; ty <= bot; ty++)
        for (var tx = left; tx <= right; tx++)
            if (Game.levels.isSolid(tx, ty)) {
                if (this.vy > 0) { this.y = ty * T - this.h; this.onGround = true; }
                else if (this.vy < 0) this.y = (ty + 1) * T;
                this.vy = 0;
            }

    if (this.vy >= 0) {
        left = Math.floor(this.x / T); right = Math.floor((this.x + this.w - 1) / T);
        var footTy = Math.floor((this.y + this.h) / T);
        for (var tx = left; tx <= right; tx++)
            if (Game.levels.isPlatform(tx, footTy)) {
                var platTop = footTy * T;
                if (this.y + this.h >= platTop && this.y + this.h <= platTop + 8) {
                    this.y = platTop - this.h; this.vy = 0; this.onGround = true;
                }
            }
    }
};

Game.Enemy.prototype.draw = function(ctx, cam) {
    if (this.dead) return;
    var sx = Math.floor(this.x - cam.x), sy = Math.floor(this.y - cam.y);
    var f = this.facing;

    if (this.hitFlash > 0) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(sx, sy, this.w, this.h);
        return;
    }

    ctx.fillStyle = this.def.color;
    ctx.fillRect(sx + 2, sy, 6, 5);
    ctx.fillStyle = '#f00';
    ctx.fillRect(sx + (f > 0 ? 6 : 3), sy + 2, 1, 1);
    ctx.fillStyle = this.def.shirtColor;
    ctx.fillRect(sx + 1, sy + 5, 8, 4);
    ctx.fillStyle = this.def.pantsColor;
    var legOff = this.animFrame % 2 === 0 ? 0 : 1;
    ctx.fillRect(sx + 2, sy + 9, 3, 3 + legOff);
    ctx.fillRect(sx + 5, sy + 9, 3, 3 - legOff + 1);

    if (this.hp < this.maxHp) {
        var hpPct = this.hp / this.maxHp;
        ctx.fillStyle = '#300';
        ctx.fillRect(sx, sy - 4, this.w, 2);
        ctx.fillStyle = hpPct > 0.5 ? '#0f0' : (hpPct > 0.25 ? '#ff0' : '#f00');
        ctx.fillRect(sx, sy - 4, Math.ceil(this.w * hpPct), 2);
    }
};
