// ============================================================
// PARTICLES - Visual effects system
// ============================================================
Game.particles = {
    list: [],

    spawn: function(x, y, opts) {
        opts = opts || {};
        var count = opts.count || 5;
        for (var i = 0; i < count; i++) {
            this.list.push({
                x: x,
                y: y,
                vx: Game.utils.rand(opts.vxMin || -3, opts.vxMax || 3),
                vy: Game.utils.rand(opts.vyMin || -4, opts.vyMax || 0),
                life: opts.life || Game.utils.randInt(15, 30),
                maxLife: opts.life || 30,
                size: opts.size || Game.utils.rand(1, 3),
                color: opts.color || '#ff0',
                gravity: opts.gravity !== undefined ? opts.gravity : 0.15,
                friction: opts.friction || 0.98
            });
        }
    },

    explosion: function(x, y, color) {
        this.spawn(x, y, {
            count: 12,
            vxMin: -5, vxMax: 5,
            vyMin: -6, vyMax: 2,
            life: 25,
            size: 3,
            color: color || '#f80'
        });
        this.spawn(x, y, {
            count: 8,
            vxMin: -3, vxMax: 3,
            vyMin: -4, vyMax: 1,
            life: 15,
            size: 2,
            color: '#ff0'
        });
    },

    blood: function(x, y, dir) {
        this.spawn(x, y, {
            count: 6,
            vxMin: dir * 1, vxMax: dir * 4,
            vyMin: -3, vyMax: 0,
            life: 20,
            size: 2,
            color: '#c00'
        });
    },

    debris: function(x, y, color) {
        this.spawn(x, y, {
            count: 6,
            vxMin: -3, vxMax: 3,
            vyMin: -5, vyMax: -1,
            life: 30,
            size: 3,
            color: color || '#888'
        });
    },

    impact: function(x, y, color) {
        this.spawn(x, y, {
            count: 4,
            vxMin: -2, vxMax: 2,
            vyMin: -2, vyMax: 2,
            life: 10,
            size: 2,
            color: color || '#fff',
            gravity: 0
        });
    },

    update: function() {
        for (var i = this.list.length - 1; i >= 0; i--) {
            var p = this.list[i];
            p.vx *= p.friction;
            p.vy += p.gravity;
            p.x += p.vx;
            p.y += p.vy;
            p.life--;
            if (p.life <= 0) {
                this.list.splice(i, 1);
            }
        }
    },

    draw: function(ctx, cam) {
        for (var i = 0; i < this.list.length; i++) {
            var p = this.list[i];
            var alpha = p.life / p.maxLife;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.fillRect(
                Math.floor(p.x - cam.x),
                Math.floor(p.y - cam.y),
                Math.ceil(p.size),
                Math.ceil(p.size)
            );
        }
        ctx.globalAlpha = 1;
    },

    clear: function() {
        this.list = [];
    }
};
