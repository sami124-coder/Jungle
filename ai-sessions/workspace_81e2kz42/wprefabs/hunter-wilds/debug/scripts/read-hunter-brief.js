const h = require('./helpers.js');
const s = h.flatten(await h.readHunter());
return { state: s.state, anim: s.anim, pos: s.pos, gy: s.groundY, blocked: s.blockedCount, player: s.player, playerGrounded: s.playerGrounded };
