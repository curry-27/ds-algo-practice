/* =========================================================================
   C++ STL 实战 vs 408 考试手写代码模板对照本 + 复杂度速查 (templates.js)
   ========================================================================= */
(function (global) {
  'use strict';

  const CODE_TEMPLATES = [
    {
      id: 'tpl-list',
      cat: '线性表',
      title: '单链表：插入、删除与原地逆置',
      complexity: '按位查找 O(n) | 已知前驱插删 O(1)',
      tip: '408 写链表大题时，优先给链表加【头结点】能省掉大量判断头指针为空的分支！',
      stlCode: `// 【刷题/工程实战版】C++ STL list / vector
#include <list>
#include <algorithm>
using namespace std;

list<int> L = {10, 20, 30, 40};
auto it = next(L.begin(), 2); // 定位第 3 个位置
L.insert(it, 25);             // O(1) 插入 25
L.erase(next(L.begin(), 1));  // O(1) 删除第 2 位
L.reverse();                  // O(n) 原地逆置

// 注：算法竞赛/面试通常直接用 vector，除非频繁中间插删`,
      examCode: `// 【408 / 考试手写规范版】带头结点单链表
struct LNode {
    int data;
    LNode *next;
};

// 在结点 p 后插入值 e（先连后，再断前！）
bool InsertNext(LNode *p, int e) {
    if (!p) return false;
    LNode *s = new LNode{e, p->next};
    p->next = s;
    return true;
}

// 原地逆置（头插法，408 高频代码大题）
void Reverse(LNode *L) {
    LNode *p = L->next, *r;
    L->next = nullptr;        // 断成空表
    while (p != nullptr) {
        r = p->next;          // ★先存后继防断链
        p->next = L->next;    // 头插
        L->next = p;
        p = r;
    }
}`
    },
    {
      id: 'tpl-stack-queue',
      cat: '栈和队列',
      title: '栈与循环队列（判空 / 判满）',
      complexity: '入栈出栈 / 入队出队 均为 O(1)',
      tip: '循环队列牺牲 1 个单元：队空 front == rear，队满 (rear + 1) % MAX == front，长度 (rear - front + MAX) % MAX。',
      stlCode: `// 【刷题/工程实战版】STL stack / queue
#include <stack>
#include <queue>
using namespace std;

stack<int> st;
st.push(10);
int x = st.top();             // 取栈顶（不弹出）
st.pop();                     // 仅弹出（无返回值！）

queue<int> q;
q.push(10);
int f = q.front();            // 取队头
q.pop();                      // 队头出队`,
      examCode: `// 【408 / 考试手写规范版】顺序循环队列
const int MAX = 100;
struct SqQueue {
    int data[MAX];
    int front = 0, rear = 0;
};

bool isEmpty(const SqQueue &Q) {
    return Q.front == Q.rear;
}
bool isFull(const SqQueue &Q) {
    return (Q.rear + 1) % MAX == Q.front;
}
bool EnQueue(SqQueue &Q, int x) {
    if (isFull(Q)) return false;
    Q.data[Q.rear] = x;
    Q.rear = (Q.rear + 1) % MAX;
    return true;
}
bool DeQueue(SqQueue &Q, int &x) {
    if (isEmpty(Q)) return false;
    x = Q.data[Q.front];
    Q.front = (Q.front + 1) % MAX;
    return true;
}`
    },
    {
      id: 'tpl-tree',
      cat: '树和堆',
      title: '二叉树遍历（递归 + 层序）',
      complexity: '时间 O(n) | 空间 O(h) ~ O(n)',
      tip: '求树高、求叶子数、判断平衡二叉树，全都是【后序遍历】递归模板的变形！',
      stlCode: `// 【刷题实战版】现代 C++ 结构体 + 层序分层遍历
#include <queue>
#include <vector>
using namespace std;

struct TreeNode {
    int val;
    TreeNode *left, *right;
};

vector<vector<int>> levelOrder(TreeNode* root) {
    vector<vector<int>> res;
    if (!root) return res;
    queue<TreeNode*> q;
    q.push(root);
    while (!q.empty()) {
        int sz = q.size();    // ★锁住当前层结点数
        vector<int> level;
        while (sz--) {
            auto u = q.front(); q.pop();
            level.push_back(u->val);
            if (u->left) q.push(u->left);
            if (u->right) q.push(u->right);
        }
        res.push_back(level);
    }
    return res;
}`,
      examCode: `// 【408 / 考试手写规范版】递归遍历 + 求树高
typedef struct BiTNode {
    int data;
    struct BiTNode *lchild, *rchild;
} BiTNode, *BiTree;

void PreOrder(BiTree T) {
    if (!T) return;
    visit(T);
    PreOrder(T->lchild);
    PreOrder(T->rchild);
}

// 后序模板变形：求二叉树高度（极其高频！）
int TreeHeight(BiTree T) {
    if (!T) return 0;
    int lh = TreeHeight(T->lchild);
    int rh = TreeHeight(T->rchild);
    return (lh > rh ? lh : rh) + 1;
}`
    },
    {
      id: 'tpl-heap',
      cat: '树和堆',
      title: '大根堆 / 优先队列（Top-K 神器）',
      complexity: '建堆 O(n) | 插入与删除堆顶 O(log n)',
      tip: 'C++ priority_queue 默认是【大根堆】；写小根堆记得传 greater<int>！',
      stlCode: `// 【刷题实战版】STL priority_queue
#include <queue>
#include <vector>
using namespace std;

// 大根堆（默认）
priority_queue<int> maxHeap;
maxHeap.push(20); maxHeap.push(50);
int mx = maxHeap.top(); maxHeap.pop();

// 小根堆（求前 K 大 / 哈夫曼树 / Dijkstra 必用！）
priority_queue<int, vector<int>, greater<int>> minHeap;
minHeap.push(10); minHeap.push(3);
int mn = minHeap.top();       // 3`,
      examCode: `// 【408 / 考试手写规范版】0-indexed 建大根堆与下沉
void SiftDown(int a[], int k, int n) {
    int tmp = a[k];
    for (int i = 2 * k + 1; i < n; i = 2 * i + 1) {
        if (i + 1 < n && a[i] < a[i + 1]) i++; // 挑较大孩子
        if (tmp >= a[i]) break;                // 已满足堆性质
        a[k] = a[i];                           // 大孩子上浮
        k = i;                                 // 继续向下检查
    }
    a[k] = tmp;                                // 落位
}

void BuildMaxHeap(int a[], int n) {
    for (int i = n / 2 - 1; i >= 0; i--)
        SiftDown(a, i, n);
}`
    },
    {
      id: 'tpl-bsearch',
      cat: '查找与排序',
      title: '二分查找（防死循环模板）',
      complexity: '时间 O(log n) | 空间 O(1)',
      tip: '左闭右闭 [l, r] 对应 while(l <= r) 与 l = mid+1, r = mid-1；mid 用 l + (r-l)/2 防止 int 相加溢出！',
      stlCode: `// 【刷题实战版】STL lower_bound / upper_bound
#include <algorithm>
#include <vector>
using namespace std;

vector<int> a = {3, 9, 14, 21, 35, 35, 56};
// 第一个 >= 35 的位置（找不到返回 a.end()）
auto it = lower_bound(a.begin(), a.end(), 35);
int idx = it - a.begin();      // 4

// 第一个 > 35 的位置
auto it2 = upper_bound(a.begin(), a.end(), 35);
int count35 = it2 - it;        // 统计 35 出现次数 = 2`,
      examCode: `// 【408 / 考试手写规范版】闭区间折半查找
int BinarySearch(int a[], int n, int key) {
    int low = 0, high = n - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (a[mid] == key) return mid;
        else if (a[mid] > key) high = mid - 1;
        else low = mid + 1;
    }
    return -1; // 查找失败
}`
    },
    {
      id: 'tpl-sort',
      cat: '查找与排序',
      title: '快速排序 & 归并排序',
      complexity: '平均 O(n log n) | 快排原地不稳定，归并 O(n) 稳定',
      tip: '408 考“找第 k 小 / 划分左右两半”的大题，直接默写 Partition 挖坑法就能拿高分！',
      stlCode: `// 【刷题实战版】STL sort / stable_sort / nth_element
#include <algorithm>
#include <vector>
using namespace std;

vector<int> a = {49, 38, 65, 97, 76, 13};
sort(a.begin(), a.end());                  // 升序（内省排序）
sort(a.begin(), a.end(), greater<int>());  // 降序
stable_sort(a.begin(), a.end());           // 稳定排序

// O(n) 期望时间找第 k 小元素（下标 k-1）
nth_element(a.begin(), a.begin() + 2, a.end());`,
      examCode: `// 【408 / 考试手写规范版】严蔚敏挖坑法快排
int Partition(int a[], int low, int high) {
    int pivot = a[low];
    while (low < high) {
        while (low < high && a[high] >= pivot) high--;
        a[low] = a[high];
        while (low < high && a[low] <= pivot) low++;
        a[high] = a[low];
    }
    a[low] = pivot;
    return low;
}

void QuickSort(int a[], int low, int high) {
    if (low < high) {
        int pos = Partition(a, low, high);
        QuickSort(a, low, pos - 1);
        QuickSort(a, pos + 1, high);
    }
}`
    },
    {
      id: 'tpl-graph-tr',
      cat: '图论进阶',
      title: '图的邻接表存储 + BFS / DFS',
      complexity: '时间 O(V + E) | 空间 O(V + E)',
      tip: '写 BFS 时千万记住：在【入队那一刻】就要写 vis[v] = true，不要等出队才标，否则会重复入队！',
      stlCode: `// 【刷题实战版】vector 邻接表 + BFS 求无权最短路
#include <vector>
#include <queue>
using namespace std;

vector<vector<int>> adj(n);
// 加无向边 u-v
adj[u].push_back(v); adj[v].push_back(u);

vector<int> dist(n, -1);
queue<int> q;
dist[start] = 0; q.push(start);
while (!q.empty()) {
    int u = q.front(); q.pop();
    for (int v : adj[u]) {
        if (dist[v] == -1) {
            dist[v] = dist[u] + 1;
            q.push(v);
        }
    }
}`,
      examCode: `// 【408 / 考试手写规范版】邻接矩阵 DFS + BFS
bool visited[MAXV];

void DFS(MGraph G, int u) {
    visit(u);
    visited[u] = true;
    for (int v = 0; v < G.vexnum; v++) {
        if (G.edge[u][v] != 0 && !visited[v])
            DFS(G, v);
    }
}

// 非连通图必须套一层外循环！
void DFSTraverse(MGraph G) {
    for (int i = 0; i < G.vexnum; i++) visited[i] = false;
    for (int i = 0; i < G.vexnum; i++)
        if (!visited[i]) DFS(G, i);
}`
    },
    {
      id: 'tpl-dijkstra',
      cat: '图论进阶',
      title: 'Dijkstra 最短路径（堆优化 vs 朴素）',
      complexity: '朴素 O(V²) | 堆优化 O(E log V)',
      tip: '遇到负权边一定不能用 Dijkstra！408 手算题按朴素 O(V²) 表格一轮轮写最稳。',
      stlCode: `// 【刷题实战版】小根堆优化 Dijkstra O(E log V)
using PII = pair<int, int>; // {距离, 顶点}
vector<int> dist(n, 1e9);
priority_queue<PII, vector<PII>, greater<PII>> pq;

dist[start] = 0;
pq.push({0, start});
while (!pq.empty()) {
    auto [d, u] = pq.top(); pq.pop();
    if (d > dist[u]) continue; // 跳过过期旧记录
    for (auto [v, w] : adj[u]) {
        if (dist[u] + w < dist[v]) {
            dist[v] = dist[u] + w;
            pq.push({dist[v], v});
        }
    }
}`,
      examCode: `// 【408 / 考试手写规范版】朴素 O(V²) Dijkstra
const int INF = 0x3f3f3f3f;
void Dijkstra(int n, int start) {
    for (int i = 0; i < n; i++) {
        dist[i] = G[start][i];
        final[i] = false;
        path[i] = (dist[i] < INF) ? start : -1;
    }
    dist[start] = 0; final[start] = true;
    for (int r = 1; r < n; r++) {
        int u = -1, minD = INF;
        for (int i = 0; i < n; i++)
            if (!final[i] && dist[i] < minD) { minD = dist[i]; u = i; }
        if (u == -1) break;
        final[u] = true;
        for (int v = 0; v < n; v++) {
            if (!final[v] && dist[u] + G[u][v] < dist[v]) {
                dist[v] = dist[u] + G[u][v];
                path[v] = u;
            }
        }
    }
}`
    },
    {
      id: 'tpl-kmp',
      cat: '线性表/串',
      title: 'KMP 字符串匹配（next 数组 + 主串零回溯）',
      complexity: '时间 O(n + m) | 空间 O(m)',
      tip: '0-indexed 写法最适合写 C++ 代码，若考 408 手算 1-indexed next[]，把 0-indexed 结果每项 +1 即可！',
      stlCode: `// 【刷题实战版】STL string::find / KMP 0-indexed
#include <string>
#include <vector>
using namespace std;

// 平时直接找子串用 string::find
size_t pos = text.find(pat);

// 笔试/算法题手写 KMP (0-indexed)
vector<int> buildNext(const string &p) {
    int m = p.size();
    vector<int> nxt(m, -1);
    for (int i = 0, k = -1; i < m - 1; ) {
        if (k == -1 || p[i] == p[k]) nxt[++i] = ++k;
        else k = nxt[k];
    }
    return nxt;
}`,
      examCode: `// 【408 / 考试手写规范版】严蔚敏 1-indexed KMP
void get_next(SString T, int next[]) {
    int i = 1, j = 0;
    next[1] = 0;
    while (i < T.length) {
        if (j == 0 || T.ch[i] == T.ch[j]) {
            ++i; ++j;
            next[i] = j;
        } else {
            j = next[j];
        }
    }
}

int Index_KMP(SString S, SString T, int next[]) {
    int i = 1, j = 1;
    while (i <= S.length && j <= T.length) {
        if (j == 0 || S.ch[i] == T.ch[j]) { ++i; ++j; }
        else j = next[j];
    }
    return (j > T.length) ? (i - T.length) : 0;
}`
    },
    {
      id: 'tpl-uf-kruskal',
      cat: '图论进阶',
      title: '并查集（路径压缩）+ Kruskal 最小生成树',
      complexity: '并查集单次 ≈ O(1) | Kruskal O(E log E)',
      tip: '看到“判断连通分量个数”、“判断无向图有没有环”、“稀疏图求最小生成树”，直接默写并查集！',
      stlCode: `// 【刷题实战版】并查集 + Kruskal 模板
struct Edge { int u, v, w; };
vector<int> parent(n);
iota(parent.begin(), parent.end(), 0); // 0..n-1

function<int(int)> findRoot = [&](int x) {
    return parent[x] == x ? x : parent[x] = findRoot(parent[x]);
};

sort(edges.begin(), edges.end(), [](auto &a, auto &b) {
    return a.w < b.w;
});
int mstWeight = 0;
for (auto &e : edges) {
    int ru = findRoot(e.u), rv = findRoot(e.v);
    if (ru != rv) { parent[ru] = rv; mstWeight += e.w; }
}`,
      examCode: `// 【408 / 考试手写规范版】负值表示树根与规模的并查集
int UFSets[MAXN]; // 初始全填 -1，负数绝对值表示集合大小

int Find(int S[], int x) {
    int root = x;
    while (S[root] >= 0) root = S[root]; // 找根
    while (x != root) {                  // 路径压缩
        int t = S[x];
        S[x] = root;
        x = t;
    }
    return root;
}

void Union(int S[], int r1, int r2) {
    if (r1 == r2) return;
    if (S[r2] > S[r1]) { S[r1] += S[r2]; S[r2] = r1; } // 小树并入大树
    else               { S[r2] += S[r1]; S[r1] = r2; }
}`
    }
  ];

  // 408 八大排序性能总对比速查表
  const SORT_CHEATSHEET = [
    { name: '直接插入排序', best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: '稳定', note: '基本有序时最快，适用链表' },
    { name: '折半插入排序', best: 'O(n log n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: '稳定', note: '只减少比较次数，移动仍是 O(n²)' },
    { name: '希尔排序', best: '—', avg: 'O(n^1.3)', worst: 'O(n²)', space: 'O(1)', stable: '不稳定', note: '仅适用顺序表（数组）' },
    { name: '冒泡排序', best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: '稳定', note: '每趟至少 1 个元素落最终位置' },
    { name: '快速排序', best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n²)', space: 'O(log n)', stable: '不稳定', note: '内部排序平均最快；有序退化 O(n²)' },
    { name: '简单选择排序', best: 'O(n²)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: '不稳定', note: '比较次数恒为 n(n-1)/2，与初态无关' },
    { name: '堆排序', best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(1)', stable: '不稳定', note: '建堆 O(n)；Top-K 场景首选' },
    { name: '二路归并排序', best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)', stable: '稳定', note: '外部排序基础；时间稳定不退化' },
    { name: '基数排序', best: 'O(d(n+r))', avg: 'O(d(n+r))', worst: 'O(d(n+r))', space: 'O(r)', stable: '稳定', note: '不基于比较！按位分配收集' }
  ];

  global.DS_TEMPLATES = {
    CODE_TEMPLATES,
    SORT_CHEATSHEET
  };
})(window);
