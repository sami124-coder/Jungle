const root = "n1";
const eulerQ = (xDeg, yDeg) => {
  const x = xDeg * Math.PI / 360;
  const y = yDeg * Math.PI / 360;
  return {
    x: Math.cos(y) * Math.sin(x),
    y: Math.sin(y) * Math.cos(x),
    z: -Math.sin(y) * Math.sin(x),
    w: Math.cos(y) * Math.cos(x)
  };
};

const makeLight = async (name, pos, rotDeg, values) => {
  const node = await scene.nodes.create({ name, parent: root });
  await scene.transforms.set({
    nodes: [node],
    space: "local",
    scope: "node-only",
    value: { position: pos, rotation: eulerQ(rotDeg[0], rotDeg[1]) }
  });
  await scene.components.add({ nodes: [node], type: "lightData", values });
  return node;
};

const point = (r, g, b, intensity, range) => ({
  type: 2,
  color: { r, g, b, a: 1 },
  intensity,
  range,
  innerSpotAngle: 0,
  outerSpotAngle: 0
});

const dir = (r, g, b, intensity) => ({
  type: 1,
  color: { r, g, b, a: 1 },
  intensity,
  range: 0,
  innerSpotAngle: 0,
  outerSpotAngle: 0
});

const moon = await makeLight("月光_主光", { x: 0, y: 12, z: 0 }, [52, -32], dir(0.55, 0.68, 1.0, 0.9));
const fill = await makeLight("月光_补光", { x: 0, y: 10, z: 0 }, [34, 148], dir(0.55, 0.52, 0.9, 0.32));
const poolLight = await makeLight("池心蓝光", { x: 0, y: 1.1, z: 0 }, [90, 0], point(0.35, 0.7, 1.0, 2.4, 10));
const pavilionLight = await makeLight("亭内暖光", { x: 0, y: 2.7, z: 11.9 }, [90, 0], point(1.0, 0.76, 0.42, 2.0, 7));
const northStairLight = await makeLight("北阶暖光", { x: 0, y: 1.9, z: 9.3 }, [90, 0], point(1.0, 0.74, 0.42, 1.2, 5));
const southLandingLight = await makeLight("南落台暖光", { x: 0, y: -0.7, z: -14.0 }, [90, 0], point(1.0, 0.74, 0.42, 1.6, 6));
const eastLight = await makeLight("东步道暖光", { x: 7.8, y: 1.5, z: 0.5 }, [90, 0], point(1.0, 0.76, 0.44, 1.1, 6));
const westLight = await makeLight("西步道暖光", { x: -7.8, y: 1.5, z: 0.5 }, [90, 0], point(1.0, 0.76, 0.44, 1.1, 6));

return { moon, fill, poolLight, pavilionLight, northStairLight, southLandingLight, eastLight, westLight };