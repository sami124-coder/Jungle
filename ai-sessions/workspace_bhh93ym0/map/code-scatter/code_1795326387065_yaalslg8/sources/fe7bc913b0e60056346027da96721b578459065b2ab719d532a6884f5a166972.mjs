// Metres, Y up; X/Z in [-128, 128]. Unity Top/Side45/Front45 are perspective views.
// Read current positions from this catalogue; Unity preview edges are not exact map coordinates.
// terrainColor.png locates real roads; terrainSemantic.png labels ground. Both cover the map: right +X, down +Z.
// isFallbackPlaceholder 为中性占位，只能移动，须保留尺寸、朝向和数量；不能据此外观推断目标功能已完成。
// Editable instances: id; asset type; position; current local sizeMeters; unscaled modelSizeMeters; initial yawDegrees.
// __scene.measureInstance(id) returns exact current sizeMeters, modelSizeMeters, localBounds and rotated worldBounds.
// __scene.measureGrounding(id, options?) 只读测量最终占地的高差、最大空隙/埋入和建议 deltaY。
// __scene.groundInstance(id, options?) 仅用于已确认的普通落地建筑；返回 applied/status/before/after，不处理桥梁或水上建筑。
// Resize with uniformSize:{axis:"x",meters:12} to restore original model proportions, not the initial stretched proportions.
// denseGeometry categories remain editable: __scene.findInstancesByAssetType(assetType) returns ALL current editable instances.
// Their listed instances are samples, not a target count. Inspect positions and reference images before removing duplicates.
export function createScene(THREE) {
  const scene = __scene.loadInitialScene();
  // Apply changes with placeInstance(THREE, id, { positionXZ, uniformSize, yawDegrees, support }).
  // positionXZ/uniformSize preserve bottom clearance by default; support:{clearance:0} grounds a confirmed ground object.
  // Elevated structures can use support:{localPoint:[x,y,z],worldHeight:y}; do not snap bridge bottoms to riverbeds.
  // 普通建筑最终变换后用 groundInstance(id,{mode:"lowestTerrain"}) 接触占地下最低点，不自动加地基；埋入超过高度15%不调整。省略 mode 为旧小缝模式，勿混用限制。
  return scene;
}
