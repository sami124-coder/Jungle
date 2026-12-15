import { heightAt, WATER_LEVEL, LAKE } from "./terrain.js";
for (let r=0;r<=28;r+=0.5){ const h=heightAt(LAKE.x+r,LAKE.z); if(r>15) console.log(r.toFixed(1), h.toFixed(3), h<WATER_LEVEL?"under":"ABOVE"); }
