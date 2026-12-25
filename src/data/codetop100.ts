import type { RoadmapSection } from '../types';

export const CODETOP_HOME_URL = 'https://codetop.cc/home';

export const CODETOP100_ROADMAP: RoadmapSection[] = [
  {
    id: 'codetop-01-20',
    title: 'Top 1 ~ 20 · 大厂面试必背',
    subtitle: '字节、腾讯、阿里、美团最高频手撕原题，建议做到盲写零失误',
    problemIds: [
      3, 206, 146, 215, 25, 15, 53, 912, 21, 1,
      5, 102, 33, 200, 121, 20, 141, 46, 236, 88,
    ],
  },
  {
    id: 'codetop-21-40',
    title: 'Top 21 ~ 40 · 极高频手撕',
    subtitle: '链表变体、锯齿层序、大数相加、接雨水与经典 DP 高频题',
    problemIds: [
      103, 92, 54, 160, 23, 415, 300, 143, 42, 142,
      124, 19, 56, 72, 94, 1143, 704, 199, 93, 232,
    ],
  },
  {
    id: 'codetop-41-60',
    title: 'Top 41 ~ 60 · 高频核心',
    subtitle: '二分边界、排序链表、字符串解析、滑动窗口与回溯高频',
    problemIds: [
      82, 4, 69, 31, 148, 8, 22, 70, 2, 239,
      165, 41, 76, 55, 128, 78, 34, 104, 32, 139,
    ],
  },
  {
    id: 'codetop-61-80',
    title: 'Top 61 ~ 80 · 常考进阶',
    subtitle: '二叉树构造与序列化、矩阵操作、计算器与概率采样经典题',
    problemIds: [
      110, 101, 152, 74, 112, 105, 39, 48, 240, 198,
      73, 129, 234, 297, 151, 43, 155, 394, 227, 470,
    ],
  },
  {
    id: 'codetop-81-100',
    title: 'Top 81 ~ 100 · 高频补充',
    subtitle: '峰值查找、最大数、最大正方形、图论拓扑与字符串校验',
    problemIds: [
      162, 179, 221, 113, 662, 14, 98, 11, 122, 543,
      226, 322, 62, 64, 138, 79, 207, 208, 718, 468,
    ],
  },
];

export const CODETOP100_PROBLEM_IDS: number[] = CODETOP100_ROADMAP.flatMap(
  (s) => s.problemIds
);

export const CODETOP100_PROBLEM_SET: Set<number> = new Set(CODETOP100_PROBLEM_IDS);

export const CODETOP100_RANK_MAP: Record<number, number> = Object.fromEntries(
  CODETOP100_PROBLEM_IDS.map((id, idx) => [id, idx + 1])
);
