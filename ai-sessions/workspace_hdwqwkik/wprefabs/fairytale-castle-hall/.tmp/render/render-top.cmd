@echo off
chcp 65001 >nul
cd /d "%~dp0..\..\..\.."
node "C:\Users\Administrator\AppData\Local\Programs\造世界编辑器\resources\addon\agent-runtime\skills\resource-generation\model\scripts\inspect-model.mjs" --model-path wprefabs/fairytale-castle-hall/.tmp/render/model.glb --nodes --max-depth 1 --render --render-options "{\"views\":[\"+Y\",\"oblique\"],\"focus\":{\"center\":[0,6,0],\"radius\":18}}"
