/* =========================================================================
   数据结构与算法 · 408 扩充题库与增强动态出题器 v2.0 (questions_v2.js)
   新增 45 道高频精选真题风格题目（总计 85 题）+ 4 类全新动态出题器（总计 9 类）
   ========================================================================= */
(function (global) {
  'use strict';
  if (!global.DS_QUESTIONS) return;

  const EXTRA_QUESTIONS = [
    // ==================== 线性表与串 (+9) ====================
    {
      id: 'lin-09', cat: 'linear', sub: 'KMP next数组', diff: '提高',
      stem: '（严蔚敏教材 & 408 经典）模式串 `ABAABCAC`（下标从 1 开始）对应的 `next` 数组是：',
      options: ['0 1 1 2 2 3 1 2', '0 1 1 2 3 2 1 2', '0 1 2 2 2 3 1 2', '0 1 1 1 2 3 1 2'],
      answer: 0,
      hint: '记住 1-indexed 的前两位固定是 0, 1；也可以直接用 0-indexed 求完全体 +1。',
      explanation: '按最长相等前后缀长度 + 1 计算：\n1(A)→0, 2(B)→1, 3(A)→1, 4(A)→2(前缀A=后缀A), 5(B)→2, 6(C)→3(AB=AB), 7(A)→1, 8(C)→2(A=A)，即 0 1 1 2 2 3 1 2！',
      pitfall: '千万看清题目问的是“下标从 1 开始”还是“从 0 开始”，两者正好差 1！',
      animLink: { id: 'kmp', subMode: 'next', input: 'ABAABCAC' }
    },
    {
      id: 'lin-10', cat: 'linear', sub: 'KMP 复杂度', diff: '基础',
      stem: '设主串长度为 n，模式串长度为 m，采用 KMP 算法进行模式匹配的时间复杂度为：',
      options: ['O(n × m)', 'O(n + m)', 'O(n log m)', 'O(m²)'],
      answer: 1,
      hint: '求 next 数组 O(m)，匹配时主串指针 i 从不回溯 O(n)。',
      explanation: 'KMP 预处理 next 数组耗时 O(m)，匹配过程中主串指针 i 始终向右不回退，j 最多回退不超过前进总步数，匹配耗时 O(n)，总时间复杂度 O(n + m)。',
      pitfall: '朴素暴力匹配最坏 O(n×m)（如主串 0000...001 匹配 0001），KMP 彻底消除了主串回溯。',
      animLink: { id: 'kmp', subMode: 'match', input: 'ABABABCABA, ABABC' }
    },
    {
      id: 'lin-11', cat: 'linear', sub: '对称矩阵压缩存储', diff: '提高',
      stem: 'n 阶对称矩阵 A（行列下标从 1 开始）将下三角区（含主对角线）按行优先存入一维数组 B[0..] 中，则元素 `A[5][3]` 存放在 B 的哪个下标？',
      options: ['11', '12', '13', '14'],
      answer: 1,
      hint: '前 4 行一共有 1 + 2 + 3 + 4 = 10 个元素，第 5 行第 3 个是第 13 个元素（0-indexed 减 1）。',
      explanation: '下三角按行优先且 B 从 0 开始：下标 k = i(i-1)/2 + j - 1。代入 i=5, j=3 得 5×4/2 + 3 - 1 = 12。',
      pitfall: '若题目问的是上三角元素（如 A[2][6]），因为矩阵对称 A[2][6] == A[6][2]，先交换 i, j 再套公式！'
    },
    {
      id: 'lin-12', cat: 'linear', sub: '双链表插入指针', diff: '基础',
      stem: '在双向链表中，要在结点 p（非尾结点）之后插入新结点 s，下面四句赋值语句中，哪一句必须排在 `p->next = s` 之前执行？',
      options: ['仅 s->prior = p', 's->next = p->next 与 p->next->prior = s', '仅 p->prior = s', '四句顺序可以任意打乱'],
      answer: 1,
      hint: '一旦先改了 p->next = s，原来的后继结点 p->next 就找不到了！',
      explanation: '只要还没修改 p->next，就能通过 p->next 访问原后继结点。因此 s->next = p->next 和 p->next->prior = s 都必须在 p->next = s 之前执行。',
      pitfall: '记牢双链表插入口诀：先处理 s 的两条外连（先改原后继，再改 p->next）。'
    },
    {
      id: 'lin-13', cat: 'linear', sub: '递归空间复杂度', diff: '基础',
      stem: '求阶乘的递归函数 `int fact(int n) { return n <= 1 ? 1 : n * fact(n - 1); }` 的空间复杂度是：',
      options: ['O(1)', 'O(log₂n)', 'O(n)', 'O(n²)'],
      answer: 2,
      hint: '函数里没开数组，但是递归调用系统栈最多同时压了几层？',
      explanation: '虽然没申请显式数组，但递归深度达到 n 层，每一层都要在系统调用栈上保存返回地址和参数 n，故空间复杂度为 O(n)。',
      pitfall: '408 高频陷阱：看到递归代码千万别忘算【递归工作栈】占用的空间！'
    },
    {
      id: 'lin-14', cat: 'linear', sub: '有序顺序表合并', diff: '基础',
      stem: '将两个长度分别为 m 和 n 的升序顺序表合并为一个新的升序顺序表，双指针归并法在【最坏】情况下的比较次数是：',
      options: ['min(m, n)', 'm + n - 1', 'm + n', 'm × n'],
      answer: 1,
      hint: '每次比较至少有 1 个元素落入新表，最后一个元素不用比较。',
      explanation: '两表元素交替大小时比较次数最多：每次比较确定 1 个元素，直到只剩最后 1 个元素直接抄入，共比较 m + n - 1 次；最好情况（一表全小于另一表）比较 min(m, n) 次。',
      pitfall: '分清最坏（m + n - 1）和最好（min(m, n)）两种问法！'
    },
    {
      id: 'lin-15', cat: 'linear', sub: '静态链表特性', diff: '基础',
      stem: '关于用数组实现的“静态链表”，下列说法正确的是：',
      options: [
        '支持 O(1) 按位随机存取',
        '插入删除不需要移动大量元素，只需修改“游标”',
        '存储容量可以像动态链表一样无限自动增长',
        '不需要预先分配连续的内存空间'
      ],
      answer: 1,
      hint: '静态链表本质是“数组模拟链表”，用数组下标（游标）代替指针。',
      explanation: '静态链表预先开辟固定大小的连续数组，用下标当 next 指针，因此插删只需改游标（不搬元素），但容量固定且不支持随机存取。',
      pitfall: '静态链表兼具“数组固定容量”和“链表不支持随机存取”的局限，主要用在没有指针的早期语言或文件分配表（FAT）中。'
    },
    {
      id: 'lin-16', cat: 'linear', sub: '双层循环复杂度', diff: '基础',
      stem: '下列嵌套循环的时间复杂度是：\n`for (int i = 1; i <= n; i *= 2) for (int j = 1; j <= i; j++) sum++;`',
      options: ['O(log₂n)', 'O(n)', 'O(n log₂n)', 'O(n²)'],
      answer: 1,
      hint: '内层执行次数依次是 1, 2, 4, 8, ..., n，等比数列求和等于多少？',
      explanation: '总执行次数 = 1 + 2 + 4 + ... + 2^k = 2^(k+1) - 1 ≈ 2n，所以时间复杂度是 O(n)，而不是 O(n log n)！',
      pitfall: '极经典坑题！如果是 `j <= n` 才是 O(n log n)；这里是 `j <= i`，等比求和收敛到 2n = O(n)！'
    },
    {
      id: 'lin-17', cat: 'linear', sub: '稀疏矩阵存储', diff: '基础',
      stem: '对于非零元素极少的稀疏矩阵，采用“三元组顺序表”压缩存储后，会失去数组的哪项重要特性？',
      options: ['顺序存取', '随机存取', '节省空间', '转置能力'],
      answer: 1,
      hint: '给出 (行, 列) 能直接 O(1) 算出它在三元组里的下标吗？',
      explanation: '三元组顺序表只记录非零元的 (row, col, val)，元素在表中的位置不再由行列号公式直接确定，因此失去了随机存取特性。',
      pitfall: '稀疏矩阵两种压缩存储（三元组表、十字链表）都失去了随机存取特性。'
    },

    // ==================== 栈和队列 (+8) ====================
    {
      id: 'stk-08', cat: 'stack', sub: '链队列指针', diff: '基础',
      stem: '对于不带头结点的链式队列，执行【出队】操作时，什么情况下必须同时修改队尾指针 `rear`？',
      options: [
        '每次出队都要改 rear',
        '永远不需要改 rear',
        '当队列中仅剩最后一个元素被删空时',
        '当队列长度大于 10 时'
      ],
      answer: 2,
      hint: '最后一个元素删掉后，front 变 NULL 了，rear 如果还指着刚释放的内存会怎样？',
      explanation: '普通出队只需后移 front；但当原队列只有 1 个元素（front == rear）时，删除后队列变空，必须把 rear 也置为 NULL（或带头结点时 rear = front），防止悬空野指针！',
      pitfall: '408 写链队列 DeQueue 代码时，漏判“删最后一个元素重置 rear”是高频扣分点！'
    },
    {
      id: 'stk-09', cat: 'stack', sub: '双端队列受限', diff: '提高',
      stem: '输入序列为 1, 2, 3, 4，若通过一个【输出受限的双端队列】（两端均可入队，仅一端可出队），下列哪个输出序列依然【不可能】得到？',
      options: ['4, 1, 3, 2', '4, 2, 3, 1', '4, 2, 1, 3', '1, 4, 2, 3'],
      answer: 1,
      hint: '用排除法验证：4 先出时 1,2,3 已在队列里，看看 2,3,1 的相对位置能否摆出来！',
      explanation: '1,2,3 先入队只能排成相邻扩展序列：1在中间，2在左或右，3只能在最外端（如 3-1-2 或 2-1-3 或 1-2-3 或 3-2-1）。无论怎么摆，1 永远不能夹在最后且让 2,3 同侧先出而不带出 1——验证 4,2,3,1：4 出后要出 2 再出 3 最后出 1，要求队列从出队口顺序为 2-3-1，但 2 和 3 入队时 1 已经在里面，不可能把 2 和 3 放同一侧还让 2 在外侧 3 在内侧（后进的 3 只能在更外侧）！',
      pitfall: '双端队列秒杀技巧：模拟从 1 开始往左/右两端“贴积木”，新来的数字只能贴在最左或最右外侧！'
    },
    {
      id: 'stk-10', cat: 'stack', sub: '队列模拟', diff: '基础',
      stem: '至少需要几个栈，才能模拟实现一个队列的入队和出队操作？',
      options: ['1 个', '2 个', '3 个', '无法用栈模拟队列'],
      answer: 1,
      hint: '负负得正：数据进栈 1 倒一次序，再全部倒进栈 2 倒回正序！',
      explanation: '用 2 个栈（输入栈 S1 + 输出栈 S2）：入队直接压入 S1；出队时若 S2 不空直接弹出，若 S2 空则把 S1 全部倒进 S2 再弹出，均摊时间复杂度 O(1)！',
      pitfall: '倒腾铁律：只有当 S2【完全为空】时，才能把 S1 的元素【一次性全部】倒进 S2！'
    },
    {
      id: 'stk-11', cat: 'stack', sub: '递归与栈', diff: '基础',
      stem: '系统在执行函数递归调用时，内部自动维护的数据结构是：',
      options: ['队列', '栈', '二叉树', '哈希表'],
      answer: 1,
      hint: '最后调用的子函数必须最先执行完返回。',
      explanation: '函数调用严格遵循“后调用先返回（LIFO）”原则，因此编译器/CPU 使用调用栈（Call Stack）保存每一层的局部变量和返回地址。',
      pitfall: '将递归算法改写为非递归算法时，绝大多数场景都需要手动引入一个【栈】来模拟！'
    },
    {
      id: 'stk-12', cat: 'stack', sub: '中缀转后缀栈深', diff: '提高',
      stem: '将中缀表达式 `a + b * c - d / e` 转为后缀表达式时，运算符栈中【最多同时】存放几个运算符？',
      options: ['1 个', '2 个', '3 个', '4 个'],
      answer: 1,
      hint: '跟着扫描一遍：+ 入栈，* 入栈（此时 2 个），遇到 - 时把 * 和 + 全弹光！',
      explanation: '扫描过程：+ 入栈 [+] → * 入栈 [+, *]（达到 2 个）→ 遇 - 弹出 * 和 + 后 - 入栈 [-] → / 入栈 [-, /]（又是 2 个）。全程栈内最多同时有 2 个运算符。',
      pitfall: '408 非常喜欢在转换题里追问“栈最大深度”或“某时刻栈内元素是谁”！',
      animLink: { id: 'stack-expr', subMode: 'infix', input: 'a+b*c-d/e' }
    },
    {
      id: 'stk-13', cat: 'stack', sub: '队列与层次遍历', diff: '基础',
      stem: '下列哪种算法在经典实现中通常借助【队列】而非栈？',
      options: ['括号匹配检查', '图的深度优先遍历 DFS', '二叉树的层序遍历与图的 BFS', '表达式求值'],
      answer: 2,
      hint: '先发现的先扩展（FIFO）。',
      explanation: '二叉树层序遍历和图的广度优先搜索（BFS）都需要按发现顺序逐层展开，必须使用先进先出的队列。',
      pitfall: '记准对应关系：DFS / 递归 / 表达式 / 括号 → 栈；BFS / 层序 / 缓冲区调度 → 队列。',
      animLink: { id: 'tree-traversal', subMode: 'levelorder', input: 'A, B, C, D, E, #, F' }
    },
    {
      id: 'stk-14', cat: 'stack', sub: '循环队列满队方式', diff: '基础',
      stem: '在循环队列中，除了“牺牲一个存储单元”外，还可以采用哪种方式准确区分队空与队满（且不浪费那 1 格空间）？',
      options: [
        '增设一个表示当前元素个数的变量 size（或 tag 标志位）',
        '把 front 指针改成负数',
        '将数组长度扩大 2 倍',
        '无法区分，必须牺牲一格'
      ],
      answer: 0,
      hint: '408 教材里一共给了 3 种判满方案。',
      explanation: '三种标准方案：① 牺牲一格 `(rear+1)%M==front`；② 增设 `size` 变量（`size==0` 空，`size==M` 满）；③ 增设 `tag` 记录最近一次操作是入队还是出队（`front==rear && tag==1` 满）。',
      pitfall: '注意题目如果说了 `size` 或 `tag` 方案，最大容量就是 M 而不是 M-1！',
      animLink: { id: 'circular-queue', input: 'E:1, E:2, E:3, E:4, E:5, E:6' }
    },
    {
      id: 'stk-15', cat: 'stack', sub: '链栈操作端', diff: '基础',
      stem: '用单链表实现栈（链栈）时，把栈顶设在链表的哪一端操作效率最高？',
      options: ['链表头部（入栈出栈均 O(1)）', '链表尾部（入栈出栈均 O(1)）', '链表中间', '两端效率完全一样'],
      answer: 0,
      hint: '单链表在表尾删除需要找前驱，要花 O(n)！',
      explanation: '单链表在表头插入（头插）和删除都是 O(1)；如果在表尾做栈顶，出栈删尾结点必须从头遍历找前驱，耗时 O(n)。因此链栈的栈顶必然设在表头！',
      pitfall: '同理，用单链表实现队列时，必须【表头出队，表尾入队】（维护 front 和 rear 两个指针）。'
    },

    // ==================== 树、AVL、堆与哈夫曼 (+11) ====================
    {
      id: 'tree-10', cat: 'tree', sub: 'AVL 树旋转类型', diff: '基础',
      stem: '向一棵空 AVL 平衡二叉树依次插入 `30, 10, 20`，触发哪种不平衡旋转？调整后新的根结点是？',
      options: ['LL 型右旋，新根 10', 'LR 型先左后右旋，新根 20', 'RL 型先右后左旋，新根 20', 'RR 型左旋，新根 30'],
      answer: 1,
      hint: '10 在 30 的左孩子，20 在 10 的右孩子 → 路径是“左-右 (LR)”！数值居中的是谁？',
      explanation: '插入路径从失衡根 30 往下是 左(10) → 右(20)，属于 LR 型！先对 10 左旋拉直，再对 30 右旋，数值居中的 20 登顶成为新根（左 10 右 30）。点下方按钮直接看两步旋转动画！',
      pitfall: '408 旋转口诀：不管哪种旋转，三个失衡结点中【大小居中的那个】必成新根，最小的放左，最大的放右！',
      animLink: { id: 'avl', input: '30, 10, 20' }
    },
    {
      id: 'tree-11', cat: 'tree', sub: 'AVL 最少结点数', diff: '提高',
      stem: '（408 高频神题）一棵高度为 5 的 AVL 平衡二叉树，最少包含多少个结点？',
      options: ['11', '12', '15', '16'],
      answer: 1,
      hint: '递推公式：N(h) = N(h-1) + N(h-2) + 1，且 N(1)=1, N(2)=2。',
      explanation: '要让树高为 h 且结点最少，根的左右子树高度差必须取满 1（即 h-1 和 h-2）：\nN(1)=1, N(2)=2, N(3)=4, N(4)=7, N(5)=7+4+1 = 12 个！（顺手记 N(6)=20）。',
      pitfall: '看到“高度 h 的 AVL 树最少结点数”或“n 个结点 AVL 树最大高度”，全靠数列 1, 2, 4, 7, 12, 20, 33 秒杀！'
    },
    {
      id: 'tree-12', cat: 'tree', sub: '线索二叉树空链域', diff: '基础',
      stem: '一棵含有 n 个结点的二叉链表中，一共有多少个空指针域（可用于存放线索）？',
      options: ['n - 1', 'n', 'n + 1', '2n'],
      answer: 2,
      hint: '总共 2n 个指针域，除了根结点每个结点头顶连着 1 条边。',
      explanation: 'n 个结点共有 2n 个孩子指针域；一棵树有 n-1 条边占用了 n-1 个指针，所以剩余空链域个数 = 2n - (n - 1) = n + 1 个。',
      pitfall: '背熟：n 个结点的二叉树，有 n-1 条边，n+1 个空链域！'
    },
    {
      id: 'tree-13', cat: 'tree', sub: '中序线索二叉树', diff: '提高',
      stem: '在中序线索二叉树中，若某结点 p 的右标志 `rtag == 0`（表示有真正的右孩子），则 p 在中序遍历下的【直接后继】是：',
      options: ['p 的右孩子本身', 'p 的右子树中最左下的结点', 'p 的左子树中最右下的结点', 'p 的双亲结点'],
      answer: 1,
      hint: '中序顺序是“左 → 根(p) → 右子树”，进入右子树后最先访问谁？',
      explanation: '访问完 p 后马上进入 p 的右子树，而中序遍历任何子树都是从它的【最左下结点】开始的！同理，若有左孩子，中序前驱是左子树最右下结点。',
      pitfall: '区分 `rtag == 1`（右指针直接就是后继）和 `rtag == 0`（去右子树一路向左到底）！'
    },
    {
      id: 'tree-14', cat: 'tree', sub: '大根堆插入操作', diff: '基础',
      stem: '向已有大根堆 `[50, 45, 18, 28, 32, 10, 15]` 中插入新元素 `60`，经过向上调整（SiftUp）后，新元素 `60` 需要和几个结点发生交换？',
      options: ['1 次', '2 次', '3 次', '4 次'],
      answer: 2,
      hint: '新元素先插在数组末尾下标 7（父结点下标 3，值 28），一路跟父结点比到根！',
      explanation: '60 先放下标 7 → 比父 [3]=28 大（第 1 换）→ 比父 [1]=45 大（第 2 换）→ 比父 [0]=50 大（第 3 换）登顶！共交换 3 次（不超过树高 O(log n)）。',
      pitfall: '堆的【插入】放末尾向上调（SiftUp）；堆的【删除堆顶】拿末尾填顶向下调（SiftDown）！',
      animLink: { id: 'heap', input: '50, 45, 18, 28, 32, 10, 15, 60' }
    },
    {
      id: 'tree-15', cat: 'tree', sub: '树与二叉树叶子数', diff: '提高',
      stem: '一棵普通树（或森林）用“孩子兄弟表示法”转换成二叉树后，原树中的【叶子结点】个数等于转换后二叉树中：',
      options: [
        '叶子结点个数',
        '左指针域为空（无左孩子）的结点个数',
        '右指针域为空（无右孩子）的结点个数',
        '度为 2 的结点个数'
      ],
      answer: 1,
      hint: '孩子兄弟表示法里，左指针指向“第一个孩子”！没孩子说明左指针是什么？',
      explanation: '原树中一个结点是叶子 ⇔ 它在原树里没有任何孩子 ⇔ 转换后的二叉树中它的【左指针为空】！',
      pitfall: '超级高频易错题！别选“二叉树的叶子数”，原树叶子有右兄弟时在二叉树里是有右孩子的！'
    },
    {
      id: 'tree-16', cat: 'tree', sub: '红黑树核心性质', diff: '提高',
      stem: '关于红黑树（Red-Black Tree）的五大性质，下列说法【错误】的是：',
      options: [
        '根结点和所有叶结点（NULL 外部结点）都是黑色的',
        '不存在两个相邻的红色结点（红结点的孩子必黑）',
        '任意结点的左右子树高度差绝对值一定不超过 1',
        '从任一结点到其每个叶结点的路径上，黑色结点数量（黑高）完全相同'
      ],
      answer: 2,
      hint: '高度差绝对值 ≤ 1 是 AVL 树的严格条件，红黑树稍微宽松一点！',
      explanation: '红黑树通过“无连续红 + 黑高相同”保证最长路径不超过最短路径的【2 倍】（左右子树高度差可以大于 1），换来了插入删除时比 AVL 更少的旋转次数（C++ `std::map`/`std::set` 底层就是红黑树）。',
      pitfall: '对比记忆：查多改少用 AVL（更平衡）；增删频繁用红黑树（旋转少）！'
    },
    {
      id: 'tree-17', cat: 'tree', sub: 'k 叉树结点关系', diff: '提高',
      stem: '一棵度为 3 的树中，度为 3 的结点有 2 个，度为 2 的结点有 1 个，度为 1 的结点有 2 个，则该树中叶子结点（度为 0）有几个？',
      options: ['5 个', '6 个', '7 个', '8 个'],
      answer: 1,
      hint: '万能树公式：总结点数 n = 总度数 + 1 = (3×n3 + 2×n2 + 1×n1) + 1！',
      explanation: '总边数 = 3×2 + 2×1 + 1×2 = 10，故总结点数 n = 10 + 1 = 11。减去非叶结点 (2 + 1 + 2 = 5)，得叶子结点 n0 = 11 - 5 = 6 个！',
      pitfall: '不要只背二叉树 n0 = n2 + 1，记住通用公式 `总结点数 = 所有结点度数和 + 1`，几叉树都能秒解！'
    },
    {
      id: 'tree-18', cat: 'tree', sub: '前缀编码判断', diff: '基础',
      stem: '下列哪一组二进制编码是合法的【前缀编码】（任意编码都不是另一编码的前缀）？',
      options: [
        '{0, 10, 110, 111}',
        '{0, 01, 10, 11}',
        '{00, 01, 10, 101}',
        '{1, 10, 11, 00}'
      ],
      answer: 0,
      hint: '逐个看短码是不是长码的开头：B 里 0 是 01 前缀，C 里 10 是 101 前缀，D 里 1 是 10 前缀。',
      explanation: '只有 A 中四个编码互不为前缀（对应二叉树中全部落在叶子结点上），解码时绝不会产生二义性。哈夫曼编码是最优前缀编码。',
      pitfall: '画成 0 左 1 右二叉树：只要所有编码字符都在【叶子】上，就一定是前缀编码！',
      animLink: { id: 'huffman', input: '2, 3, 5, 7, 11' }
    },
    {
      id: 'tree-19', cat: 'tree', sub: '完全二叉树下标', diff: '基础',
      stem: '若将完全二叉树按层序从下标 `1` 开始存入数组，则下标为 `15` 的结点，其双亲结点下标和左孩子下标分别是：',
      options: ['7 和 30', '7 和 31', '8 和 30', '6 和 30'],
      answer: 0,
      hint: '下标从 1 开始：父 = ⌊i/2⌋，左孩子 = 2i，右孩子 = 2i+1。',
      explanation: '1-indexed 映射：双亲 = ⌊15 / 2⌋ = 7；左孩子 = 2 × 15 = 30；右孩子 = 31。',
      pitfall: '写 C++ 代码通常 0-indexed（左 2i+1，右 2i+2），做 408 笔试题常考 1-indexed（左 2i，右 2i+1），审题先看起始下标！'
    },
    {
      id: 'tree-20', cat: 'tree', sub: 'BST 删除操作', diff: '提高',
      stem: '在二叉搜索树（BST）中删除一个【同时具有左右两棵子树】的结点 p 时，标准做法是用谁的值替代 p，再转化为删单孩子/叶子结点？',
      options: [
        'p 的直接左孩子',
        'p 的中序直接后继（右子树最左下结点）或中序直接前驱（左子树最右下结点）',
        '整棵树的根结点',
        'p 的双亲结点'
      ],
      answer: 1,
      hint: '替身必须大于整个左子树、小于整个右子树，才能继续保持 BST 性质！',
      explanation: '在递增的中序序列里，紧挨着 p 的只有它的中序前驱（左子树最大值）和中序后继（右子树最小值），用其中任意一个顶替 p 都不会破坏 BST 大小关系，且该替身最多只有一个孩子，极易删除！',
      pitfall: '408 考点延伸：在 BST 中删完一个结点再重新插回去，得到的树形态【不一定】和原树相同！'
    },

    // ==================== 查找与排序 (+10) ====================
    {
      id: 'sort-09', cat: 'sort', sub: 'B 树阶数与关键字', diff: '提高',
      stem: '一棵 5 阶 B 树中，除根结点之外的每个内部结点，所含关键字个数的合法范围是：',
      options: ['[1, 4]', '[2, 4]', '[2, 5]', '[3, 5]'],
      answer: 1,
      hint: 'm 阶 B 树非根结点关键字数范围：[⌈m/2⌉ - 1, m - 1]。',
      explanation: '代入 m = 5：最少关键字数 = ⌈5/2⌉ - 1 = 3 - 1 = 2 个；最多关键字数 = 5 - 1 = 4 个（对应分叉数 3..5）。',
      pitfall: '根结点例外：只要树不空，根结点最少只需要 1 个关键字（2 棵子树）！'
    },
    {
      id: 'sort-10', cat: 'sort', sub: 'B+ 树 vs B 树', diff: '基础',
      stem: '数据库索引（如 MySQL InnoDB）普遍选用 B+ 树而不是 B 树，下面哪项是 B+ 树的独特优势？',
      options: [
        'B+ 树非叶结点不存数据记录指针，单页可放更多索引键使树更矮，且所有叶子用链表串联极适合范围查询',
        'B+ 树不支持顺序查找，只支持随机查找',
        'B+ 树每个关键字只在树中出现一次，绝不重复',
        'B+ 树不需要分裂和合并结点'
      ],
      answer: 0,
      hint: '想想 SQL 里的 `WHERE score BETWEEN 80 AND 90`！',
      explanation: 'B+ 树所有数据都在叶子结点且叶子用指针连成有序链表，范围扫描极快；非叶结点只起纯路标索引作用，分支更多、磁盘 I/O 次数更少！',
      pitfall: '408 必考对比：B 树查找可能在中途非叶结点提前结束；B+ 树每次查找都必须走到叶子结点，路径长度极其稳定。'
    },
    {
      id: 'sort-11', cat: 'sort', sub: '哈希表线性探测', diff: '提高',
      stem: '散列表长度为 7，散列函数 `H(k) = k % 7`，用线性探测再散列处理冲突。依次插入 `19, 14, 23, 1, 68, 20` 后，元素 `20` 存放在哪个下标？查找它需比较几次？',
      options: ['下标 6，比较 1 次', '下标 3，比较 5 次', '下标 4，比较 5 次', '下标 3，比较 4 次'],
      answer: 1,
      hint: '依次算模 7：19→5, 14→0, 23→2, 1→1, 68→5冲突放6, 20→6冲突一路往后绕回！',
      explanation: '插入轨迹：19放[5], 14放[0], 23放[2], 1放[1], 68(模5)放[6]。最后 20%7=6：依次探测 [6]→[0]→[1]→[2]→[3] 空位放入！故在下标 3，共探测比较 5 次。',
      pitfall: '线性探测最容易产生“聚集（堆积）”现象；删除元素时只能做【逻辑删除标记】，不能直接清空，否则会截断后续元素的探测链！'
    },
    {
      id: 'sort-12', cat: 'sort', sub: '哈希装填因子', diff: '基础',
      stem: '哈希表的平均查找长度（ASL）主要直接取决于下列哪一个因素？',
      options: ['表中记录总数 n 的绝对大小', '哈希表长 m 的绝对大小', '装填因子 α = n / m（以及散列函数与冲突处理法）', '关键字的数据类型'],
      answer: 2,
      hint: '装得越满，越容易撞车！',
      explanation: '哈希表的平均查找长度是装填因子 α = 表中记录数 / 散列表长度 的函数，而不是记录数 n 的直接函数！α 越小冲突越少，但空间利用率越低。',
      pitfall: '408 概念题：理想哈希查找 O(1) 的前提是把装填因子 α 控制在合理常数（如 0.75 以下）。'
    },
    {
      id: 'sort-13', cat: 'sort', sub: '希尔排序一趟结果', diff: '提高',
      stem: '对序列 `[49, 38, 65, 97, 76, 13, 27, 49]` 做增量 `d = 4` 的一趟希尔排序后，序列变为：',
      options: [
        '[49, 13, 27, 49, 76, 38, 65, 97]',
        '[13, 27, 38, 49, 49, 65, 76, 97]',
        '[49, 38, 27, 49, 76, 13, 65, 97]',
        '[38, 49, 27, 49, 76, 13, 65, 97]'
      ],
      answer: 0,
      hint: 'd = 4 把 8 个数分成 4 对：(0,4), (1,5), (2,6), (3,7)，每一对内部排好序！',
      explanation: '4 组分别排序：\n(49, 76)→(49, 76)；(38, 13)→(13, 38)；(65, 27)→(27, 65)；(97, 49)→(49, 97)。拼回原位得 [49, 13, 27, 49, 76, 38, 65, 97]！',
      pitfall: '希尔排序 d = n/2 的第一趟其实超级好算，就是把前半段和后半段两两配对比较！',
      animLink: { id: 'sorting', subMode: 'shell', input: '49, 38, 65, 97, 76, 13, 27, 49' }
    },
    {
      id: 'sort-14', cat: 'sort', sub: '折半插入排序', diff: '基础',
      stem: '相比直接插入排序，【折半插入排序】优化了哪一项指标？其总时间复杂度是否降为 O(n log n)？',
      options: [
        '减少了比较次数（O(n log n)），但元素移动次数仍是 O(n²)，总时间仍为 O(n²)',
        '同时减少了比较和移动次数，总时间降为 O(n log n)',
        '只减少移动次数，不减少比较次数',
        '破坏了稳定性，变成不稳定排序'
      ],
      answer: 0,
      hint: '二分查找虽然很快找到了插入位置，但顺序表插进去还是要挪后面的元素！',
      explanation: '折半插入用二分找位置，比较次数降到 O(n log n)，且依然稳定；但顺序表腾空位移动元素最坏仍是 O(n²)，故总时间复杂度还是 O(n²)。',
      pitfall: '这也是常考辨析：折半插入依然是【稳定】排序，且只适合顺序表！'
    },
    {
      id: 'sort-15', cat: 'sort', sub: '基数排序特点', diff: '基础',
      stem: '下列排序算法中，【不需要】进行关键字之间的大小比较，而是靠“分配”和“收集”完成排序的是：',
      options: ['堆排序', '归并排序', '基数排序', '希尔排序'],
      answer: 2,
      hint: '按个位、十位、百位依次放进 0~9 十个桶里再串起来！',
      explanation: '基数排序属于非比较排序，按 d 位（如个十百位）做 d 趟“分配进 r 个队列 + 收集”，时间复杂度 O(d(n + r))，空间 O(r)，且为稳定排序。',
      pitfall: '基于比较的排序算法时间复杂度下界是 Ω(n log n)；基数排序因为不做比较才能突破这个下界！'
    },
    {
      id: 'sort-16', cat: 'sort', sub: '快排栈空间', diff: '提高',
      stem: '快速排序虽然不需要 O(n) 辅助数组，但递归调用需要栈空间。在【最坏】和【最好/平均】情况下，快排的空间复杂度分别是：',
      options: ['O(1) 和 O(1)', 'O(n) 和 O(log₂n)', 'O(n²) 和 O(n log₂n)', 'O(log₂n) 和 O(1)'],
      answer: 1,
      hint: '递归空间深度等于递归树的高度！',
      explanation: '划分极度不均（已有序）时递归树退化成 n 层单链，栈空间 O(n)；每次平分时递归深度 O(log₂n)。',
      pitfall: '做选择题看清问“平均空间”还是“最坏空间”！快排最坏空间是 O(n)，不是 O(1)！',
      animLink: { id: 'sorting', subMode: 'quick', input: '49, 38, 65, 97, 76, 13, 27, 49' }
    },
    {
      id: 'sort-17', cat: 'sort', sub: '外部排序败者树', diff: '提高',
      stem: '在磁盘外部排序的 k 路平衡归并中，引入【败者树】后，每选出一个最小关键字只需比较约多少次？',
      options: ['k - 1 次', '⌈log₂k⌉ 次', 'k² 次', '1 次'],
      answer: 1,
      hint: '败者树是一棵叶子数为 k 的完全二叉树，每次只沿叶子到根的一条路径比！',
      explanation: '普通 k 路归并每次挑最小需比 k-1 次；用败者树将比较次数降到 ⌈log₂k⌉ 次，使得增大归并路数 k 时内部比较开销几乎不再增长！',
      pitfall: '记住：败者树优化的是【内部比较次数】，而【置换-选择排序】是通过拉长初始归并段来减少磁盘 I/O 次数！'
    },
    {
      id: 'sort-18', cat: 'sort', sub: '分块查找索引', diff: '基础',
      stem: '关于分块查找（索引顺序查找），下列说法正确的是：',
      options: [
        '块内必须有序，块间可以无序',
        '块间有序，块内可以无序',
        '块内和块间都必须严格有序',
        '只能对索引表顺序查找，不能二分查找'
      ],
      answer: 1,
      hint: '比如按首字母分块查字典，每块里可以乱序，但 B 块最大值必大于 A 块最大值！',
      explanation: '分块查找要求【块间有序，块内无序】。索引表记录每块最大关键字和起始下标，查索引表可用顺序或二分，进块后再顺序查找。',
      pitfall: '口诀：分块查找“块间有序，块内无序”；当每块大小取 √n 时，顺序查索引+顺序查块的平均查找长度最小，为 √n + 1。'
    },

    // ==================== 图论进阶 (+7) ====================
    {
      id: 'grp-09', cat: 'graph', sub: 'Kruskal 与并查集', diff: '基础',
      stem: 'Kruskal 算法每次挑选权值最小的边加入最小生成树时，通常借助哪种数据结构高效判断“加入该边是否会构成环”？',
      options: ['栈', '队列', '并查集（Union-Find）', '双向链表'],
      answer: 2,
      hint: '如果边的两个端点在同一个连通集合里（同根），连起来就会成环！',
      explanation: 'Kruskal 用并查集维护当前各连通分量：若 `find(u) != find(v)` 则不成环并合并；若 `find(u) == find(v)` 则必成环直接舍弃！点下方按钮直接看演示。',
      pitfall: '并查集带路径压缩后单次查询近似 O(1)，让 Kruskal 瓶颈只剩下给边排序 O(E log E)。',
      animLink: { id: 'kruskal', subMode: 'kruskal', input: 'classic5' }
    },
    {
      id: 'grp-10', cat: 'graph', sub: '关键路径 AOE 网', diff: '提高',
      stem: '关于 AOE 网（边表示活动的有向无环图）中的【关键路径】，下列说法正确的是：',
      options: [
        '缩短任意一条关键活动的时间，一定能缩短整个工程的总工期',
        '关键路径是从源点到汇点带权路径长度【最长】的路径',
        '一个 AOE 网的关键路径一定是唯一的',
        '关键活动的最早开始时间严格小于最迟开始时间'
      ],
      answer: 1,
      hint: '所有前置工序都做完才能竣工，决定总工期的是最慢那条链！',
      explanation: '关键路径是从源点到汇点的【最长路径】，其上活动时间余量为 0（最早开始 == 最迟开始）。AOE 网可能存在多条并行关键路径，此时只缩短其中一条上的某活动无法缩短总工期，必须同时缩短所有关键路径共有的活动！',
      pitfall: '408 经典文字陷阱：“关键路径是最【长】路径”且“可能不唯一”！'
    },
    {
      id: 'grp-11', cat: 'graph', sub: 'Floyd 最短路径', diff: '基础',
      stem: '求带权图中【任意两顶点之间】的最短路径（允许负权边，但不允许负权回路），经典算法及时间复杂度是：',
      options: ['Dijkstra，O(V²)', 'Floyd，O(V³)', 'Prim，O(V²)', 'BFS，O(V + E)'],
      answer: 1,
      hint: '三层 for 循环，依次允许第 k 个顶点作为中转站！',
      explanation: 'Floyd 算法采用动态规划思想，外层循环枚举中转顶点 k = 0..V-1，内两层更新 `dist[i][j] = min(dist[i][j], dist[i][k] + dist[k][j])`，时间复杂度 O(V³)，支持负权边（无负环）。',
      pitfall: '记牢写 Floyd 代码时，【中转点 k 必须在最外层循环】，写到最内层就错！'
    },
    {
      id: 'grp-12', cat: 'graph', sub: '无向图度数之和', diff: '基础',
      stem: '任意一个含有 V 个顶点、E 条边的无向图，所有顶点的度数之和等于：',
      options: ['E', '2E', 'V + E', 'V × E'],
      answer: 1,
      hint: '每条无向边连着两个顶点，对总度数贡献 2。',
      explanation: '握手定理：无向图所有顶点度数之和恒等于 2E（因此度数为奇数的顶点必然有偶数个）；有向图中所有顶点入度之和 = 出度之和 = E。',
      pitfall: '做图的性质题非常管用：比如判断某度数序列能否构成简单无向图，先看度数和是不是偶数！'
    },
    {
      id: 'grp-13', cat: 'graph', sub: '强连通有向图', diff: '基础',
      stem: '一个含有 n 个顶点的【有向图】要成为强连通图（任意两点互相可达），最少需要多少条有向边？',
      options: ['n - 1', 'n', '2(n - 1)', 'n(n - 1)'],
      answer: 1,
      hint: '把 n 个点首尾相接围成一个单向大圆环！',
      explanation: '构成一个包含所有 n 个顶点的有向大环（0→1→2→...→n-1→0）只需 n 条有向边，此时任意两点沿环都能互相到达！',
      pitfall: '对比记忆：无向连通图最少 n-1 条边（树）；有向强连通图最少 n 条边（有向大环）！'
    },
    {
      id: 'grp-14', cat: 'graph', sub: '并查集路径压缩', diff: '基础',
      stem: '在并查集中引入“路径压缩（Path Compression）”优化发生在哪一个操作中？它有什么作用？',
      options: [
        '发生在 Find 查找中，将沿途所有结点直接挂到树根下，大幅降低树高',
        '发生在 Union 合并中，把所有元素排序',
        '发生在删除元素中，清空数组',
        '仅能用在二叉树中'
      ],
      answer: 0,
      hint: '点下方按钮看一条长链 4→3→2→1→0 在执行 Find(4) 时瞬间被拍扁！',
      explanation: '在 Find(x) 找到树根 root 后，顺手把路径上经过的每个结点都改成直接指向 root，后续再查几乎一次命中！',
      pitfall: '路径压缩 + 按秩/规模合并同时使用时，并查集单次操作均摊复杂度 O(α(n))，可视作常数 O(1)。',
      animLink: { id: 'kruskal', subMode: 'union-find', input: 'U:4-3, U:3-2, U:2-1, U:1-0, F:4, U:5-3, F:5' }
    },
    {
      id: 'grp-15', cat: 'graph', sub: 'Dijkstra 负权边反例', diff: '提高',
      stem: '为什么带负权边的图不能保证 Dijkstra 算法算出正确最短路径？',
      options: [
        '因为数组存不下负数',
        '因为 Dijkstra 假定“已确定集合外的最短 dist 点不可能再通过更远的点绕路变短”，负权边会打破这个贪心假设',
        '因为 Dijkstra 一定会陷入死循环',
        '因为 Dijkstra 只能用于无向图'
      ],
      answer: 1,
      hint: '如果从源点 0 到 1 距离是 5，到 2 距离是 10，但 2→1 有一条 -8 的边呢？',
      explanation: 'Dijkstra 贪心地把当前 dist 最小的顶点（如点 1，距 5）永久锁死，认为别的点距离已经 ≥ 5 不可能再绕出比 5 更短的路；但负权边（如 10 + (-8) = 2 < 5）会让绕远路反而更短，导致锁死结果出错！',
      pitfall: '反例极好记：0→1(权5), 0→2(权10), 2→1(权-8)，Dijkstra 会错把 dist[1] 锁死为 5，而实际是 2！',
      animLink: { id: 'graph-algo', subMode: 'dijkstra', input: 'classic5', extra1: '0' }
    }
  ];

  // 追加 45 道静态题到主库（40 + 45 = 85 题）
  global.DS_QUESTIONS.STATIC_QUESTIONS.push.apply(global.DS_QUESTIONS.STATIC_QUESTIONS, EXTRA_QUESTIONS);

  // ==================== 新增 4 类动态参数随机出题器（总计 9 类！） ====================
  function randInt(lo, hi) { return Math.floor(Math.random() * (hi - lo + 1)) + lo; }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function makeChoices(correctStr, distractors) {
    const set = [correctStr];
    for (const d of distractors) {
      if (d !== correctStr && !set.includes(d)) set.push(d);
      if (set.length === 4) break;
    }
    // 数值题补不同的数，数组题轮换顺序，避免出现重复选项或 NaN。
    let n = 1;
    while (set.length < 4) {
      const list = correctStr.startsWith('[') ? correctStr.slice(1, -1).split(/,\s*/) : [];
      const candidate = list.length > n
        ? '[' + list.slice(n).concat(list.slice(0, n)).join(', ') + ']'
        : String((Number(correctStr) || 0) + n);
      if (!set.includes(candidate)) set.push(candidate);
      n++;
    }
    const mixed = shuffle(set);
    return { options: mixed, answer: mixed.indexOf(correctStr) };
  }

  // 新动态题 6：后缀表达式求值
  function genPostfixEvalQ() {
    const a = randInt(2, 9), b = randInt(1, 6), c = randInt(4, 9), d = randInt(1, 3);
    const val = (a + b) * (c - d);
    const expr = `${a} ${b} + ${c} ${d} - *`;
    const { options, answer } = makeChoices(String(val), [
      String((a + b) * (d - c)),
      String(a + b * c - d),
      String(val + randInt(2, 6)),
      String(Math.max(1, val - randInt(2, 5)))
    ]);
    return {
      id: 'dyn-pfe-' + Date.now() + '-' + randInt(10, 99),
      cat: 'stack', sub: '后缀表达式求值', diff: '基础', dynamic: true,
      stem: `【随机新题】后缀表达式 \`${expr}\` 的运算结果是：`,
      options, answer,
      hint: '遇减号时：后弹出的是被减数 c，先弹出的是减数 d！',
      explanation: `从左到右压栈计算：${a}+${b}=${a + b}；${c}-${d}=${c - d}；最后 (${a + b}) × (${c - d}) = ${val}。`,
      pitfall: '千万别把 c - d 算反成 d - c！'
    };
  }

  // 新动态题 7：二分查找比较次数（带动画直达！）
  function genBinarySearchCmpQ() {
    const set = new Set();
    while (set.size < 9) set.add(randInt(5, 95));
    const arr = Array.from(set).sort((x, y) => x - y);
    const targetIdx = randInt(0, arr.length - 1);
    const key = arr[targetIdx];
    let lo = 0, hi = arr.length - 1, cmp = 0;
    const trace = [];
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      cmp++;
      trace.push(`mid=${mid}(a[${mid}]=${arr[mid]})`);
      if (arr[mid] === key) break;
      else if (arr[mid] > key) hi = mid - 1;
      else lo = mid + 1;
    }
    const { options, answer } = makeChoices(`${cmp} 次`, [
      `${cmp + 1} 次`,
      `${Math.max(1, cmp - 1)} 次`,
      `${cmp + 2} 次`,
      '5 次'
    ]);
    return {
      id: 'dyn-bs-' + Date.now() + '-' + randInt(10, 99),
      cat: 'sort', sub: '二分查找比较次数', diff: '基础', dynamic: true,
      stem: `【随机新题】对有序数组 [${arr.join(', ')}] 进行二分查找（mid 向下取整），查找元素 ${key} 需要比较几次？`,
      options, answer,
      hint: '初始 low=0, high=8，每次算 mid = ⌊(low+high)/2⌋。',
      explanation: `比较轨迹：${trace.join(' → ')}，共比较 ${cmp} 次命中！点下面按钮可直接动画演示这组数。`,
      pitfall: '命中那一次比较也要算进总比较次数里！',
      animLink: { id: 'binary-search', input: arr.join(', '), extra1: String(key) }
    };
  }

  // 新动态题 8：大根堆建堆结果（带动画直达！）
  function genMaxHeapQ() {
    const set = new Set();
    while (set.size < 7) set.add(randInt(10, 90));
    const orig = Array.from(set);
    const a = orig.slice();
    function siftDown(k, n) {
      let cur = k;
      while (true) {
        let l = 2 * cur + 1, r = 2 * cur + 2, mx = cur;
        if (l < n && a[l] > a[mx]) mx = l;
        if (r < n && a[r] > a[mx]) mx = r;
        if (mx !== cur) { const t = a[cur]; a[cur] = a[mx]; a[mx] = t; cur = mx; }
        else break;
      }
    }
    for (let i = Math.floor(a.length / 2) - 1; i >= 0; i--) siftDown(i, a.length);
    const ansStr = `[${a.join(', ')}]`;
    const d1 = orig.slice().sort((x, y) => y - x);
    const d2 = a.slice(); const t2 = d2[1]; d2[1] = d2[2]; d2[2] = t2;
    const d3 = a.slice(); const t3 = d3[2]; d3[2] = d3[5]; d3[5] = t3;
    const { options, answer } = makeChoices(ansStr, [
      `[${d1.join(', ')}]`, `[${d2.join(', ')}]`, `[${d3.join(', ')}]`
    ]);
    return {
      id: 'dyn-heap-' + Date.now() + '-' + randInt(10, 99),
      cat: 'tree', sub: '大根堆构建', diff: '提高', dynamic: true,
      stem: `【随机新题】对初始数组 [${orig.join(', ')}] 采用自底向上调整法建立【大根堆】，建成后的数组为：`,
      options, answer,
      hint: '从下标 2 → 1 → 0 依次向下调整，根换下去后记得继续和它的新孩子比较！',
      explanation: `自底向上 SiftDown 完成后堆序列为 ${ansStr}（堆顶必为最大值 ${a[0]}）。点下方按钮看树形+数组同步下沉动画！`,
      pitfall: '大根堆【不等于】完全降序数组，只要每个父结点 ≥ 左右孩子就合法！',
      animLink: { id: 'heap', input: orig.join(', ') }
    };
  }

  // 新动态题 9：对称矩阵压缩存储下标计算
  function genSymMatrixQ() {
    const i = randInt(4, 9);
    const j = randInt(1, i);
    const swapOrder = Math.random() < 0.45;
    const row = swapOrder ? j : i;
    const col = swapOrder ? i : j;
    const idx = (i * (i - 1)) / 2 + j - 1;
    const { options, answer } = makeChoices(String(idx), [
      String(idx + 1),
      String(Math.max(0, idx - 1)),
      String(idx + 2),
      String((i * (i + 1)) / 2 + j)
    ]);
    return {
      id: 'dyn-sym-' + Date.now() + '-' + randInt(10, 99),
      cat: 'linear', sub: '对称矩阵压缩存储', diff: '提高', dynamic: true,
      stem: `【随机新题】10 阶对称矩阵 A（行列从 1 起）将下三角区按行优先存入一维数组 B[0..] 中，则元素 \`A[${row}][${col}]\` 在 B 中的下标是：`,
      options, answer,
      hint: row < col ? `注意 ${row} < ${col} 在上三角，利用对称性先转为 A[${col}][${row}]！` : '代入公式 i(i-1)/2 + j - 1。',
      explanation: `${row < col ? `由对称性 A[${row}][${col}] = A[${i}][${j}]，` : ''}代入下三角行优先 0-indexed 公式：${i}×(${i}-1)/2 + ${j} - 1 = ${idx}。`,
      pitfall: '做矩阵压缩题务必看清两点：① B 从 0 还是 1 起；② 问的是上三角还是下三角！'
    };
  }

  // 新动态题 10：KMP 1-indexed next 数组手算（带动画直达！）
  function genKmpNextQ() {
    const patterns = ['ABABAAAB', 'ABCABCA', 'AABAAAB', 'ABAABCAB', 'ABACABAB', 'AAABAAA', 'ABABACAB'];
    const pat = patterns[randInt(0, patterns.length - 1)];
    const m = pat.length;
    const nxt0 = new Array(m).fill(0);
    nxt0[0] = -1;
    let i = 0, k = -1;
    while (i < m - 1) {
      if (k === -1 || pat[i] === pat[k]) { i++; k++; nxt0[i] = k; }
      else k = nxt0[k];
    }
    const nxt1 = nxt0.map(v => v + 1);
    const ansStr = nxt1.join(' ');
    const d1 = nxt1.slice(); d1[m - 1] = Math.max(1, (d1[m - 1] % 3) + 1); if (d1.join(' ') === ansStr) d1[m - 2] += 1;
    const d2 = nxt1.slice(); d2[Math.floor(m / 2)] += 1;
    const d3 = nxt0.map(v => Math.max(0, v)).join(' ');
    const { options, answer } = makeChoices(ansStr, [d1.join(' '), d2.join(' '), d3]);
    return {
      id: 'dyn-kmp-' + Date.now() + '-' + randInt(10, 99),
      cat: 'linear', sub: 'KMP next数组', diff: '提高', dynamic: true,
      stem: `【同考点变式】模式串 \`${pat}\`（下标从 1 开始）对应的 408 教材 \`next\` 数组为：`,
      options, answer,
      hint: '1-indexed 的前两位固定是 0 1；也可先算 0-indexed 前缀表再全体 +1。',
      explanation: `模式串 ${pat} 的 0-indexed next 为 [${nxt0.join(', ')}]，整体 +1 得 1-indexed next 数组：${ansStr}。点下方按钮直接单步看推导！`,
      pitfall: '看清下标从 1 起（首位 0，次位 1）还是从 0 起（首位 -1，次位 0）！',
      animLink: { id: 'kmp', subMode: 'next', input: pat }
    };
  }

  // 新动态题 11：前序 + 中序 推导 后序遍历（带动画直达！）
  function genTreeOrderDeduceQ() {
    const shapes = [
      ['A', 'B', 'C', 'D', '#', 'E', 'F'],
      ['A', 'B', 'C', '#', 'D', 'E', 'F'],
      ['A', 'B', 'C', 'D', 'E', 'F', '#'],
      ['P', 'Q', 'R', 'S', 'T', '#', 'U'],
      ['M', 'N', 'K', '#', 'L', 'X', 'Y']
    ];
    const lvl = shapes[randInt(0, shapes.length - 1)];
    const pre = [], ino = [], post = [];
    function walk(idx) {
      if (idx >= lvl.length || lvl[idx] === '#') return;
      pre.push(lvl[idx]);
      walk(2 * idx + 1);
      ino.push(lvl[idx]);
      walk(2 * idx + 2);
      post.push(lvl[idx]);
    }
    walk(0);
    const ansStr = post.join(' ');
    const d1 = post.slice(); const t1 = d1[0]; d1[0] = d1[1]; d1[1] = t1;
    const d2 = post.slice(); const t2 = d2[2]; d2[2] = d2[3]; d2[3] = t2;
    const d3 = ino.slice().reverse();
    const { options, answer } = makeChoices(ansStr, [d1.join(' '), d2.join(' '), d3.join(' ')]);
    return {
      id: 'dyn-trd-' + Date.now() + '-' + randInt(10, 99),
      cat: 'tree', sub: '二叉树遍历推导', diff: '基础', dynamic: true,
      stem: `【同考点变式】已知某二叉树的前序遍历为 \`${pre.join(' ')}\`，中序遍历为 \`${ino.join(' ')}\`，则其后序遍历序列是：`,
      options, answer,
      hint: `前序首元素 ${pre[0]} 是整棵树的根，用它在中序里切开左子树和右子树！`,
      explanation: `由前序定根 (${pre[0]})、中序分左右子树递归还原，可得后序遍历（左-右-根）为：${ansStr}。点下方按钮直接看这棵树的后序遍历动画！`,
      pitfall: '后序遍历最后一个结点永远是整棵树的根结点！可先用这一条秒排干扰项。',
      animLink: { id: 'tree-traversal', subMode: 'postorder', input: lvl.join(', ') }
    };
  }

  // 新动态题 12：希尔排序第一趟 (d = n/2) 结果（带动画直达！）
  function genShellFirstPassQ() {
    const set = new Set();
    while (set.size < 6) set.add(randInt(12, 92));
    const orig = Array.from(set);
    const a = orig.slice();
    const d = 3;
    for (let i = d; i < a.length; i++) {
      const tmp = a[i]; let j = i - d;
      while (j >= 0 && a[j] > tmp) { a[j + d] = a[j]; j -= d; }
      a[j + d] = tmp;
    }
    const ansStr = `[${a.join(', ')}]`;
    const d1 = orig.slice().sort((x, y) => x - y);
    const d2 = a.slice(); const t2 = d2[0]; d2[0] = d2[1]; d2[1] = t2;
    const d3 = a.slice(); const t3 = d3[2]; d3[2] = d3[5]; d3[5] = t3;
    const { options, answer } = makeChoices(ansStr, [`[${d1.join(', ')}]`, `[${d2.join(', ')}]`, `[${d3.join(', ')}]`]);
    return {
      id: 'dyn-sh-' + Date.now() + '-' + randInt(10, 99),
      cat: 'sort', sub: '希尔排序一趟结果', diff: '提高', dynamic: true,
      stem: `【同考点变式】对序列 [${orig.join(', ')}] 取增量 \`d = 3\` 执行一趟希尔排序后，结果是：`,
      options, answer,
      hint: 'd = 3 把 6 个元素分成 3 对：(下标0,3)、(下标1,4)、(下标2,5)，每对内部升序排列！',
      explanation: `三组分别比较交换：(a[0],a[3])、(a[1],a[4])、(a[2],a[5]) 组内排成升序，一趟结果为 ${ansStr}。`,
      pitfall: '希尔排序是按步长 d 跨位置分组插入，不是把前 3 个和后 3 个各排各的！',
      animLink: { id: 'sorting', subMode: 'shell', input: orig.join(', ') }
    };
  }

  // 按给定原题精准生成“离线同考点举一反三变式题”
  global.DS_QUESTIONS.generateVariantForQuestion = function (q) {
    if (!q) return null;
    const s = String((q.sub || '') + ' ' + (q.stem || '')).toLowerCase();
    let gen = null;
    if (/kmp|next/.test(s)) gen = genKmpNextQ();
    else if (/对称矩阵|压缩存储|三角/.test(s)) gen = genSymMatrixQ();
    else if (/后缀|逆波兰/.test(s)) gen = genPostfixEvalQ();
    else if (/循环队列/.test(s)) gen = origGen('stack');
    else if (/出栈|卡特兰|进栈/.test(s)) gen = origGen('stack');
    else if (/前序.*中序|后序|遍历推导/.test(s)) gen = genTreeOrderDeduceQ();
    else if (/哈夫曼|wpl|前缀编码/.test(s)) gen = origGen('tree');
    else if (/堆|top-k|sift/.test(s)) gen = genMaxHeapQ();
    else if (/完全二叉树|叶子/.test(s)) gen = origGen('tree');
    else if (/二分|折半/.test(s)) gen = genBinarySearchCmpQ();
    else if (/希尔/.test(s)) gen = genShellFirstPassQ();
    else if (/快排|快速排序|枢轴|挖坑/.test(s)) gen = origGen('sort');

    // 确保循环队列/出栈、哈夫曼/完全二叉树精确命中对应题型
    if (/循环队列/.test(s)) {
      for (let i = 0; i < 12; i++) { const c = origGen('stack'); if (c && /循环队列/.test(c.sub)) { gen = c; break; } }
    } else if (/出栈|卡特兰/.test(s)) {
      for (let i = 0; i < 12; i++) { const c = origGen('stack'); if (c && /出栈/.test(c.sub)) { gen = c; break; } }
    } else if (/哈夫曼|wpl/.test(s)) {
      for (let i = 0; i < 12; i++) { const c = origGen('tree'); if (c && /哈夫曼/.test(c.sub)) { gen = c; break; } }
    } else if (/完全二叉树|叶子/.test(s)) {
      for (let i = 0; i < 12; i++) { const c = origGen('tree'); if (c && /完全二叉树/.test(c.sub)) { gen = c; break; } }
    }

    if (gen) {
      gen.isVariant = true;
      return gen;
    }
    return null;
  };

  // 包装原 generateDynamicQuestion，把 12 类动态出题器全部接进来！
  const origGen = global.DS_QUESTIONS.generateDynamicQuestion;
  global.DS_QUESTIONS.generateDynamicQuestion = function (cat) {
    const newPool = [];
    if (cat === 'all' || cat === 'linear') newPool.push(genSymMatrixQ, genKmpNextQ);
    if (cat === 'all' || cat === 'stack') newPool.push(genPostfixEvalQ);
    if (cat === 'all' || cat === 'tree') newPool.push(genMaxHeapQ, genTreeOrderDeduceQ);
    if (cat === 'all' || cat === 'sort') newPool.push(genBinarySearchCmpQ, genShellFirstPassQ);

    if (newPool.length && Math.random() < 0.55) {
      return newPool[randInt(0, newPool.length - 1)]();
    }
    return origGen(cat) || (newPool.length ? newPool[randInt(0, newPool.length - 1)]() : null);
  };
})(window);
