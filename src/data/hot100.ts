import type { RoadmapSection } from '../types';

export const HOT100_ROADMAP: RoadmapSection[] = [
  {
    id: 'hot-01-hash',
    title: '哈希',
    subtitle: '空间换时间，O(1) 查找与分组',
    problemIds: [1, 49, 128],
  },
  {
    id: 'hot-02-two-pointers',
    title: '双指针',
    subtitle: '同向快慢指针与相向夹逼',
    problemIds: [283, 11, 15, 42],
  },
  {
    id: 'hot-03-sliding-window',
    title: '滑动窗口',
    subtitle: '连续子串/子数组动态维护',
    problemIds: [3, 438],
  },
  {
    id: 'hot-04-substring',
    title: '子串',
    subtitle: '前缀和 + 哈希、单调队列与覆盖窗口',
    problemIds: [560, 239, 76],
  },
  {
    id: 'hot-05-array',
    title: '普通数组',
    subtitle: '区间合并、原地哈希与前后缀乘积',
    problemIds: [53, 56, 189, 238, 41],
  },
  {
    id: 'hot-06-matrix',
    title: '矩阵',
    subtitle: '原地标记、模拟遍历与有序矩阵搜索',
    problemIds: [73, 54, 48, 240],
  },
  {
    id: 'hot-07-linked-list',
    title: '链表',
    subtitle: '高频面试链表操作与 LRU 缓存设计',
    problemIds: [160, 206, 234, 141, 142, 21, 2, 19, 24, 25, 138, 148, 23, 146],
  },
  {
    id: 'hot-08-binary-tree',
    title: '二叉树',
    subtitle: '递归思维、BST 性质、前中序构造与路径和',
    problemIds: [94, 104, 226, 101, 543, 102, 108, 98, 230, 199, 114, 105, 437, 236, 124],
  },
  {
    id: 'hot-09-graph',
    title: '图论',
    subtitle: '网格搜索、多源 BFS、拓扑排序与字典树',
    problemIds: [200, 994, 207, 208],
  },
  {
    id: 'hot-10-backtracking',
    title: '回溯',
    subtitle: '排列组合、括号生成、网格搜索与棋盘',
    problemIds: [46, 78, 17, 39, 22, 79, 131, 51],
  },
  {
    id: 'hot-11-binary-search',
    title: '二分查找',
    subtitle: '边界二分、旋转有序数组与第 K 小',
    problemIds: [35, 74, 34, 33, 153, 4],
  },
  {
    id: 'hot-12-stack',
    title: '栈',
    subtitle: '括号匹配、辅助最小栈、解码与单调栈',
    problemIds: [20, 155, 394, 739, 84],
  },
  {
    id: 'hot-13-heap',
    title: '堆',
    subtitle: 'Top K 与对顶堆维护动态中位数',
    problemIds: [215, 347, 295],
  },
  {
    id: 'hot-14-greedy',
    title: '贪心算法',
    subtitle: '一次遍历维护最值与区间覆盖',
    problemIds: [121, 55, 45, 763],
  },
  {
    id: 'hot-15-dp',
    title: '动态规划',
    subtitle: '一维 DP、背包模型、子序列与乘积最值',
    problemIds: [70, 118, 198, 279, 322, 139, 300, 152, 416, 32],
  },
  {
    id: 'hot-16-multi-dp',
    title: '多维动态规划',
    subtitle: '网格路径、回文子串、公共子序列与编辑距离',
    problemIds: [62, 64, 5, 1143, 72],
  },
  {
    id: 'hot-17-tricks',
    title: '技巧',
    subtitle: '位运算、摩尔投票、荷兰国旗与原地判环',
    problemIds: [136, 169, 75, 31, 287],
  },
];

export const HOT100_PROBLEM_IDS: number[] = HOT100_ROADMAP.flatMap((s) => s.problemIds);
export const HOT100_PROBLEM_SET: Set<number> = new Set(HOT100_PROBLEM_IDS);
