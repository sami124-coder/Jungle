import { heightAt, slopeAt, WATER_LEVEL, LAKE, HILL, PATROL, lakeDistanceAt } from "./terrain.js";
const pts = [[0,0],[0,55],[0,58],[10,55],[-10,55],[0,45],[0,30],[45,60],[20,40],[80,0],[-45,5],[-30,5],[-70,0],[0,-60],[0,-85],[85,85],[-85,-85]];
for (const [x,z] of pts) console.log(`(${x},${z}) h=${heightAt(x,z).toFixed(3)} slope=${slopeAt(x,z).toFixed(3)} deg=${(Math.atan(slopeAt(x,z))*180/Math.PI).toFixed(1)}`);
let min=99,max=-99,maxSlope=0,maxAt=null;
for(let x=-90;x<=90;x+=1){for(let z=-90;z<=90;z+=1){const h=heightAt(x,z);if(h<min)min=h;if(h>max)max=h;const s=slopeAt(x,z);if(s>maxSlope){maxSlope=s;maxAt=[x,z];}}}
console.log("min",min.toFixed(2),"max",max.toFixed(2),"maxSlopeDeg",(Math.atan(maxSlope)*180/Math.PI).toFixed(1),maxAt);
console.log("lake center depth", (heightAt(LAKE.x,LAKE.z)-WATER_LEVEL).toFixed(2));
console.log("shore at 19.5", heightAt(LAKE.x+19.5,LAKE.z).toFixed(3), "water", WATER_LEVEL);
console.log("patrol", PATROL, heightAt(PATROL.x,PATROL.z));
console.log("hill", HILL, heightAt(HILL.x,HILL.z));
