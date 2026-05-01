// ============================================================
// INPUT - Keyboard + Mouse handling (single player)
// ============================================================
Game.input = {
    keys: {},
    justPressed: {},
    prevKeys: {},

    mouse: {
        x: 0,
        y: 0,
        leftDown: false,
        rightDown: false,
        leftPressed: false,
        rightPressed: false,
        prevLeft: false,
        prevRight: false
    },

    init: function(canvas) {
        var self = this;
        this.canvas = canvas;

        window.addEventListener('keydown', function(e) {
            var key = e.key === ' ' ? 'space' : e.key.toLowerCase();
            if (['a','d','w','s','space','e','escape','enter'].indexOf(key) !== -1) {
                e.preventDefault();
            }
            self.keys[key] = true;
        });
        window.addEventListener('keyup', function(e) {
            var key = e.key === ' ' ? 'space' : e.key.toLowerCase();
            self.keys[key] = false;
        });

        canvas.addEventListener('mousemove', function(e) {
            self._updateMousePos(e);
        });
        canvas.addEventListener('mousedown', function(e) {
            e.preventDefault();
            if (e.button === 0) self.mouse.leftDown = true;
            if (e.button === 2) self.mouse.rightDown = true;
            self._updateMousePos(e);
        });
        canvas.addEventListener('mouseup', function(e) {
            if (e.button === 0) self.mouse.leftDown = false;
            if (e.button === 2) self.mouse.rightDown = false;
        });
        canvas.addEventListener('contextmenu', function(e) {
            e.preventDefault();
        });
    },

    _updateMousePos: function(e) {
        var rect = this.canvas.getBoundingClientRect();
        this.mouse.x = (e.clientX - rect.left) / (rect.width / Game.WIDTH);
        this.mouse.y = (e.clientY - rect.top) / (rect.height / Game.HEIGHT);
    },

    update: function() {
        for (var k in this.keys) {
            this.justPressed[k] = this.keys[k] && !this.prevKeys[k];
        }
        this.prevKeys = {};
        for (var k in this.keys) {
            this.prevKeys[k] = this.keys[k];
        }
        this.mouse.leftPressed = this.mouse.leftDown && !this.mouse.prevLeft;
        this.mouse.rightPressed = this.mouse.rightDown && !this.mouse.prevRight;
        this.mouse.prevLeft = this.mouse.leftDown;
        this.mouse.prevRight = this.mouse.rightDown;
    },

    // Clear single-fire states so they don't re-trigger on subsequent ticks
    consumePressed: function() {
        for (var k in this.justPressed) this.justPressed[k] = false;
        this.mouse.leftPressed = false;
        this.mouse.rightPressed = false;
    },

    isDown: function(key) {
        return !!this.keys[key];
    },

    wasPressed: function(key) {
        return !!this.justPressed[key];
    },

    // A/D move, Space jump, Left Click attack, E special
    getPlayerInput: function() {
        return {
            left: this.isDown('a'),
            right: this.isDown('d'),
            jump: this.wasPressed('space'),
            jumpHeld: this.isDown('space'),
            shoot: this.mouse.leftPressed,
            special: this.wasPressed('e')
        };
    }
};
