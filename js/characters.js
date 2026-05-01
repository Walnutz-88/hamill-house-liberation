// ============================================================
// CHARACTERS - Playable character definitions
// ============================================================
Game.characters = [
    {
        id: 'noah',
        name: 'Noah "Nic Lord" Kelly',
        desc: 'Zyn tins of fury',
        speed: 3.2,
        jumpPower: 8.0,
        hp: 100,
        // Colors for pixel sprite
        colors: {
            skin: '#f5c6a0',
            hair: '#5a3a1a',
            shirt: '#2d8c3c',
            pants: '#1a5c2a',
            shoes: '#333'
        },
        weapon: {
            type: 'projectile',
            name: 'Zyn Tin',
            damage: 25,
            speed: 7,
            cooldown: 12,
            color: '#8fd',
            size: 4,
            gravity: 0
        },
        special: {
            type: 'grenade',
            name: 'Mega Zyn',
            damage: 60,
            speed: 5,
            cooldown: 90,
            color: '#0f8',
            size: 5,
            blastRadius: 40,
            gravity: 0.2
        }
    },
    {
        id: 'charlie',
        name: 'Charlie "Brewski" Scharf',
        desc: 'Hold my beer',
        speed: 2.8,
        jumpPower: 7.5,
        hp: 130,
        colors: {
            skin: '#f5c6a0',
            hair: '#8b6914',
            shirt: '#c0392b',
            pants: '#2c3e50',
            shoes: '#222'
        },
        weapon: {
            type: 'melee',
            name: 'Beer Can Smash',
            damage: 35,
            range: 20,
            cooldown: 18,
            color: '#daa520',
            swingArc: 0.8
        },
        special: {
            type: 'grenade',
            name: 'Exploding Brewski',
            damage: 70,
            speed: 4,
            cooldown: 100,
            color: '#daa520',
            size: 5,
            blastRadius: 48,
            gravity: 0.18
        }
    },
    {
        id: 'michael',
        name: 'Michael "Balloon Boy" Keefe',
        desc: 'Water warfare specialist',
        speed: 3.0,
        jumpPower: 7.8,
        hp: 90,
        colors: {
            skin: '#f5c6a0',
            hair: '#2c1a0e',
            shirt: '#2980b9',
            pants: '#34495e',
            shoes: '#333'
        },
        weapon: {
            type: 'projectile',
            name: 'Water Condom',
            damage: 20,
            speed: 5,
            cooldown: 15,
            color: '#5bf',
            size: 5,
            gravity: 0.15 // arcs
        },
        special: {
            type: 'burst',
            name: 'Balloon Barrage',
            damage: 15,
            speed: 5,
            cooldown: 80,
            color: '#5bf',
            size: 4,
            count: 5,
            gravity: 0.12,
            spread: 0.4
        }
    },
    {
        id: 'ryder',
        name: 'Ryder "The Driver" Besse',
        desc: 'Fore!',
        speed: 3.0,
        jumpPower: 7.5,
        hp: 110,
        colors: {
            skin: '#f5c6a0',
            hair: '#c8a96e',
            shirt: '#ecf0f1',
            pants: '#27ae60',
            shoes: '#7f8c8d'
        },
        weapon: {
            type: 'melee',
            name: 'Golf Club Drive',
            damage: 45,
            range: 24,
            cooldown: 22,
            color: '#bdc3c7',
            swingArc: 1.0
        },
        special: {
            type: 'projectile',
            name: 'Golf Ball',
            damage: 55,
            speed: 10,
            cooldown: 60,
            color: '#fff',
            size: 3,
            gravity: 0,
            piercing: true
        }
    }
];
