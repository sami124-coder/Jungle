// 诊断：屏幕尺寸、摇杆控件位置、动画器信息、骨骼清单
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
const model = h.findModel();

function screenRect(go) {
  const rt = go.GetComponent(puer.$typeof(UE.RectTransform));
  if (rt == null) return null;
  const corners = new UE.Vector3[4];
  rt.GetWorldCorners(corners);
  const pts = [];
  for (let i = 0; i < 4; i++) {
    const sp = UE.Camera.main != null ? UE.Camera.main.WorldToScreenPoint(corners.get_Item(i)) : null;
    pts.push(sp ? { x: Math.round(sp.x), y: Math.round(sp.y) } : null);
  }
  const c = rt.TransformPoint(new UE.Vector3(rt.rect.center.x, rt.rect.center.y, 0));
  const sc = UE.Camera.main != null ? UE.Camera.main.WorldToScreenPoint(c) : null;
  return { corners: pts, center: sc ? { x: Math.round(sc.x), y: Math.round(sc.y) } : null };
}

const roots = [];
function walk(go, depth) {
  if (depth > 8) return;
  const n = go.name.toLowerCase();
  if (/stick|joystick|摇杆|跳跃|jump|btn/.test(n)) {
    roots.push({ name: go.name, depth, active: go.activeInHierarchy, rect: screenRect(go) });
  }
  for (let i = 0; i < go.transform.childCount; i++) walk(go.transform.GetChild(i).gameObject, depth + 1);
}
const scene = UE.SceneManagement.SceneManager.GetActiveScene();
const all = scene.GetRootGameObjects();
for (let i = 0; i < all.Length; i++) walk(all.get_Item(i), 0);

const sks = model.GetComponentsInChildren(puer.$typeof(UE.SkinnedMeshRenderer), true);
const sk = sks.get_Item(0);
const bones = [];
for (let i = 0; i < sk.bones.Length; i++) {
  const b = sk.bones.get_Item(i);
  const p = b.position;
  bones.push({ i, name: b.name, y: +p.y.toFixed(3), worldYaw: +b.eulerAngles.y.toFixed(1) });
}

let ugcInfo = null;
try {
  const ugcType = puer.$typeof(CS.ModularAnim.Runtime.UGCAnimator);
  const ugc = model.GetComponent(ugcType);
  if (ugc != null) {
    ugcInfo = { enabled: ugc.enabled, hasController: ugc.Controller != null, type: ugc.GetType().Name };
    const names = [];
    for (const m of ['Clips', 'ClipNames', 'Animations']) {
      try {
        const v = ugc[m];
        if (v != null && typeof v.Length === 'number') {
          for (let i = 0; i < v.Length; i++) names.push({ m, i, name: String(v.get_Item(i)) });
        }
      } catch (e) { }
    }
    ugcInfo.members = names;
  }
} catch (e) { ugcInfo = { error: String(e) }; }

return {
  screen: { w: UE.Screen.width, h: UE.Screen.height },
  actor: { pos: h.v3(actor.position) },
  ui: roots,
  boneCount: sk.bones.Length,
  bones,
  ugcInfo,
};
