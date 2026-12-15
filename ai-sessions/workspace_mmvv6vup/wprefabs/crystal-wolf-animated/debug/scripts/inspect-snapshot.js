const h = require('./helpers.js');
const { hostKey } = await h.getBindings();
const out = { calls: [] };
for (let i = 0; i < 3; i++) {
  try {
    const s = await h.snapshot(hostKey);
    out.calls.push({ ok: true, frame: s.frame, poseFound: s.pose.found, bones: s.pose.found ? Object.keys(s.pose.bones) : [] });
  } catch (e) {
    out.calls.push({ ok: false, error: String(e), stack: e && e.stack ? String(e.stack) : null });
  }
  await awaitFrames(1);
}
return out;
