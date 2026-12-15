# 调试记录

## 调试目标

prefabId：crystal-wolf-animated
本轮任务：真实运行验证 14 个动作按钮、状态文字、单次动作回落、Defeat 锁定/复位、Sleep 循环退出、循环动作持续播放与快速重复点击。仅诊断，不修改正式内容、不归档。

## 问题判断依据

用户要求逐项验证：
1. 初始 Idle，状态文字“当前动作：Idle”，呼吸/尾巴轻微动作。
2. 依次点击 Idle、Walk、Run、Sprint、LookAround、Howl、Alert、Growl、Bite、Pounce、Jump、HitReaction、Defeat、Sleep，每次切换成功、文字同步、无网格撕裂/穿地/脚悬空。
3. 单次动作（LookAround、Howl、Alert、Growl、Bite、Pounce、Jump、HitReaction）结束自动回 Idle；HitReaction 从 Walk/Run/Sprint 触发则回原循环动作。
4. Defeat 保持倒地最终帧；点击 Idle 复位并重播 Idle。
5. Sleep 循环，点击 Idle 退出。
6. Walk/Run/Sprint 持续循环，首尾无明显跳变。
7. 连续快速点击与重复同按钮无报错、无监听重复、无状态错乱。

## 1. 初始状态与默认 Idle

### 状态

待检查

### 结果与证据

### 修改与归档

无

### 待验证

## 2. 14 个按钮逐一切换与状态文字

### 状态

待检查

### 结果与证据

### 修改与归档

无

### 待验证

## 3. 单次动作自动回落 / HitReaction 回原循环

### 状态

待检查

### 结果与证据

### 修改与归档

无

### 待验证

## 4. Defeat 保持与 Idle 复位

### 状态

待检查

### 结果与证据

### 修改与归档

无

### 待验证

## 5. Sleep 循环与 Idle 退出

### 状态

待检查

### 结果与证据

### 修改与归档

无

### 待验证

## 6. Walk/Run/Sprint 持续循环与首尾衔接

### 状态

待检查

### 结果与证据

### 修改与归档

无

### 待验证

## 7. 快速/重复点击稳定性

### 状态

待检查

### 结果与证据

### 修改与归档

无

### 待验证

## 8. 控制台错误与日志

### 状态

待检查

### 结果与证据

### 修改与归档

无

### 待验证
