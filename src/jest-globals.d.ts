// 显式引入 Jest 的全局类型声明（describe/it/expect 等）。
// 由于本项目 tsconfig 使用 moduleResolution: "bundler" 且 exclude 了 node_modules，
// TypeScript 对 @types/jest 的自动 typeRoots 扫描在该组合下不生效，
// 通过三斜线指令显式引用可绕开该限制，且不会影响其他 @types 包的正常加载。
/// <reference types="jest" />
