// ============================================================
// INPUT - Keyboard handling for 1-2 players
// ============================================================
Game.input = {
    keys: {},
    justPressed: {},
    prevKeys: {},

    init: function() {
        var self = this;
        window.addEventListener('keydown', function(e) {
            self.keys[e.key.toLowerCase()] = true;
            e.preventDefault();
        });
        window.addEventListener('keyup', function(e) {
            self.keys[e.key.toLowerCase()] = false;
            e.preventDefault();
        });
    },

    update: function() {
        for (var k in this.keys) {
            this.justPressed[k] = this.keys[k] && !this.prevKeys[k];
        }
        this.prevKeys = {};
        for (var k in this.keys) {
            this.prevKeys[k] = this.keys[k];
        }
    },

    isDown: function(key) {
        return !!this.keys[key];
    },

    wasPressed: function(key) {
        return !!this.justPressed[key];
    },

    // Player 1: WASD + F (shoot) + G (special)
    // Player 2: Arrows + . (shoot) + / (special)
    getPlayerInput: function(playerNum) {
        if (playerNum === 0) {
            return {
                left: this.isDown('a'),
                right: this.isDown('d'),
                up: this.isDown('w'),
                down: this.isDown('s'),
                jump: this.wasPressed('w'),
                shoot: this.wasPressed('f'),
                special: this.wasPressed('g')
            };
        } else {
            return {
                left: this.isDown('arrowleft'),
                right: this.isDown('arrowright'),
                up: this.isDown('arrowup'),
                down: this.isDown('arrowdown'),
                jump: this.wasPressed('arrowup'),
                shoot: this.wasPressed('.'),
                special: this.wasPressed('/')
            };
        }
    }
};
