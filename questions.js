/* =========================================================================
   数据结构与算法 · 408 / 期末高频题库 & 动态出题引擎 (questions.js)
   每道核心题均支持一键跳转动画演示 (animLink)，彻底打通“刷题 → 看懂过程”
   ========================================================================= */
(function (global) {
  'use strict';

  const CATEGORIES = [
    { id: 'all', name: '全部混刷' },
    { id: 'linear', name: '复杂度与线性表' },
    { id: 'stack', name: '栈和队列' },
    { id: 'tree', name: '树、堆与哈夫曼' },
    { id: 'sort', name: '查找与排序' },
    { id: 'graph', name: '图与最短路/MST' }
  ];

  const STATIC_QUESTIONS = [
    // ==================== 一、复杂度与线性表 ====================
    {
      id: 'lin-01',
      cat: 'linear',
      sub: '时间复杂度',
      diff: '基础',
      stem: '下列代码段的时间复杂度是：\n`int i = 1; while (i < n) { i = i * 2; }`',
      options: ['O(log₂n)', 'O(n)', 'O(n log₂n)', 'O(√n)'],
      answer: 0,
      hint: '设循环执行了 k 次，看看 2^k 何时达到 n。',
      explanation: '每执行一次循环，i 翻倍：1 → 2 → 4 → ... → 2^k。当 2^k ≥ n 时退出，故 k = ⌈log₂n⌉，时间复杂度为 O(log₂n)。',
      pitfall: '只要循环变量按固定倍数（×2、×3 或 ÷2）变化，循环次数就是对数级 O(log n)。'
    },
    {
      id: 'lin-02',
      cat: 'linear',
      sub: '时间复杂度',
      diff: '提高',
      stem: '（408 经典）下列代码段的时间复杂度是：\n`int s = 0, i = 0; while (s < n) { i++; s += i; }`',
      options: ['O(log₂n)', 'O(√n)', 'O(n)', 'O(n²)'],
      answer: 1,
      hint: '写出第 k 次循环结束时 s 的累加和表达式：1 + 2 + ... + k。',
      explanation: '循环执行 k 次后，s = 1 + 2 + ... + k = k(k+1)/2。令 k(k+1)/2 ≥ n，解得 k ≈ √(2n)，所以时间复杂度是 O(√n)。',
      pitfall: '不要看到单层 while 就直接选 O(n)！必须写出退出条件关于 k 的不等式再解出 k。'
    },
    {
      id: 'lin-03',
      cat: 'linear',
      sub: '顺序表操作',
      diff: '基础',
      stem: '在长度为 n 的顺序表第 i 个位置（1 ≤ i ≤ n+1）插入一个新元素，若每个位置插入概率相等，则平均需要移动元素的次数是：',
      options: ['n', 'n / 2', '(n - 1) / 2', '(n + 1) / 2'],
      answer: 1,
      hint: '第 1 位插要移 n 次，第 n+1 位插要移 0 次，一共 n+1 个等概率位置。',
      explanation: '共有 n+1 个合法插入位置，移动次数从 0 到 n，求和为 n(n+1)/2，除以总位置数 (n+1) 得平均移动次数 n/2。',
      pitfall: '对比记忆：顺序表【插入】平均移动 n/2 次；【删除】平均移动 (n-1)/2 次。',
      animLink: { id: 'seq-list', subMode: 'insert', input: '12, 25, 38, 50, 64', extra1: '30', extra2: '3' }
    },
    {
      id: 'lin-04',
      cat: 'linear',
      sub: '单链表指针',
      diff: '基础',
      stem: '在单链表中，要在指针 p 所指结点【之后】插入新结点 s，正确的两句语句顺序是：',
      options: [
        'p->next = s; s->next = p->next;',
        's->next = p->next; p->next = s;',
        's->next = p; p->next = s;',
        'p->next = s->next; s->next = p;'
      ],
      answer: 1,
      hint: '如果先修改 p->next，原来 p 后面的结点还能找到吗？',
      explanation: '必须先执行 s->next = p->next 让 s 接住原后继结点，再执行 p->next = s。若顺序颠倒，p->next 被覆盖为 s，随后 s->next = p->next 会形成自环并导致后面整条链表断链丢失！',
      pitfall: '单链表插入铁律：先连后（s->next = p->next），再断前（p->next = s）。',
      animLink: { id: 'linked-list', subMode: 'insert', input: '10, 20, 30, 40', extra1: '25', extra2: '3' }
    },
    {
      id: 'lin-05',
      cat: 'linear',
      sub: '单链表特性',
      diff: '提高',
      stem: '已知一个长度为 n 的单链表，仅给出指向某非尾结点 p 的指针（没有头指针），能否在 O(1) 时间内实现“在 p 之前插入新结点 s”？',
      options: [
        '不能，必须从头遍历找前驱，O(n)',
        '能：先将 s 插在 p 之后，再交换 p->data 与 s->data',
        '能：直接执行 s->next = p 即可',
        '不能，单链表无法修改结点数据域'
      ],
      answer: 1,
      hint: '“前插”可以偷天换日变成“后插 + 换值”！',
      explanation: '非常经典的 408 技巧（偷天换日法）：先把 s 插到 p 后面（O(1)），然后把 p->data 和 s->data 互换！逻辑上等价于在原 p 前面插入了新数据，时间复杂度仅 O(1)。',
      pitfall: '同理，如果要求 O(1) 删除非尾结点 p，也可以把后继 q=p->next 的值拷进 p，再删掉 q！',
      animLink: { id: 'linked-list', subMode: 'insert', input: '10, 20, 30, 40', extra1: '25', extra2: '2' }
    },
    {
      id: 'lin-06',
      cat: 'linear',
      sub: '顺序表 vs 链表',
      diff: '基础',
      stem: '若某线性表最常用的操作是“按序号快速读取第 i 个元素”和“在表尾增删元素”，则最节省时间的存储结构是：',
      options: ['单链表', '双向链表', '顺序表（数组）', '带尾指针的单循环链表'],
      answer: 2,
      hint: '谁支持 O(1) 随机存取？',
      explanation: '顺序表支持 O(1) 随机存取（直接通过首地址 + i×单元大小计算），且在表尾增删无需移动其他元素也是 O(1)。链表按序号查找需要 O(n) 遍历。',
      pitfall: '“按位随机存取”直接选顺序表；“频繁在已知指针位置中间插删”选链表。',
      animLink: { id: 'seq-list', subMode: 'insert', input: '12, 25, 38, 50, 64', extra1: '77', extra2: '6' }
    },
    {
      id: 'lin-07',
      cat: 'linear',
      sub: '链表头插法',
      diff: '基础',
      stem: '将元素 1, 2, 3, 4 依次采用【头插法】插入初始为空的带头结点单链表，最终从头到尾遍历链表得到的序列是：',
      options: ['1, 2, 3, 4', '4, 3, 2, 1', '1, 4, 3, 2', '2, 3, 4, 1'],
      answer: 1,
      hint: '每次新元素都插在 Head 紧后面，后来的排最前面。',
      explanation: '头插法每插入一个新元素都放在首元结点位置，相当于一个栈的压入效果，最终链表元素顺序与输入顺序完全相反：4 → 3 → 2 → 1。',
      pitfall: '408 写“原地逆置单链表”大题时，最简洁的思路就是“摘下每个结点重新头插”！',
      animLink: { id: 'linked-list', subMode: 'head-insert', input: '3, 2, 1', extra1: '4', extra2: '1' }
    },
    {
      id: 'lin-08',
      cat: 'linear',
      sub: '循环链表指针',
      diff: '提高',
      stem: '若只想设一个指针就能在 O(1) 时间内同时访问链表的【表头】和【表尾】（支持表头删、表尾插），应选用：',
      options: [
        '仅设头指针的单循环链表',
        '仅设尾指针的单循环链表',
        '仅设头指针的单链表',
        '仅设尾指针的单链表'
      ],
      answer: 1,
      hint: '尾结点的 next 指向谁？',
      explanation: '在单循环链表中，若只设尾指针 rear：表尾就是 rear（O(1)），表头就是 rear->next（O(1)）！而若只设头指针，找表尾仍需 O(n) 遍历。',
      pitfall: '这道题几乎是考研选择题常客：单循环链表设【尾指针】比设头指针功能强得多。'
    },

    // ==================== 二、栈和队列 ====================
    {
      id: 'stk-01',
      cat: 'stack',
      sub: '出栈序列判断',
      diff: '基础',
      stem: '元素 1, 2, 3, 4 依次进栈（期间可随时出栈），下列哪一个出栈序列是【不可能】出现的？',
      options: ['4, 3, 2, 1', '2, 4, 3, 1', '3, 2, 4, 1', '3, 1, 4, 2'],
      answer: 3,
      hint: '先出 3 说明 1 和 2 已经在栈里了，谁在栈顶？',
      explanation: '若第一个出栈的是 3，说明 1、2 已依次入栈且尚未出栈，此时栈内从底到顶为 [1, 2]。2 压在 1 上面，所以 2 必须比 1 先出栈，不可能在 3 之后立刻出 1！',
      pitfall: '秒杀规律（408 必记）：对于任意先出栈的元素 x，所有比 x 小且尚未出栈的元素，出栈顺序必须是严格【降序】！'
    },
    {
      id: 'stk-02',
      cat: 'stack',
      sub: '卡特兰数',
      diff: '提高',
      stem: '4 个不同元素依次进栈，总共可能产生多少种不同的合法出栈序列？',
      options: ['12', '14', '16', '24'],
      answer: 1,
      hint: '卡特兰数公式：C(2n, n) / (n + 1)。',
      explanation: 'n 个元素进栈的合法出栈序列总数等于第 n 个卡特兰数：C(2n, n)/(n+1)。当 n = 4 时，C(8, 4)/5 = 70 / 5 = 14 种。',
      pitfall: '顺手记住前几项卡特兰数：n=1→1, n=2→2, n=3→5, n=4→14, n=5→42，考试不用现算！'
    },
    {
      id: 'stk-03',
      cat: 'stack',
      sub: '中缀转后缀',
      diff: '提高',
      stem: '（408 真题风格）中缀表达式 `a + b * (c - d) - e / f` 对应的后缀表达式（逆波兰式）是：',
      options: [
        'a b c d - * + e f / -',
        'a b + c d - * e f / -',
        'a b c d - * e f / - +',
        'a b c - d * + e f / -'
      ],
      answer: 0,
      hint: '先算 (c-d)，再乘 b，再加 a；另一边算 e/f，最后相减。',
      explanation: '按运算符优先级加括号：((a + (b * (c - d))) - (e / f))。逐层把运算符移到对应右括号位置：c d - → b c d - * → a b c d - * + → e f / → 整体相减得 a b c d - * + e f / -。',
      pitfall: '转后缀时操作数相对顺序永远不变（始终是 a b c d e f），且遇到同级运算符时栈顶必须先弹出（左优先）。',
      animLink: { id: 'stack-expr', subMode: 'infix', input: 'a+b*(c-d)-e/f' }
    },
    {
      id: 'stk-04',
      cat: 'stack',
      sub: '循环队列公式',
      diff: '基础',
      stem: '数组 Q[0..7]（容量 MAX = 8）实现循环队列，队头指针 front 指向队头元素，队尾指针 rear 指向队尾元素的下一个位置。当前 front = 5，rear = 2，队列中共有几个元素？',
      options: ['3', '4', '5', '6'],
      answer: 2,
      hint: '套用通用公式：(rear - front + MAX) % MAX。',
      explanation: '元素个数 = (rear - front + MAX) % MAX = (2 - 5 + 8) % 8 = 5 个（分别存放在下标 5, 6, 7, 0, 1）。',
      pitfall: '记住：容量为 M 的循环队列牺牲一个单元判满时，最多存 M-1 个元素，判满条件为 (rear + 1) % M == front。',
      animLink: { id: 'circular-queue', input: 'E:10, E:20, E:30, D, E:40, E:50, E:60, E:70, D, E:80' }
    },
    {
      id: 'stk-05',
      cat: 'stack',
      sub: '括号匹配',
      diff: '基础',
      stem: '用栈检验括号序列 `{[(])}` 是否匹配时，算法会在扫描到哪一个字符时立刻判定失败？',
      options: ['第一个 `[`', '第一个 `(`', '第一个 `]`', '最后一个 `}`'],
      answer: 2,
      hint: '前面三个左括号依次入栈后，栈顶是谁？',
      explanation: '`{`、`[`、`(` 依次入栈，此时栈顶为 `(`。紧接着扫描到 `]`，弹出栈顶 `(` 发现不配对，立刻返回 false！',
      pitfall: '括号匹配算法有 3 种失败情况：右括号遇栈空、弹出类型不匹配、扫描结束后栈非空。',
      animLink: { id: 'stack-expr', subMode: 'bracket', input: '{[(])}' }
    },
    {
      id: 'stk-06',
      cat: 'stack',
      sub: '后缀表达式求值',
      diff: '基础',
      stem: '后缀表达式 `6 2 3 + - 3 8 2 / + *` 的计算结果是：',
      options: ['7', '14', '21', '-7'],
      answer: 0,
      hint: '用操作数栈：遇减号/除号时，【先弹出来的是右操作数】！',
      explanation: '逐步压栈：6,2,3 遇 + 得 5 → 6,5 遇 - 得 6-5=1 → 1,3,8,2 遇 / 得 8/2=4 → 1,3,4 遇 + 得 7 → 1,7 遇 * 得 7！',
      pitfall: '最容易踩坑的地方：遇到 `-` 或 `/` 时，先出栈的 b 在符号右边，后出栈的 a 在左边，算的是 a - b 和 a / b！'
    },
    {
      id: 'stk-07',
      cat: 'stack',
      sub: '共享栈判满',
      diff: '基础',
      stem: '两个栈共享数组 S[0..n-1]，栈 1 栈顶 top1 从 -1 开始向上长，栈 2 栈顶 top2 从 n 开始向下长，则共享栈【满】的条件是：',
      options: ['top1 == top2', 'top1 + 1 == top2', 'top1 == n - 1', 'top2 - top1 == 0'],
      answer: 1,
      hint: '两栈顶指针“贴在一起”就没有空格子了。',
      explanation: 'top1 指向栈 1 当前栈顶元素，top2 指向栈 2 当前栈顶元素。当 top1 + 1 == top2（即 top2 - top1 == 1）时，两栈之间已经没有空闲单元，栈满。',
      pitfall: '画个 n=4 的草图验证（如 top1=1, top2=2），0,1 给栈1，2,3 给栈2，正好占满！'
    },

    // ==================== 三、树、堆与哈夫曼 ====================
    {
      id: 'tree-01',
      cat: 'tree',
      sub: '二叉树遍历推导',
      diff: '基础',
      stem: '已知一棵二叉树的前序遍历为 `A B D E C F`，中序遍历为 `D B E A C F`，则它的后序遍历序列是：',
      options: ['D E B F C A', 'D E B C F A', 'E D B F C A', 'D B E F C A'],
      answer: 0,
      hint: '前序首字母 A 是根，在中序里把树切成左子树 DBE 和右子树 CF。',
      explanation: '根为 A；左子树中序 DBE、前序 BDE → 根为 B，左 D 右 E，后序 DEB；右子树中序 CF、前序 CF → 根为 C，左空右 F，后序 FC。拼起来（左-右-根）得 D E B F C A。',
      pitfall: '注意 C F 在中序和前序里都是 C 在前 F 在后，说明 F 是 C 的【右】孩子！',
      animLink: { id: 'tree-traversal', subMode: 'postorder', input: 'A, B, C, D, E, #, F' }
    },
    {
      id: 'tree-02',
      cat: 'tree',
      sub: '二叉树结点性质',
      diff: '基础',
      stem: '一棵完全二叉树共有 768 个结点，则该二叉树中叶子结点（度为 0）的个数是：',
      options: ['383', '384', '385', '386'],
      answer: 1,
      hint: '完全二叉树中度为 1 的结点只能是 0 个或 1 个，再结合 n0 = n2 + 1。',
      explanation: '由总结点数 n = n0 + n1 + n2 且 n0 = n2 + 1，得 n = 2n0 + n1 - 1。因为 n = 768 是偶数，所以 n1 必为 1（奇数才能凑偶），故 2n0 = 768 → n0 = 384！（速记：完全二叉树叶子数 = ⌈n / 2⌉）。',
      pitfall: '408 必背神公式：任意二叉树 n0 = n2 + 1；完全二叉树叶子数直接就是 ⌈n/2⌉！'
    },
    {
      id: 'tree-03',
      cat: 'tree',
      sub: '遍历唯一性',
      diff: '基础',
      stem: '下列哪一组遍历序列【不能】唯一确定一棵二叉树？',
      options: ['前序遍历 + 中序遍历', '后序遍历 + 中序遍历', '层序遍历 + 中序遍历', '前序遍历 + 后序遍历'],
      answer: 3,
      hint: '必须有哪一种遍历来区分“左子树和右子树的分界线”？',
      explanation: '前序与后序只能确定祖先和子孙关系，当某结点只有一个孩子时，无法区分它是左孩子还是右孩子！必须配合【中序遍历】才能划清左右子树边界。',
      pitfall: '一句话记住：没有【中序】，免谈唯一确定二叉树！'
    },
    {
      id: 'tree-04',
      cat: 'tree',
      sub: '二叉搜索树 BST',
      diff: '基础',
      stem: '对一棵非空二叉搜索树（BST）进行哪种遍历，一定能得到关键字严格递增的有序序列？',
      options: ['前序遍历', '中序遍历', '后序遍历', '层序遍历'],
      answer: 1,
      hint: 'BST 满足 左 < 根 < 右。',
      explanation: '因为 BST 任意结点都满足“左子树所有值 < 根 < 右子树所有值”，而中序遍历正好按“左 → 根 → 右”访问，所以输出必定递增有序！',
      pitfall: '反过来也常考：给你一棵树判断是不是 BST，最快的方法就是看它的中序遍历是不是递增的！',
      animLink: { id: 'bst', subMode: 'build', input: '50, 30, 70, 20, 40, 60, 80, 35' }
    },
    {
      id: 'tree-05',
      cat: 'tree',
      sub: '大根堆构建',
      diff: '提高',
      stem: '对初始序列 `[15, 28, 10, 45, 32, 50, 18]` 采用自底向上调整法建立【大根堆】，建堆完成后的数组序列是：',
      options: [
        '[50, 45, 18, 28, 32, 10, 15]',
        '[50, 45, 32, 28, 18, 15, 10]',
        '[50, 32, 45, 28, 15, 10, 18]',
        '[50, 45, 15, 28, 32, 10, 18]'
      ],
      answer: 0,
      hint: '从下标 ⌊7/2⌋-1 = 2（值 10）开始，依次调下标 2 → 1 → 0。',
      explanation: '① 调下标 2(10)：与右左孩子(50,18)中较大者 50 交换 → [15,28,50,45,32,10,18]；\n② 调下标 1(28)：与较大孩子 45 交换 → [15,45,50,28,32,10,18]；\n③ 调下标 0(15)：先与 50 交换得 [50,45,15,...]，15 下沉到下标 2 后比右孩子 18 小，再与 18 交换 → [50,45,18,28,32,10,15]！',
      pitfall: '最容易忘的一步：15 从根换到下标 2 后，必须继续往下比它的新孩子（10 和 18），不能换一次就停！',
      animLink: { id: 'heap', input: '15, 28, 10, 45, 32, 50, 18' }
    },
    {
      id: 'tree-06',
      cat: 'tree',
      sub: '建堆复杂度',
      diff: '提高',
      stem: '（408 高频陷阱）对 n 个元素的无序数组，采用自底向上 SiftDown 方法建立初始堆的时间复杂度是：',
      options: ['O(1)', 'O(log₂n)', 'O(n)', 'O(n log₂n)'],
      answer: 2,
      hint: '越底层的结点数量越多，但下沉高度越小！错位相减求和收敛到线性。',
      explanation: '虽然单次 SiftDown 最坏 O(log n)，但一半以上结点是叶子（下沉 0 层），1/4 结点最多下沉 1 层……级数求和总比较次数不超过 4n，因此建堆时间复杂度是 O(n)！',
      pitfall: '区分：建初始堆 = O(n)；整个堆排序（建堆 + n-1 次取顶调整）= O(n log n)！',
      animLink: { id: 'heap', input: '53, 17, 78, 9, 45, 65, 87, 32' }
    },
    {
      id: 'tree-07',
      cat: 'tree',
      sub: '哈夫曼树 WPL',
      diff: '基础',
      stem: '已知 5 个叶结点的权值分别为 `{2, 3, 5, 7, 11}`，构造哈夫曼树后，该树的带权路径长度 WPL 为：',
      options: ['55', '60', '62', '65'],
      answer: 1,
      hint: '秒杀口诀：WPL = 每次合并产生的新父结点权值之和！',
      explanation: '每次选最小两棵合并：\n① 2+3 = 5（剩 5,5,7,11）\n② 5+5 = 10（剩 7,10,11）\n③ 7+10 = 17（剩 11,17）\n④ 11+17 = 28。\n所以 WPL = 5 + 10 + 17 + 28 = 60！',
      pitfall: '根本不用画完整棵树数层数！直接把每次新合并出的非叶结点加起来就是 WPL！',
      animLink: { id: 'huffman', input: '2, 3, 5, 7, 11' }
    },
    {
      id: 'tree-08',
      cat: 'tree',
      sub: '哈夫曼树性质',
      diff: '基础',
      stem: '由 n 个权值构造的一棵哈夫曼树，关于其结点总数与形态，下列说法正确的是：',
      options: [
        '总结点数为 2n，形态一定唯一',
        '总结点数为 2n - 1，且不存在度为 1 的结点',
        '总结点数为 2n - 1，且左子树权值一定小于右子树',
        '权值越大的叶子，离根结点越远'
      ],
      answer: 1,
      hint: '每次合并两棵树产生 1 个新分支结点，一共合并 n-1 次。',
      explanation: 'n 个叶子合并 n-1 次产生 n-1 个度为 2 的结点，没有度为 1 的结点，总结点数 = n + (n-1) = 2n-1。哈夫曼树形态不唯一（左右子树可交换，等权时合并顺序也可变），但 WPL 一定唯一且最小。',
      pitfall: '权值越大的叶子离根越【近】（编码越短），这样才能让总 WPL 最小！',
      animLink: { id: 'huffman', input: '5, 29, 7, 8, 14, 23' }
    },
    {
      id: 'tree-09',
      cat: 'tree',
      sub: '森林与二叉树转换',
      diff: '提高',
      stem: '将一棵普通树转换为二叉树（左孩子右兄弟表示法）后，原树中结点 A 的【右兄弟】在二叉树中变成了 A 的：',
      options: ['左孩子', '右孩子', '双亲结点', '兄弟结点'],
      answer: 1,
      hint: '名字已经剧透了：“左孩子，右兄弟”。',
      explanation: '左孩子右兄弟表示法规定：二叉树的左指针指向该结点的【第一个孩子】，右指针指向该结点的【下一个右兄弟】。因此转换后的二叉树根结点一定没有右子树（因为一棵树只有一个根，没有兄弟）。',
      pitfall: '延伸考点：树的先根遍历 = 对应二叉树的前序遍历；树的后根遍历 = 对应二叉树的【中序】遍历！'
    },

    // ==================== 四、查找与排序 ====================
    {
      id: 'sort-01',
      cat: 'sort',
      sub: '二分查找',
      diff: '基础',
      stem: '对长度为 10 的有序表 `[3, 9, 14, 21, 28, 35, 42, 56, 68, 81]` 进行二分查找（mid 向下取整），查找元素 35 需要比较几次？',
      options: ['2 次', '3 次', '4 次', '5 次'],
      answer: 1,
      hint: '下标 0..9：第 1 次 mid = ⌊(0+9)/2⌋ = 4。',
      explanation: '① low=0, high=9 → mid=4, a[4]=28 < 35 → low=5；\n② low=5, high=9 → mid=7, a[7]=56 > 35 → high=6；\n③ low=5, high=6 → mid=5, a[5]=35 命中！共比较 3 次。',
      pitfall: '注意题目问的是 mid 向下取整还是向上取整！408 习惯用 ⌊(low+high)/2⌋。',
      animLink: { id: 'binary-search', input: '3, 9, 14, 21, 28, 35, 42, 56, 68, 81', extra1: '35' }
    },
    {
      id: 'sort-02',
      cat: 'sort',
      sub: '二分查找判定树',
      diff: '提高',
      stem: '对含有 1000 个元素的有序数组进行二分查找，查找【成功】时最多需要比较多少次？',
      options: ['9 次', '10 次', '11 次', '12 次'],
      answer: 1,
      hint: '最大比较次数 = 折半查找判定树的高度 = ⌊log₂n⌋ + 1。',
      explanation: '2^9 = 512 < 1000 < 1024 = 2^10，所以 ⌊log₂1000⌋ + 1 = 9 + 1 = 10 次！',
      pitfall: '1000 个元素最多只查 10 次，这就是 O(log₂n) 的威力。'
    },
    {
      id: 'sort-03',
      cat: 'sort',
      sub: '快速排序划分',
      diff: '提高',
      stem: '（严蔚敏教材 & 408 经典）对序列 `[49, 38, 65, 97, 76, 13, 27, 49]` 以首元素 49 为枢轴进行一趟快速排序（挖坑法）后，序列变为：',
      options: [
        '[27, 38, 13, 49, 76, 97, 65, 49]',
        '[13, 27, 38, 49, 49, 65, 76, 97]',
        '[27, 38, 13, 49, 65, 97, 76, 49]',
        '[38, 27, 13, 49, 76, 97, 65, 49]'
      ],
      answer: 0,
      hint: 'high 先从右找 <49 的 27 填到 0 位，low 再找 >49 的 65 填到 6 位……点下方按钮直接看动画！',
      explanation: '挖坑法轨迹：pivot=49，0 位成坑 → 27 填 0 位 → 65 填 6 位 → 13 填 2 位 → 97 填 5 位 → low=high=3，49 填入 3 位，得 [27, 38, 13, 49, 76, 97, 65, 49]！',
      pitfall: '看到右边最后一个 49 了吗？因为判定是 >= pivot，high 直接跳过它继续左移，所以 27 才是第一个被搬到最左边的！',
      animLink: { id: 'sorting', subMode: 'quick', input: '49, 38, 65, 97, 76, 13, 27, 49' }
    },
    {
      id: 'sort-04',
      cat: 'sort',
      sub: '排序稳定性',
      diff: '基础',
      stem: '下列排序算法中，全部属于【不稳定】排序的一组是：',
      options: [
        '直接插入排序、归并排序、冒泡排序',
        '快速排序、堆排序、希尔排序、简单选择排序',
        '快速排序、归并排序、基数排序',
        '冒泡排序、希尔排序、堆排序'
      ],
      answer: 1,
      hint: '408 经典口诀：“快些选堆”（不稳定的四个好兄弟）！',
      explanation: '背死这句考研神口诀：【快（快排）、些（希尔）、选（简单选择）、堆（堆排序）】不稳定；其余经典排序（插、冒、归、基、折半插）全是稳定排序！',
      pitfall: '凡是存在“跨步长远距离交换”的排序，几乎都不稳定。'
    },
    {
      id: 'sort-05',
      cat: 'sort',
      sub: '排序最坏情况',
      diff: '基础',
      stem: '若待排序序列本身已经【基本有序】，下列哪种排序算法效率最高（接近 O(n)），而哪种常规写法反而最慢（退化为 O(n²)）？',
      options: [
        '直接插入最快；首元素枢轴快排最慢',
        '首元素枢轴快排最快；直接插入最慢',
        '简单选择最快；归并排序最慢',
        '堆排序最快；冒泡排序最慢'
      ],
      answer: 0,
      hint: '基本有序时，直接插入内层 while 几乎不进循环；首元素快排每次只能划出 0 和 n-1 两边！',
      explanation: '基本有序时，直接插入排序和带提前退出标志的冒泡排序只需约 n-1 次比较（O(n)）；而每次选首元素作枢轴的快排，划分极度偏斜，递归深度达 n 层，退化为 O(n²)！',
      pitfall: '所以工程上快排通常会“随机选枢轴”或“三数取中”来避免有序退化！',
      animLink: { id: 'sorting', subMode: 'insertion', input: '10, 20, 30, 25, 40, 50' }
    },
    {
      id: 'sort-06',
      cat: 'sort',
      sub: '排序特征识别',
      diff: '提高',
      stem: '对初始序列 `[49, 38, 65, 97, 76, 13, 27, 49]` 做某排序算法两趟后得到 `[13, 27, 49, 38, 65, 49, 76, 97]`，最有可能采用的是：',
      options: ['直接插入排序', '冒泡排序', '简单选择排序', '归并排序'],
      answer: 1,
      hint: '观察最后两个元素 76 和 97，它们是不是最大的两个数且已经归位？再看前 3 个并不有序。',
      explanation: '直接插入 2 趟后前 3 个应有序但末尾无规律；简单选择 2 趟应让最小 2 个就位（13, 27 在头，但 97 不一定会跑到最尾）；只有冒泡排序经过 2 趟后，最大的两个元素 97、76 沉到最右端，且前面 13、27 往前冒了一步！',
      pitfall: '408 辨别排序种类必看 3 点：每趟是不是固定最终位置？全局最值在哪头？前几个是不是局部有序？',
      animLink: { id: 'sorting', subMode: 'bubble', input: '49, 38, 65, 97, 76, 13, 27, 49' }
    },
    {
      id: 'sort-07',
      cat: 'sort',
      sub: '比较次数与初态无关',
      diff: '提高',
      stem: '下列排序算法中，关键字【比较次数】与初始序列排列状态完全无关的是：',
      options: ['直接插入排序', '冒泡排序', '简单选择排序', '快速排序'],
      answer: 2,
      hint: '哪个算法哪怕数组本来就有序，也死板地每次把后面全扫一遍找最小值？',
      explanation: '简单选择排序第 i 趟必须把剩下 n-i 个元素全部比一遍才能确定最小元，总比较次数恒为 n(n-1)/2，与初始是否有序毫无关系！',
      pitfall: '口诀：比较次数与初态无关记【选（简单选择）、基（基数）】；趟数与初态无关记【插、选、归、基、堆】！'
    },
    {
      id: 'sort-08',
      cat: 'sort',
      sub: 'Top-K 场景',
      diff: '基础',
      stem: '从 100 万个无序成绩中快速选出【前 10 名】最高分，最适合采用哪种排序/数据结构思想？',
      options: ['冒泡排序', '堆排序（维护大小为 10 的小根堆）', '归并排序', '希尔排序'],
      answer: 1,
      hint: '不需要把 100 万个数全排好，只需要守住前 10 名的门槛！',
      explanation: '求最大的 K 个数，维护一个大小为 K 的【小根堆】：堆顶就是前 K 名的“守门员”（第 K 大）。新数比堆顶大就替换并下沉，时间复杂度仅 O(n log K)，空间仅 O(K)！',
      pitfall: '经典反直觉易错点：找前 K 【大】用【小】根堆，找前 K 【小】用【大】根堆！',
      animLink: { id: 'sorting', subMode: 'heapSort', input: '49, 38, 65, 97, 76, 13, 27, 49' }
    },

    // ==================== 五、图与最短路/MST ====================
    {
      id: 'grp-01',
      cat: 'graph',
      sub: '图存储与遍历复杂度',
      diff: '基础',
      stem: '设图有 V 个顶点、E 条边，采用【邻接表】存储时，BFS 和 DFS 遍历的时间复杂度均为：',
      options: ['O(V)', 'O(E)', 'O(V + E)', 'O(V²)'],
      answer: 2,
      hint: '每个顶点访问一次，每条边扫描一次（无向图两次）。',
      explanation: '邻接表遍历时，每个顶点入队/递归 1 次（O(V)），且每个顶点的边链表扫一遍总边数 O(E)，合计 O(V + E)。若改用邻接矩阵，查每行邻接点需 O(V)，总计 O(V²)。',
      pitfall: '稀疏图（E 远小于 V²）选邻接表；稠密图选邻接矩阵。',
      animLink: { id: 'graph-traversal', subMode: 'bfs', input: 'undirected6', extra1: '0' }
    },
    {
      id: 'grp-02',
      cat: 'graph',
      sub: 'BFS 最短路径',
      diff: '基础',
      stem: '求一个【无权图】（每条边长度都看作 1）中从顶点 s 到其他各顶点的最短路径，最简单高效的算法是：',
      options: ['DFS 深度优先搜索', 'BFS 广度优先搜索', 'Kruskal 算法', '拓扑排序'],
      answer: 1,
      hint: '谁是按距离起点 1 条边、2 条边、3 条边像水波纹一样一层层往外扩的？',
      explanation: 'BFS 借助队列按距起点的边数由近及远逐层访问，第一次到达某顶点时的路径必定是无权图中的最短路径，时间仅 O(V + E)！',
      pitfall: '无权图最短路 = BFS；非负权图单源最短路 = Dijkstra；所有顶点对最短路 = Floyd！',
      animLink: { id: 'graph-traversal', subMode: 'bfs', input: 'undirected6', extra1: '0' }
    },
    {
      id: 'grp-03',
      cat: 'graph',
      sub: 'Dijkstra 手算',
      diff: '提高',
      stem: '在带权无向图（边集：0-1权10, 0-2权3, 1-2权4, 1-3权2, 2-3权8, 2-4权2, 3-4权7）中，用 Dijkstra 求从源点 0 到顶点 3 的最短路径长度是：',
      options: ['11', '10', '9', '12'],
      answer: 2,
      hint: '别只盯着直连 0→2→3 (11)，绕一下顶点 1 试试！',
      explanation: '走 0 → 2 (权3) → 1 (权4，累计7) → 3 (权2，累计9)！比 0→2→3 (11) 和 0→1→3 (12) 都更短！点下面按钮亲眼看每轮松弛过程。',
      pitfall: 'Dijkstra 每一轮必须挑【未确定集合里 dist 最小】的顶点扩张，且不能处理含负权边的图！',
      animLink: { id: 'graph-algo', subMode: 'dijkstra', input: 'classic5', extra1: '0' }
    },
    {
      id: 'grp-04',
      cat: 'graph',
      sub: 'Prim 最小生成树',
      diff: '提高',
      stem: '还是上面那张 5 顶点带权图（边集：0-1权10, 0-2权3, 1-2权4, 1-3权2, 2-3权8, 2-4权2, 3-4权7），它的最小生成树（MST）总权值是：',
      options: ['10', '11', '12', '14'],
      answer: 1,
      hint: '5 个顶点需要选 4 条不构成环的最轻边！',
      explanation: '选边顺序（Prim 从 0 出发）：(0-2, 权3) → (2-4, 权2) → (2-1, 权4) → (1-3, 权2)，总权值 = 3 + 2 + 4 + 2 = 11。',
      pitfall: 'Prim 与 Dijkstra 长得极像，唯一区别：Prim 更新的是“到生成树集合的单边权 w”，Dijkstra 更新的是“到源点 0 的累加距离 dist[u]+w”！',
      animLink: { id: 'graph-algo', subMode: 'prim', input: 'classic5', extra1: '0' }
    },
    {
      id: 'grp-05',
      cat: 'graph',
      sub: '图的连通与边数',
      diff: '基础',
      stem: '一个含有 n 个顶点的无向图，要【确保】它在任何边分布下都一定是连通图，至少需要多少条边？',
      options: ['n - 1', 'n', '(n - 1)(n - 2) / 2 + 1', 'n(n - 1) / 2'],
      answer: 2,
      hint: '最坏情况：先把其中 n-1 个顶点连成完全图，还剩 1 个孤立点！',
      explanation: '把 n-1 个顶点连满需要 C(n-1, 2) = (n-1)(n-2)/2 条边，此时第 n 个点依然孤立；只要再多加 1 条边，就必然连通！所以“确保连通”最少边数是 (n-1)(n-2)/2 + 1。',
      pitfall: '千万分清两句考题：“连通图最少有几条边”= n-1（一棵树）；“确保任意分布都连通最少几条边”= (n-1)(n-2)/2 + 1！'
    },
    {
      id: 'grp-06',
      cat: 'graph',
      sub: '拓扑排序与环检测',
      diff: '基础',
      stem: '对一个有向图进行拓扑排序，若最终输出的顶点数【小于】图的总顶点数 V，则说明该有向图：',
      options: ['不是连通图', '一定存在有向环', '存在多个入度为 0 的顶点', '边数太少'],
      answer: 1,
      hint: '环上的顶点入度永远不可能减到 0！',
      explanation: '拓扑排序不断取出入度为 0 的顶点并删除其出边。若有向图中存在回路（环），环内所有顶点的入度始终 ≥ 1，永远无法入队输出，因此可用拓扑排序判断有向图是否有环。',
      pitfall: '一个有向无环图（DAG）的拓扑序列不一定唯一；什么时候唯一？当且仅当每一步队列里都恰好只有 1 个入度为 0 的顶点（或存在哈密顿有向路径）！'
    },
    {
      id: 'grp-07',
      cat: 'graph',
      sub: 'Prim vs Kruskal',
      diff: '基础',
      stem: '关于求最小生成树的 Prim 算法和 Kruskal 算法，下列说法正确的是：',
      options: [
        'Prim 适合稀疏图，Kruskal 适合稠密图',
        'Prim 时间复杂度 O(V²) 适合稠密图；Kruskal O(E log E) 适合稀疏图',
        '两种算法求出的最小生成树总权值可能不同',
        '有向图也可以直接用 Prim 求最小生成树'
      ],
      answer: 1,
      hint: 'Prim 按点扩张复杂度只看 V，Kruskal 给边排序复杂度主要看 E。',
      explanation: '朴素 Prim 复杂度 O(V²) 与边数无关，适合边多的稠密图；Kruskal 借助并查集按边权排序，复杂度 O(E log E)，适合边少的稀疏图。两者求得的 MST 总权值必定相同（当各边权互异时，MST 形态也唯一）。',
      pitfall: '记住：Prim 管点（稠密图），Kruskal 管边 + 并查集（稀疏图）！'
    },
    {
      id: 'grp-08',
      cat: 'graph',
      sub: '邻接矩阵唯一性',
      diff: '提高',
      stem: '给定一个带编号顶点的无向图，若分别用【邻接矩阵】和【邻接表】存储并从顶点 0 出发做 DFS，则：',
      options: [
        '两者的 DFS 序列都唯一',
        '邻接矩阵的 DFS 序列唯一，邻接表的不一定唯一',
        '邻接表的 DFS 序列唯一，邻接矩阵的不一定唯一',
        '两者的 DFS 序列都不唯一'
      ],
      answer: 1,
      hint: '邻接矩阵每行总是从 0 到 n-1 扫描，而邻接表里链表节点插的顺序可以随便排。',
      explanation: '顶点编号固定后，邻接矩阵的表示是唯一的，按列号顺序探测邻接点得到的 DFS/BFS 序列也唯一；而邻接表中每个顶点的边链表顺序取决于建表插入顺序，因此遍历序列不唯一。',
      pitfall: '408 概念辨析高频题：邻接矩阵表示唯一 → 遍历序列唯一；邻接表表示不唯一 → 遍历序列不唯一。',
      animLink: { id: 'graph-traversal', subMode: 'dfs', input: 'undirected6', extra1: '0' }
    }
  ];

  // ==================== 动态参数随机出题引擎（无限不重样！） ====================
  function randInt(lo, hi) {
    return Math.floor(Math.random() * (hi - lo + 1)) + lo;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function uniqueChoiceSet(correctStr, distractors) {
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

  function genCircularQueueQ() {
    const M = [6, 8, 10, 12][randInt(0, 3)];
    const front = randInt(2, M - 1);
    const rear = randInt(0, front - 1);
    const ans = (rear - front + M) % M;
    const { options, answer } = uniqueChoiceSet(String(ans), [
      String((front - rear + M) % M),
      String(Math.max(1, ans - 1)),
      String(Math.min(M - 1, ans + 1)),
      String(Math.abs(front - rear))
    ]);
    return {
      id: 'dyn-cq-' + Date.now() + '-' + randInt(10, 99),
      cat: 'stack',
      sub: '循环队列公式',
      diff: '基础',
      dynamic: true,
      stem: `【随机新题】容量为 MAX = ${M} 的循环队列中，front 指向队头，rear 指向队尾下一位。若当前 front = ${front}，rear = ${rear}，则队列中的元素个数是：`,
      options,
      answer,
      hint: '直接代入 (rear - front + MAX) % MAX。',
      explanation: `代入公式：(${rear} - ${front} + ${M}) % ${M} = ${rear - front + M} % ${M} = ${ans} 个元素。`,
      pitfall: '注意是 rear 减 front，不要减反了！',
      animLink: { id: 'circular-queue', input: 'E:10, E:20, E:30, D, E:40, E:50, E:60, E:70, D, E:80' }
    };
  }

  function genCompleteTreeLeafQ() {
    const n = randInt(120, 999);
    const ans = Math.ceil(n / 2);
    const { options, answer } = uniqueChoiceSet(String(ans), [
      String(ans - 1),
      String(ans + 1),
      String(Math.floor(n / 2) - 1),
      String(ans + 2)
    ]);
    return {
      id: 'dyn-tree-' + Date.now() + '-' + randInt(10, 99),
      cat: 'tree',
      sub: '完全二叉树叶子数',
      diff: '基础',
      dynamic: true,
      stem: `【随机新题】一棵完全二叉树共有 ${n} 个结点，则其中叶子结点（度为 0）的个数是：`,
      options,
      answer,
      hint: '利用 n0 = n2 + 1 且完全二叉树 n1 ∈ {0, 1}，快速公式为 ⌈n / 2⌉。',
      explanation: `因为总结点数 n = ${n} 为${n % 2 === 0 ? '偶数，故 n1 = 1' : '奇数，故 n1 = 0'}，代入 n = 2n0 + n1 - 1 解得 n0 = ⌈${n} / 2⌉ = ${ans}。`,
      pitfall: '奇数结点完全二叉树 n1 = 0，偶数结点完全二叉树 n1 = 1！'
    };
  }

  function genHuffmanWplQ() {
    const count = randInt(4, 5);
    const weights = [];
    for (let i = 0; i < count; i++) weights.push(randInt(2, 16));
    const arr = weights.slice().sort((a, b) => a - b);
    let pool = arr.slice();
    let wpl = 0;
    const logs = [];
    while (pool.length > 1) {
      pool.sort((a, b) => a - b);
      const a = pool.shift();
      const b = pool.shift();
      const s = a + b;
      wpl += s;
      logs.push(`${a}+${b}=${s}`);
      pool.push(s);
    }
    const { options, answer } = uniqueChoiceSet(String(wpl), [
      String(wpl - randInt(2, 6)),
      String(wpl + randInt(2, 6)),
      String(wpl + randInt(7, 13)),
      String(Math.max(10, wpl - randInt(7, 12)))
    ]);
    return {
      id: 'dyn-huff-' + Date.now() + '-' + randInt(10, 99),
      cat: 'tree',
      sub: '哈夫曼树 WPL',
      diff: '提高',
      dynamic: true,
      stem: `【随机新题】用权值集合 {${weights.join(', ')}} 构造哈夫曼树，其带权路径长度 WPL 为：`,
      options,
      answer,
      hint: '每次挑最小两个相加，把所有新合并的父结点求和就是 WPL！',
      explanation: `合并过程：${logs.join(' → ')}。\n将所有新生成的非叶结点求和：WPL = ${wpl}。点下方按钮可直接观看这组数据的合并动画！`,
      pitfall: '每次合并完记得把新数字放回去重新找当前最小的两个！',
      animLink: { id: 'huffman', input: weights.join(', ') }
    };
  }

  function genQuickSortPassQ() {
    const set = new Set();
    while (set.size < 6) set.add(randInt(10, 95));
    const orig = Array.from(set);
    // 跑一遍标准 408 挖坑法
    const a = orig.slice();
    let low = 0, high = a.length - 1;
    const pivot = a[low];
    while (low < high) {
      while (low < high && a[high] >= pivot) high--;
      a[low] = a[high];
      while (low < high && a[low] <= pivot) low++;
      a[high] = a[low];
    }
    a[low] = pivot;
    const correctStr = `[${a.join(', ')}]`;
    // 构造合理干扰项
    const d1 = orig.slice().sort((x, y) => x - y);
    const d2 = a.slice();
    if (low > 0) { const t = d2[0]; d2[0] = d2[low]; d2[low] = t; }
    else { const t = d2[1]; d2[1] = d2[2]; d2[2] = t; }
    const d3 = a.slice();
    const swapIdx = (low + 1) % d3.length;
    const swapIdx2 = (low + 2) % d3.length;
    const t3 = d3[swapIdx]; d3[swapIdx] = d3[swapIdx2]; d3[swapIdx2] = t3;

    const { options, answer } = uniqueChoiceSet(correctStr, [
      `[${d1.join(', ')}]`,
      `[${d2.join(', ')}]`,
      `[${d3.join(', ')}]`
    ]);
    return {
      id: 'dyn-qs-' + Date.now() + '-' + randInt(10, 99),
      cat: 'sort',
      sub: '快排第一趟划分',
      diff: '提高',
      dynamic: true,
      stem: `【随机新题】对序列 [${orig.join(', ')}] 以首元素 ${pivot} 为枢轴执行一趟快速排序（408 严蔚敏挖坑法），结果是：`,
      options,
      answer,
      hint: `先确定枢轴 ${pivot} 的左边必须全小于它、右边必须全大于它，再用 high/low 交替填坑定位细节。`,
      explanation: `枢轴 pivot = ${pivot} 最终落入下标 ${low}，一趟挖坑划分结果为 ${correctStr}。不确定中间怎么填坑？点下面按钮直接单步看这组数据的快排动画！`,
      pitfall: '排除法：先检查枢轴位置是不是把数组严格分成“左小右大”，往往一秒能排掉 2 个错项！',
      animLink: { id: 'sorting', subMode: 'quick', input: orig.join(', ') }
    };
  }

  function genStackPopValidQ() {
    const seq = [1, 2, 3, 4, 5];
    function isValidPop(target) {
      const st = [];
      let idx = 0;
      for (const x of seq) {
        st.push(x);
        while (st.length && st[st.length - 1] === target[idx]) {
          st.pop();
          idx++;
        }
      }
      return idx === target.length;
    }
    const valids = [];
    const invalids = [];
    for (let tries = 0; tries < 200 && (valids.length < 3 || invalids.length < 1); tries++) {
      const p = shuffle(seq);
      const s = p.join(', ');
      if (isValidPop(p)) {
        if (!valids.includes(s)) valids.push(s);
      } else {
        if (!invalids.includes(s)) invalids.push(s);
      }
    }
    const bad = invalids[0] || '3, 1, 5, 4, 2';
    const { options, answer } = uniqueChoiceSet(bad, valids.slice(0, 3));
    return {
      id: 'dyn-pop-' + Date.now() + '-' + randInt(10, 99),
      cat: 'stack',
      sub: '出栈序列合法性',
      diff: '基础',
      dynamic: true,
      stem: '【随机新题】元素 1, 2, 3, 4, 5 依次进栈（期间可随时出栈），下列哪个出栈序列是【不可能】实现的？',
      options,
      answer,
      hint: '检查每个已出栈数字后面：比它小的数字是否按“从大到小”的顺序出现！',
      explanation: `逐项验证：只有 [${bad}] 违反了“任意元素后，比它小的元素必严格降序出栈”规律，无法通过单栈得到。`,
      pitfall: '快速判错口诀：看到大数先出，它后面所有比它小的数只能降序，一旦出现升序必错！'
    };
  }

  function generateDynamicQuestion(cat) {
    const pool = [];
    if (cat === 'all' || cat === 'stack') pool.push(genCircularQueueQ, genStackPopValidQ);
    if (cat === 'all' || cat === 'tree') pool.push(genCompleteTreeLeafQ, genHuffmanWplQ);
    if (cat === 'all' || cat === 'sort') pool.push(genQuickSortPassQ);
    if (!pool.length) return null;
    const fn = pool[randInt(0, pool.length - 1)];
    return fn();
  }

  global.DS_QUESTIONS = {
    CATEGORIES,
    STATIC_QUESTIONS,
    generateDynamicQuestion
  };
})(window);
