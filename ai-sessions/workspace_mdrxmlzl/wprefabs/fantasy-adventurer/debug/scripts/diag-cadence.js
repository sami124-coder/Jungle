// 诊断：预览窗口真实帧步长（墙钟/游戏时间/dt/timeScale 影响）
const UE = CS.UnityEngine;
const out = [];
for (const ts of [1, 0.2, 0.05]) {
  UE.Time.timeScale = ts;
  await awaitFrames(2);
  const rows = [];
  for (let i = 0; i < 5; i++) {
    const w0 = Date.now();
    const g0 = UE.Time.time, f0 = UE.Time.frameCount;
    await awaitFrames(1);
    rows.push({
      wall: Date.now() - w0,
      dt: +(UE.Time.time - g0).toFixed(4),
      df: UE.Time.frameCount - f0,
      unscaled: +UE.Time.unscaledDeltaTime.toFixed(4),
    });
  }
  out.push({ timeScale: ts, maxDelta: UE.Time.maximumDeltaTime, captureDelta: UE.Time.captureDeltaTime, rows });
}
UE.Time.timeScale = 1;
await awaitFrames(2);
return out;
