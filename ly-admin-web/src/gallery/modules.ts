import type { Component } from 'vue';

// 文件只来自本项目构建期白名单。路由参数不能指向任意源码。
export const examples = import.meta.glob<Component>('./examples/*Example.vue', { import: 'default' });
export const sources = import.meta.glob<string>('./examples/*Example.vue', { query: '?raw', import: 'default' });
export const fileFor = (id: string) => `./examples/${id}Example.vue`;
