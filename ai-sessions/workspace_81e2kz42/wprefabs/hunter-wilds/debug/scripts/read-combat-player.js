const h = require('./helpers.js');
return { combat: await h.readCombat(), player: await h.readPlayer() };
