// ============================================================
// UTILS - Math helpers, collision, constants
// ============================================================
var Game = Game || {};

Game.TILE = 16;
Game.WIDTH = 640;
Game.HEIGHT = 360;
Game.GRAVITY = 0.55;
Game.MAX_FALL = 10;

Game.utils = {
    clamp: function(val, min, max) {
        return Math.max(min, Math.min(max, val));
    },

    lerp: function(a, b, t) {
        return a + (b - a) * t;
    },

    dist: function(x1, y1, x2, y2) {
        var dx = x2 - x1, dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy);
    },

    rand: function(min, max) {
        return Math.random() * (max - min) + min;
    },

    randInt: function(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    },

    randChoice: function(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    },

    // AABB overlap test
    overlap: function(a, b) {
        return a.x < b.x + b.w &&
               a.x + a.w > b.x &&
               a.y < b.y + b.h &&
               a.y + a.h > b.y;
    },

    // Point inside rect
    pointInRect: function(px, py, r) {
        return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
    },

    // Screen shake helper
    shake: { x: 0, y: 0, intensity: 0, duration: 0 },

    addShake: function(intensity, duration) {
        this.shake.intensity = Math.max(this.shake.intensity, intensity);
        this.shake.duration = Math.max(this.shake.duration, duration);
    },

    updateShake: function() {
        if (this.shake.duration > 0) {
            this.shake.x = Game.utils.rand(-this.shake.intensity, this.shake.intensity);
            this.shake.y = Game.utils.rand(-this.shake.intensity, this.shake.intensity);
            this.shake.duration--;
            this.shake.intensity *= 0.9;
        } else {
            this.shake.x = 0;
            this.shake.y = 0;
        }
    }
};
