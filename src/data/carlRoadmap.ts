import type { RoadmapSection } from '../types';

export const CARL_ROADMAP: RoadmapSection[] = [
  {
    id: 'carl-01-array',
    title: '01. 数组',
    subtitle: '二分查找边界、快慢双指针、滑动窗口与循环不变量',
    carlSectionUrl: 'https://programmercarl.com/%E6%95%B0%E7%BB%84%E7%90%86%E8%AE%BA%E5%9F%BA%E7%A1%80.html',
    problemIds: [704, 27, 977, 209, 59],
  },
  {
    id: 'carl-02-linked-list',
    title: '02. 链表',
    subtitle: '虚拟头节点、链表反转、快慢指针判环与节点定位',
    carlSectionUrl: 'https://programmercarl.com/%E9%93%BE%E8%A1%A8%E7%90%86%E8%AE%BA%E5%9F%BA%E7%A1%80.html',
    problemIds: [203, 707, 206, 24, 19, 160, 142],
  },
  {
    id: 'carl-03-hash-table',
    title: '03. 哈希表',
    subtitle: '数组哈希、unordered_set / unordered_map 与多指针去重',
    carlSectionUrl: 'https://programmercarl.com/%E5%93%88%E5%B8%8C%E8%A1%A8%E7%90%86%E8%AE%BA%E5%9F%BA%E7%A1%80.html',
    problemIds: [242, 349, 202, 1, 454, 383, 15, 18],
  },
  {
    id: 'carl-04-string',
    title: '04. 字符串',
    subtitle: '原地双指针翻转、空格处理与 KMP 匹配思想',
    carlSectionUrl: 'https://programmercarl.com/0344.%E5%8F%8D%E8%BD%AC%E5%AD%97%E7%AC%A6%E4%B8%B2.html',
    problemIds: [344, 541, 151, 28, 459],
  },
  {
    id: 'carl-05-stack-queue',
    title: '05. 栈与队列',
    subtitle: '括号匹配、表达式求值、单调队列与优先级队列(堆)',
    carlSectionUrl: 'https://programmercarl.com/%E6%A0%88%E4%B8%8E%E9%98%9F%E5%88%97%E7%90%86%E8%AE%BA%E5%9F%BA%E7%A1%80.html',
    problemIds: [232, 225, 20, 1047, 150, 239, 347],
  },
  {
    id: 'carl-06-binary-tree',
    title: '06. 二叉树',
    subtitle: '递归三部曲、层序遍历、属性判断、构造与二叉搜索树(BST)',
    carlSectionUrl: 'https://programmercarl.com/%E4%BA%8C%E5%8F%89%E6%A0%91%E7%90%86%E8%AE%BA%E5%9F%BA%E7%A1%80.html',
    problemIds: [
      144, 145, 94, 102, 226, 101, 104, 111, 222, 110, 257, 404, 513, 112,
      106, 654, 617, 700, 98, 530, 501, 236, 235, 701, 450, 669, 108, 538,
    ],
  },
  {
    id: 'carl-07-backtracking',
    title: '07. 回溯算法',
    subtitle: '回溯模板、树层去重与树枝去重：组合、切割、子集、排列与棋盘',
    carlSectionUrl: 'https://programmercarl.com/%E5%9B%9E%E6%BA%AF%E7%AE%97%E6%B3%95%E7%90%86%E8%AE%BA%E5%9F%BA%E7%A1%80.html',
    problemIds: [77, 216, 17, 39, 40, 131, 93, 78, 90, 491, 46, 47, 51, 37],
  },
  {
    id: 'carl-08-greedy',
    title: '08. 贪心算法',
    subtitle: '局部最优推导全局最优：序列、跳跃、区间重叠与股票',
    carlSectionUrl: 'https://programmercarl.com/%E8%B4%AA%E5%BF%83%E7%AE%97%E6%B3%95%E7%90%86%E8%AE%BA%E5%9F%BA%E7%A1%80.html',
    problemIds: [
      455, 376, 53, 122, 55, 45, 1005, 134, 135, 860, 406, 452, 435, 763, 56,
      738, 968,
    ],
  },
  {
    id: 'carl-09-dp',
    title: '09. 动态规划',
    subtitle: 'DP 五部曲：基础递推、01背包、完全背包、打家劫舍、股票与子序列',
    carlSectionUrl: 'https://programmercarl.com/%E5%8A%A8%E6%80%81%E8%A7%84%E5%88%92%E7%90%86%E8%AE%BA%E5%9F%BA%E7%A1%80.html',
    problemIds: [
      509, 70, 746, 62, 63, 343, 96, 416, 1049, 494, 474, 518, 377, 322, 279,
      139, 198, 213, 337, 121, 123, 188, 309, 714, 300, 674, 718, 1143, 1035,
      392, 115, 583, 72, 647, 516,
    ],
  },
  {
    id: 'carl-10-monotonic-stack',
    title: '10. 单调栈',
    subtitle: '寻找左右第一个更大/更小元素的利器',
    carlSectionUrl: 'https://programmercarl.com/0739.%E6%AF%8F%E6%97%A5%E6%B8%A9%E5%BA%A6.html',
    problemIds: [739, 496, 503, 42, 84],
  },
  {
    id: 'carl-11-graph',
    title: '11. 图论基础',
    subtitle: 'DFS / BFS 岛屿系列、广搜最短路与并查集入门',
    carlSectionUrl: 'https://programmercarl.com/kamacoder/%E5%9B%BE%E8%AE%BA%E7%90%86%E8%AE%BA%E5%9F%BA%E7%A1%80.html',
    problemIds: [797, 200, 695, 1020, 130, 417, 127, 841, 684],
  },
];

export const CARL_PROBLEM_IDS: number[] = CARL_ROADMAP.flatMap((s) => s.problemIds);
export const CARL_PROBLEM_SET: Set<number> = new Set(CARL_PROBLEM_IDS);
