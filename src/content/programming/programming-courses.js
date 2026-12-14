/* Complete programs for C11, C++17, Java 17 and Python 3.12.
   The STL lessons follow the C++17 working draft, clauses [containers] and [algorithms].
   https://timsong-cpp.github.io/cppwp/n4659/containers
   https://timsong-cpp.github.io/cppwp/n4659/algorithms */
(() => {
  "use strict";

  const part = (title, body, source) => ({ title, body, source });
  const example = (input, output) => ({ input, output });
  const frames = [
    {
      id: "program-entry", title: "程序入口与第一句输出",
      description: "把入口的固定拼写练熟，再输入一条输出语句。",
      example: example("", "Ready\n"),
      variants: {
        cpp: [
          part("引入标准输出", "iostream 声明了标准输出流 std::cout。尖括号里是头文件名。", "#include <iostream>\n"),
          part("从 main 开始", "main 是程序入口。函数体写在成对的大括号中，语句结束处敲半角分号。", "int main() {"),
          part("打印一行并结束", "两个小于号把文本送往输出流。字符串里的反斜杠 n 输出换行，返回 0 表示成功结束。", '    std::cout << "Ready\\n";\n    return 0;\n}')
        ],
        c: [
          part("引入标准输入输出头", "stdio.h 声明 puts 等标准库函数。#include 这行的末尾直接换行。", "#include <stdio.h>\n"),
          part("写明入口的参数", "int main(void) 表示入口没有参数，返回一个整数状态码。", "int main(void) {"),
          part("输出 Ready", "puts 会在字符串后补一个换行。return 0 把成功状态交回运行环境。", '    puts("Ready");\n    return 0;\n}')
        ],
        java: [
          part("类名和文件名对应", "把这个公开类放在 Main.java 文件中。Main 的 M 要大写。", "public class Main {"),
          part("写出启动方法", "static 让启动器直接调用这个方法。String[] args 接收命令行参数。", "    public static void main(String[] args) {"),
          part("输出并闭合两层括号", "println 输出一行。先结束 main 方法，再结束 Main 类。", '        System.out.println("Ready");\n    }\n}')
        ],
        python: [
          part("定义 main", "def 定义函数。冒号后换行，用四个空格缩进函数体。", "def main():"),
          part("输出并退出函数体", "print 会在 Ready 后换行。空行之后回到最左列。", '    print("Ready")\n\n'),
          part("直接运行时调用", "作为脚本运行时，__name__ 等于双下划线包住的 __main__。导入模块时仅定义函数。", 'if __name__ == "__main__":\n    main()')
        ]
      }
    },
    {
      id: "program-read-pair", title: "标准输入与输出",
      description: "在同一行读入两个整数，计算它们的和，并按题目要求只输出结果。",
      example: example("7 5\n", "12\n"),
      variants: {
        cpp: [
          part("准备两个整数", "先声明 left 和 right。cin 与 cout 都来自 iostream。", "#include <iostream>\n\nint main() {\n    int left, right;"),
          part("读取并检查", "连续两个 >> 分别读取两个整数。输入失败时提前结束。", "    if (!(std::cin >> left >> right)) return 1;"),
          part("输出一行答案", "输入 7 5 时，输出 12。用单引号写出换行字符。", "    std::cout << left + right << '\\n';\n    return 0;\n}")
        ],
        c: [
          part("准备接收输入", "在入口中声明两个整数，允许它们分别接收扫描结果。", "#include <stdio.h>\n\nint main(void) {\n    int left, right;"),
          part("检查读取数量", "两个 %d 依次匹配整数。把变量地址传给 scanf，再检查确实读到了两项。", '    if (scanf("%d%d", &left, &right) != 2) return 1;'),
          part("输出两个整数之和", "printf 的 %d 输出整数。输入 7 5 时，这一行给出 12。", '    printf("%d\\n", left + right);\n    return 0;\n}')
        ],
        java: [
          part("接入标准输入", "导入 Scanner，从 System.in 创建读取器。本课按题面约定读取两个有效整数。", "import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner input = new Scanner(System.in);"),
          part("按顺序读取", "nextInt 每次消费一个整数。输入 7 5 后，left 为 7，right 为 5。", "        int left = input.nextInt();\n        int right = input.nextInt();"),
          part("仅输出答案", "一对括号中先求和，再交给 println 换行输出。", "        System.out.println(left + right);\n    }\n}")
        ],
        python: [
          part("将一行拆成字段", "input 读一行，split 按空白分隔。输入 7 5 会得到两个字符串。", "def main():\n    fields = input().split()"),
          part("转成整数再相加", "map 对两个字段分别调用 int，按顺序赋给 left 和 right。", "    left, right = map(int, fields)\n    print(left + right)\n\n"),
          part("调用入口", "双下划线名称和两层引号都要打全。结果是 12。", 'if __name__ == "__main__":\n    main()')
        ]
      }
    },
    {
      id: "program-helper", title: "分出计算函数",
      description: "把“还剩多少项”写成独立函数。入口负责调用，计算函数负责返回结果。",
      example: example("", "5\n0\n"),
      variants: {
        cpp: [
          part("定义计算函数", "total 是任务总数，done 是完成数。三元表达式把剩余数量的下限设为 0。", "#include <iostream>\n\nint remaining(int total, int done) {\n    return total > done ? total - done : 0;\n}\n"),
          part("检查两种情况", "总数为 8，完成 3 与完成 9 分别得到 5 和 0。两次调用共用同一份计算规则。", "int main() {\n    std::cout << remaining(8, 3) << '\\n';\n    std::cout << remaining(8, 9) << '\\n';\n    return 0;\n}")
        ],
        c: [
          part("先定义再调用", "remaining 的两个形参分别表示总数和完成数，函数将整数结果返回给调用处。", "#include <stdio.h>\n\nint remaining(int total, int done) {\n    return total > done ? total - done : 0;\n}\n"),
          part("在入口练两次调用", "printf 的两个格式项分别接收两个返回值。答案分两行打印 5 和 0。", 'int main(void) {\n    printf("%d\\n%d\\n", remaining(8, 3), remaining(8, 9));\n    return 0;\n}')
        ],
        java: [
          part("在类中定义静态方法", "静态方法可以直接从 main 调用。Math.max 让结果至少为 0。", "public class Main {\n    static int remaining(int total, int done) {\n        return Math.max(0, total - done);\n    }\n"),
          part("用常规值和边界值调用", "同一个方法依次处理剩余 5 项与已超额完成两种情况。", "    public static void main(String[] args) {\n        System.out.println(remaining(8, 3));\n        System.out.println(remaining(8, 9));\n    }\n}")
        ],
        python: [
          part("让函数只返回数量", "max 在 0 和差值中选较大者。调用者可以决定如何呈现数量。", "def remaining(total, done):\n    return max(0, total - done)\n\n"),
          part("复用同一个计算函数", "两次调用的参数不同。一个返回 5，另一个返回 0。", 'if __name__ == "__main__":\n    print(remaining(8, 3))\n    print(remaining(8, 9))')
        ]
      }
    },
    {
      id: "program-read-eof", title: "读到输入结束",
      description: "输入没有给出项数时，边读边累计。数字可以分布在多行里。",
      example: example("2 3\n4\n", "9\n"),
      variants: {
        cpp: [
          part("设累计量", "较宽的 long long 用来保存输入和。total 从 0 开始，因此空输入也有确定结果。", "#include <iostream>\n\nint main() {\n    long long value, total = 0;"),
          part("读取成功才累计", "每轮先提取一个值，再进入循环体；到达输入末尾时提取失败，循环结束。", "    while (std::cin >> value) {\n        total += value;\n    }"),
          part("在循环外输出", "输入 2、3、4，程序只打印一次总和 9。", "    std::cout << total << '\\n';\n    return 0;\n}")
        ],
        c: [
          part("准备宽整数", "用 long long 记录输入和累计值，格式串中的 l 要连敲两次。", "#include <stdio.h>\n\nint main(void) {\n    long long value, total = 0;"),
          part("只消费成功读取的值", "scanf 返回 1 表示成功读到一个整数。到文件末尾或遇到无法转换的字段时退出。", '    while (scanf("%lld", &value) == 1) {\n        total += value;\n    }'),
          part("打印累计结果", "输出 2、3、4 的合计 9。打印同样使用 long long 对应的格式符。", '    printf("%lld\\n", total);\n    return 0;\n}')
        ],
        java: [
          part("打开读取器", "本例逐项消费输入，用 long 保存累计值。", "import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner input = new Scanner(System.in);\n        long total = 0;"),
          part("先检查，再读取", "hasNextLong 查看下一项能否作为 long 读取。nextLong 真正消费这一项。", "        while (input.hasNextLong()) {\n            total += input.nextLong();\n        }"),
          part("处理完全部输入", "把 println 写在循环外，本例只输出 9。", "        System.out.println(total);\n    }\n}")
        ],
        python: [
          part("逐行迭代标准输入", "sys.stdin 可以逐行迭代。每读一行就处理这一行。", "import sys\n\n\ndef main():\n    total = 0\n    for line in sys.stdin:"),
          part("转换这一行里的整数", "split 跳过空白。将本行各数求和后加入 total，空白行贡献 0。", "        total += sum(map(int, line.split()))\n    print(total)\n\n"),
          part("运行求和程序", "输入第一行 2 3、第二行 4 时，结果为 9。", 'if __name__ == "__main__":\n    main()')
        ]
      }
    },
    {
      id: "program-cases", title: "多组数据的解题模板",
      description: "第一行给出组数，接下来每行两个整数。为每一组输出较大的数。",
      example: example("3\n4 9\n8 2\n6 6\n", "9\n8\n6\n"),
      variants: {
        cpp: [
          part("分出单组解题函数", "从 algorithm 引入 std::max。solve 负责处理当前一对数。", "#include <algorithm>\n#include <iostream>\n\nint solve(int a, int b) {\n    return std::max(a, b);\n}\n"),
          part("先读组数", "cases 保持不变，i 从 0 递增到 cases 之前。", "int main() {\n    int cases;\n    if (!(std::cin >> cases)) return 1;\n    for (int i = 0; i < cases; ++i) {"),
          part("每组独立读取并输出", "每次循环都重新取 a 和 b。样例的三行输出依次为 9、8、6。", "        int a, b;\n        if (!(std::cin >> a >> b)) return 1;\n        std::cout << solve(a, b) << '\\n';\n    }\n    return 0;\n}")
        ],
        c: [
          part("分离比较逻辑", "solve 接收两个整数，返回较大者。", "#include <stdio.h>\n\nint solve(int a, int b) {\n    return a > b ? a : b;\n}\n"),
          part("读组数，设循环范围", "确认读到组数后重复 cases 次，组数为 0 时直接结束。", 'int main(void) {\n    int cases;\n    if (scanf("%d", &cases) != 1) return 1;\n    for (int i = 0; i < cases; ++i) {'),
          part("逐组检查与输出", "每一组都需要成功转换两项。按行打印三次 solve 的结果。", '        int a, b;\n        if (scanf("%d%d", &a, &b) != 2) return 1;\n        printf("%d\\n", solve(a, b));\n    }\n    return 0;\n}')
        ],
        java: [
          part("为一组数据编写 solve", "方法返回两个整数中较大的那个。", "import java.util.Scanner;\n\npublic class Main {\n    static int solve(int a, int b) {\n        return Math.max(a, b);\n    }\n"),
          part("从题面读取组数", "用同一个 Scanner 完成整份输入。读完组数后准备处理第一组。", "    public static void main(String[] args) {\n        Scanner input = new Scanner(System.in);\n        int cases = input.nextInt();"),
          part("每次打印一个答案", "nextInt 顺次取出两个值。组数为 3 时，println 执行三次。", "        for (int i = 0; i < cases; i++) {\n            int a = input.nextInt();\n            int b = input.nextInt();\n            System.out.println(solve(a, b));\n        }\n    }\n}")
        ],
        python: [
          part("先写计算，再写输入", "solve 的返回值由调用者打印。这样可以单独检查两个数相等时的结果。", "def solve(a, b):\n    return max(a, b)\n\n"),
          part("按组数循环", "range(cases) 产生恰好 cases 次迭代。下划线表示这里用不到循环编号。", "def main():\n    cases = int(input())\n    for _ in range(cases):"),
          part("消费一行数据", "题目约定每组占一行。解析两个整数后输出，下一轮再读一行。", '        a, b = map(int, input().split())\n        print(solve(a, b))\n\n\nif __name__ == "__main__":\n    main()')
        ]
      }
    }
  ];

  function stlLesson(id, title, description, headers, headerNote, steps, output) {
    const includes = headers.map(name => "#include <" + name + ">").join("\n");
    const sections = [part("准备标准库组件", headerNote, includes + "\n\nint main() {")];
    for (const step of steps) {
      const lines = step.source.split("\n").map(line => "    " + line);
      sections.push(part(step.title, step.body, lines.join("\n")));
    }
    sections[sections.length - 1].source += "\n    return 0;\n}";
    return { id, title, description, example:example("", output), variants:{ cpp:sections } };
  }

  const stl = [
    stlLesson("stl-vector", "vector · 按顺序保存数据", "为一串会增长的分数保留插入顺序，练习模板参数、尾部追加和索引。", ["iostream", "vector"],
      "vector 来自同名头文件。容器负责保存数据，iostream 负责输出。", [
        part("建立可增长的序列", "vector<int> 指定元素为整数。push_back(8) 将 8 放到已有的 3 和 5 后面。", "std::vector<int> scores{3, 5};\nscores.push_back(8);"),
        part("访问确定存在的位置", "索引从 0 开始，scores[1] 是 5。back 访问最后一个元素，调用时容器必须非空。", "std::cout << scores[1] << ' ' << scores.back() << '\\n';")
      ], "5 8\n"),
    stlLesson("stl-iterators", "迭代器 · 从首项走到末尾", "用迭代器逐项访问容器，认识标准算法通用的半开区间。", ["iostream", "vector"],
      "容器的 begin 和 end 返回迭代器。标准库以这对位置描述遍历范围。", [
        part("确定起点和边界", "cbegin 指向首项，cend 指向末项之后的位置。两者相等时循环结束。", "std::vector<int> values{2, 4, 6};\nint total = 0;\nfor (auto it = values.cbegin(); it != values.cend(); ++it) {"),
        part("读取所指元素", "*it 读取当前值，++it 向前走一项。末尾之后的位置只参与比较。", "    total += *it;\n}\nstd::cout << total << '\\n';")
      ], "12\n"),
    stlLesson("stl-find", "find · 在无序数据里查找", "在保持插入顺序的数据里寻找第一个目标值，练习判断查找是否命中。", ["algorithm", "iostream", "vector"],
      "find 来自 algorithm。它只需要一对迭代器和目标值。", [
        part("给出范围和目标", "find 顺次比较元素。这里第一次出现 7 的位置是下标 1。", "std::vector<int> ids{4, 7, 2, 7};\nauto it = std::find(ids.begin(), ids.end(), 7);"),
        part("先判断是否到达尾后", "找不到目标时返回 end。vector 的迭代器可以相减，命中后用差值取得下标。", "if (it != ids.end()) {\n    std::cout << it - ids.begin() << '\\n';\n}")
      ], "1\n"),
    stlLesson("stl-sort", "sort · 让序列有序", "将整数原地升序排列，再读取最小值和最大值。", ["algorithm", "iostream", "vector"],
      "sort 需要支持随机访问的迭代器。vector 提供这样的迭代器。", [
        part("排列整个区间", "begin 和 end 包住全部元素。默认按小到大排序，原来的顺序会变化。", "std::vector<int> scores{8, 2, 5, 2};\nstd::sort(scores.begin(), scores.end());"),
        part("检查两端", "有序序列变成 2、2、5、8。重复值仍然保留。", "std::cout << scores.front() << ' ' << scores.back() << '\\n';")
      ], "2 8\n"),
    stlLesson("stl-bounds", "二分边界 · 数出相同值", "在已经排好序的分数中查找相等区间，用两个边界相减统计重复值。", ["algorithm", "iostream", "vector"],
      "本课先给出升序数据，让二分查找满足分区条件。", [
        part("定位左侧边界", "lower_bound 找到第一个大于或等于 5 的位置。目标不存在时，两侧边界仍可用于计数。", "std::vector<int> scores{2, 5, 5, 5, 9};\nauto first = std::lower_bound(scores.begin(), scores.end(), 5);"),
        part("定位右侧边界", "upper_bound 找到第一个大于 5 的位置。向量上 last - first 就是等于 5 的元素数。", "auto last = std::upper_bound(scores.begin(), scores.end(), 5);\nstd::cout << last - first << '\\n';")
      ], "3\n"),
    stlLesson("stl-unique", "unique 与 erase · 去除重复项", "把重复编号聚到一起，再将逻辑末尾变成容器真正的末尾。", ["algorithm", "iostream", "vector"],
      "algorithm 提供排序和相邻去重。容器长度最终由 vector 的成员函数更新。", [
        part("先让相同编号相邻", "unique 处理相邻的相等元素，先排序能把所有重复编号放在一起。", "std::vector<int> ids{4, 2, 4, 1, 2};\nstd::sort(ids.begin(), ids.end());"),
        part("擦除尾段", "unique 返回有效部分的尾后位置，容器大小暂时不变。erase 去掉剩余尾段后，size 变为 3。", "auto tail = std::unique(ids.begin(), ids.end());\nids.erase(tail, ids.end());\nstd::cout << ids.size() << '\\n';")
      ], "3\n"),
    stlLesson("stl-set", "set · 保留互不相同的键", "边插入边去重，按顺序输出最终的编号。", ["iostream", "set"],
      "set 默认按键从小到大组织元素，同一个键只保留一份。", [
        part("多次插入同一个编号", "初值已经含有 4，随后再插入 4 不会增加元素数。insert(2) 会加入一个新键。", "std::set<int> ids{4, 1};\nids.insert(4);\nids.insert(2);"),
        part("按键顺序遍历", "范围 for 按容器的顺序访问，三行依次输出 1、2、4。", "for (int id : ids) {\n    std::cout << id << '\\n';\n}")
      ], "1\n2\n4\n"),
    stlLesson("stl-map", "map · 维护有序词频", "保存词与计数的对应关系，按键顺序输出统计表。", ["iostream", "map", "string"],
      "map 以键组织键值对。本例用 string 作为键、int 作为计数。", [
        part("遇到一个词便加一", "下标操作遇到新词会插入值为 0 的整数，再由 ++ 加一。", 'std::map<std::string, int> counts;\nfor (std::string word : {"red", "blue", "red"}) {\n    ++counts[word];\n}'),
        part("展开键值对", "C++17 的结构化绑定给键和值各取一个名字。const auto& 逐项只读访问，blue 排在 red 前面。", "for (const auto& [word, count] : counts) {\n    std::cout << word << ' ' << count << '\\n';\n}")
      ], "blue 1\nred 2\n"),
    {
      id:"stl-map-find", title:"find · 查询一个编号", description:"在积分表里查两个编号。命中就取分数，缺席就输出 0。", headers:["iostream", "map"],
      example:example("", "12\n0\n"), variants:{cpp:[
        part("准备积分表", "键是队伍编号，值是积分。依次查询 7 和 5。", "std::map<int, int> points{{7, 12}, {9, 4}};\nfor (int team : {7, 5}) {"),
        part("查找后取值", "find 查不到时返回 end()。只有命中后才用箭头取 second。", "    auto it = points.find(team);\n    int score = it == points.end() ? 0 : it->second;\n    std::cout << score << '\\n';\n}")
      ]}
    },
    {
      id:"stl-map-clear", title:"clear · 换一组数据重新计数", description:"统计每轮出现了多少种编号。两轮都有 4，每次重新计数。", headers:["iostream", "map"],
      example:example("", "2\n1\n"), variants:{cpp:[
        part("开始新的一轮", "表在循环外创建。每轮先 clear()，这样上轮的编号 2 就不会留在下一轮。", "std::map<int, int> counts;\nint rounds[][3] = {{2, 4, 2}, {4, 4, 4}};\nfor (const auto& ids : rounds) {\n    counts.clear();"),
        part("更新并数键", "方括号按编号累加，size() 给出本轮不同编号的个数。", "    for (int id : ids) {\n        ++counts[id];\n    }\n    std::cout << counts.size() << '\\n';\n}")
      ]}
    },
    stlLesson("stl-hash", "unordered_map · 按键查询", "用哈希表查询编号的库存，避免一次查询意外增加新的键。", ["iostream", "unordered_map"],
      "unordered_map 擅长按键查找，通常具有平均常数时间的查询表现。遍历顺序没有排序保证。", [
        part("准备键与值", "每对花括号给出一个编号和库存。find 查询 7；查不到时会返回 end。", "std::unordered_map<int, int> stock{{7, 3}, {9, 5}};\nauto it = stock.find(7);"),
        part("通过迭代器取值", "it->second 是命中项的库存。find 本身不会插入缺失键，适合只读查询。", "if (it != stock.end()) {\n    std::cout << it->second << '\\n';\n}")
      ], "3\n"),
    stlLesson("stl-queue", "queue · 按到达顺序处理", "用队列模拟两项任务排队，读出最先进入的一项。", ["iostream", "queue"],
      "queue 是容器适配器。新任务从尾部进入，从头部取出。", [
        part("让任务入队", "先推入 12，再推入 5。front 会先看到 12。", "std::queue<int> jobs;\njobs.push(12);\njobs.push(5);"),
        part("先读取再弹出", "pop 只负责移除。先通过 front 读值；每次访问之前用 empty 检查。", "while (!jobs.empty()) {\n    std::cout << jobs.front() << '\\n';\n    jobs.pop();\n}")
      ], "12\n5\n"),
    stlLesson("stl-heap", "priority_queue · 取出最高优先级", "从同样的入队数据里按值优先取出，体会优先队列与普通队列的区别。", ["iostream", "queue"],
      "queue 这个头文件也定义 priority_queue。以 int 和默认比较方式实例化时，最大值在堆顶。", [
        part("加入三个优先级", "push 的顺序是 5、12、8。即使 12 第二个进入，也会成为 top。", "std::priority_queue<int> jobs;\njobs.push(5);\njobs.push(12);\njobs.push(8);"),
        part("按优先级处理", "先读 top 后执行 pop，输出依次为 12、8、5。同优先级的任务没有稳定的先后保证。", "while (!jobs.empty()) {\n    std::cout << jobs.top() << '\\n';\n    jobs.pop();\n}")
      ], "12\n8\n5\n"),
    stlLesson("stl-stack", "stack · 撤销最近的操作", "保存操作编号，按下撤销时取出最后一次操作。", ["iostream", "stack"],
      "stack 把最近加入的元素放在栈顶。", [
        part("记录操作", "依次压入两个编号，最近一次操作的编号为 9。", "std::stack<int> history;\nhistory.push(4);\nhistory.push(9);"),
        part("查看并撤销", "top() 读取栈顶，pop() 移除它。每次取值前先确认栈中还有记录。", "while (!history.empty()) {\n    int last = history.top();\n    history.pop();\n    std::cout << last << '\\n';\n}")
      ], "9\n4\n"),
    stlLesson("stl-brackets", "stack · 配对圆括号与方括号", "遇到左括号压栈，遇到右括号时检查栈顶。", ["iostream", "stack", "string"],
      "栈顶保存最近一个还没配对的左括号。输入只含圆括号和方括号。", [
        part("压入左括号", "先处理左括号，随后只需要检查右括号。", "std::stack<char> opens;\nstd::string text = \"([])\";\nbool matched = true;\nfor (char ch : text) {\n    if (ch == '(' || ch == '[') {\n        opens.push(ch);\n        continue;\n    }"),
        part("匹配栈顶", "短路判断先检查是否为空。全部读完时，栈里也应恰好没有未配对的左括号。", "    char expected = ch == ')' ? '(' : '[';\n    if (opens.empty() || opens.top() != expected) {\n        matched = false;\n        break;\n    }\n    opens.pop();\n}\nstd::cout << (matched && opens.empty()) << '\\n';")
      ], "1\n"),
    stlLesson("stl-deque", "deque · 从两端安排任务", "普通任务从末尾入队，加急任务从队首加入。", ["deque", "iostream"],
      "deque 的队首和队尾都支持插入与删除。", [
        part("从两端加入", "把普通任务 8 和 13 放在队尾，再把加急的 3 放在队首。", "std::deque<int> jobs{8};\njobs.push_back(13);\njobs.push_front(3);"),
        part("分别取出首尾", "先取队首的加急任务，再撤回队尾的任务，剩余编号为 8。", "int urgent = jobs.front();\njobs.pop_front();\nint newest = jobs.back();\njobs.pop_back();\nstd::cout << urgent << ' ' << newest << ' ' << jobs.front() << '\\n';")
      ], "3 13 8\n"),
    stlLesson("stl-extrema", "min 与 max · 找两端的数", "在整组数据中找极值，再用两个数更新已知范围。", ["algorithm", "iostream", "vector"],
      "min_element 和 max_element 返回迭代器。这里的数据非空，可以取出它们指向的值。", [
        part("查找两个极值", "同一组数据里，最小值在 2 的位置，最大值在 9 的位置。", "std::vector<int> scores{4, 9, 2};\nauto low = std::min_element(scores.begin(), scores.end());\nauto high = std::max_element(scores.begin(), scores.end());"),
        part("加入新分数", "把新分数 11 纳入范围。std::min 和 std::max 在两个值之间选择。", "int next = 11;\nint smallest = std::min(*low, next);\nint largest = std::max(*high, next);\nstd::cout << smallest << ' ' << largest << '\\n';")
      ], "2 11\n"),
    stlLesson("stl-accumulate", "accumulate · 对区间求和", "先求整组总分，再单独累计首项之后的分数。", ["iostream", "numeric", "vector"],
      "accumulate 属于 numeric。初值 0LL 指定用 long long 逐项累计。", [
        part("累计整组", "把起点、终点和初始值依次写进调用。", "std::vector<int> scores{5, 8, 13};\nauto sum = std::accumulate(scores.begin(), scores.end(), 0LL);"),
        part("缩小区间", "本组至少有一项，从第二项开始求和得到 21。空区间求和值等于初始值。", "auto start = scores.begin() + 1;\nauto tail = std::accumulate(start, scores.end(), 0LL);\nstd::cout << sum << ' ' << tail << '\\n';")
      ], "26 21\n"),
    stlLesson("stl-ranks", "综合 · 为分数生成稠密排名", "保留原来的分数顺序，复制一份数据排序去重，再查出每个分数从低到高的名次。", ["algorithm", "iostream", "vector"],
      "原输入有重复值，且要按原顺序输出。用 vector 保存两份用途不同的序列。", [
        part("保留原序，整理副本", "scores 留作最后遍历。levels 是副本，排序、去重都在副本上进行。", "std::vector<int> scores{8, 3, 8, 5};\nauto levels = scores;\nstd::sort(levels.begin(), levels.end());\nlevels.erase(std::unique(levels.begin(), levels.end()), levels.end());"),
        part("在有序副本中求名次", "levels 为 3、5、8。每个输入分数都能找到，零起始下标加 1 就是从小到大的名次。", "for (int score : scores) {\n    auto it = std::lower_bound(levels.begin(), levels.end(), score);\n    std::cout << (it - levels.begin()) + 1 << '\\n';\n}")
      ], "3\n1\n3\n2\n")
  ];

  const toolbox = [
    {id:"tool-positions", title:"遍历时带上位置", description:"给三名选手按出场顺序编号，从 1 开始输出。", example:example("", "1 Ada\n2 Bo\n3 Kai\n"),
      variants:{
        c:[
          part("存下名字", "每一项都指向一个以空字符结尾的名字。", 'const char *names[] = {"Ada", "Bo", "Kai"};'),
          part("下标加一", "sizeof names / sizeof names[0] 在数组定义处得到项数。%zu 输出 size_t。", 'for (size_t i = 0; i < sizeof names / sizeof names[0]; ++i) {\n    printf("%zu %s\\n", i + 1, names[i]);\n}')
        ],
        java:[
          part("建立名单", "用 List.of 写出本次遍历的三个名字。", 'var names = List.of("Ada", "Bo", "Kai");'),
          part("把位置和名字一起输出", "get(i) 取第 i 项，对外显示的序号加一。", 'for (int i = 0; i < names.size(); i++) {\n    System.out.println((i + 1) + " " + names.get(i));\n}')
        ],
        python:[
          part("准备出场名单", "字符串列表保留选手的出场顺序。", 'names = ["Ada", "Bo", "Kai"]'),
          part("编号从一开始", "enumerate 同时给出序号和元素，start=1 指定首个序号。", "for place, name in enumerate(names, start=1):\n    print(place, name)")
        ]
      }},
    {id:"tool-read-fields", title:"拆出一行里的名字和分数", description:"读入 Ada 和 17，让分数加一再输出。", example:example("Ada 17\n", "Ada 18\n"),
      variants:{
        c:[
          part("准备接收两个字段", "给姓名留出 16 字节，包括结尾的空字符。", "char name[16];\nint score;"),
          part("限定宽度再读取", "%15s 最多读 15 个非空白字符。两个字段都读到才输出。", 'if (scanf("%15s%d", name, &score) == 2) {\n    printf("%s %d\\n", name, score + 1);\n}')
        ],
        java:[
          part("准备读取标准输入", "Scanner 以空白分隔这两个字段。", "var input = new Scanner(System.in);"),
          part("分别取词和整数", "next() 取名字，nextInt() 取分数。", 'String name = input.next();\nint score = input.nextInt();\nSystem.out.println(name + " " + (score + 1));')
        ],
        python:[
          part("拆开输入行", "split() 按空白拆出两个字符串。", "name, raw_score = input().split()"),
          part("转成整数再加一", "int 将文本分数转成整数，print 在两项之间加空格。", "score = int(raw_score)\nprint(name, score + 1)")
        ]
      }},
    {id:"tool-copy", title:"复制一份再修改", description:"给副本中的首个分数加一，打印原值和新值。", example:example("", "4 5\n"),
      variants:{
        c:[
          part("分配同样大小的数组", "原数组和副本分别占用空间。", "int scores[] = {4, 8, 6};\nint copy[3];"),
          part("拷贝后修改副本", "memcpy 的长度按字节计算，这里取整个原数组的大小。", 'memcpy(copy, scores, sizeof scores);\n++copy[0];\nprintf("%d %d\\n", scores[0], copy[0]);')
        ],
        java:[
          part("复制整数数组", "Arrays.copyOf 的第二个参数是新数组的长度。", "int[] scores = {4, 8, 6};\nint[] copy = Arrays.copyOf(scores, scores.length);"),
          part("只改副本", "两个下标相同，访问的是不同数组。", 'copy[0]++;\nSystem.out.println(scores[0] + " " + copy[0]);')
        ],
        python:[
          part("复制整数列表", "copy() 建立新列表，里面是相同的整数。", "scores = [4, 8, 6]\nupdated = scores.copy()"),
          part("只更新首项", "对副本的首项加一，再同时打印两个列表的首项。", "updated[0] += 1\nprint(scores[0], updated[0])")
        ]
      }}
  ];
  const chapters = [
    { id:"program-frames", title:"入口、读写与函数", description:"练习程序入口、标准输入输出和函数调用。先逐句复打，再换着敲。", lessons:frames },
    { id:"stl", title:"C++ 标准模板库（STL）", description:"用标准容器组织数据，再练查找、排序和去重。", lessons:stl },
    { id:"toolbox", title:"处理一组数据", description:"给名单编号，读入姓名和分数，再复制一份成绩单。", lessons:toolbox }
  ];
  const units = chapters.map(chapter => ({
    ...chapter, lessons:chapter.lessons.map(({ id, title }) => ({ id, title }))
  }));
  const lessons = new Map(chapters.flatMap(chapter => chapter.lessons.map(item => [item.id, item])));
  const filenames = { c:"main.c", cpp:"main.cpp", java:"Main.java", python:"main.py" };
  // Show the operation that distinguishes the drill, using the exact line the learner will type.
  const previewAt = {
    "stl-vector":"push_back(", "stl-iterators":"cbegin()", "stl-find":"std::find(",
    "stl-sort":"std::sort(", "stl-bounds":"std::lower_bound(", "stl-unique":"std::unique(",
    "stl-set":".insert(", "stl-map":"const auto& [", "stl-map-find":".find(", "stl-map-clear":".clear()",
    "stl-hash":".find(", "stl-queue":".front()", "stl-heap":".top()", "stl-ranks":"std::lower_bound("
  };
  const toolPreview = {
    "tool-positions":{python:"enumerate(", java:"names.size()", c:"sizeof names"},
    "tool-read-fields":{python:".split()", java:".nextInt()", c:"scanf("},
    "tool-copy":{python:".copy()", java:"Arrays.copyOf(", c:"memcpy("}
  };

  function getLesson(language, id) {
    const item = lessons.get(id);
    if (!item || !Object.hasOwn(item.variants, language)) return null;
    const sections = item.variants[language];
    let from = 1;
    const steps = sections.map(({title, body, source}) => {
      const start = from;
      from += source.split("\n").length;
      return { from:start, to:from - 1, title, body };
    });
    const code = sections.map(section => section.source).join("\n");
    let runnable;
    if (item.headers || toolbox.includes(item)) {
      const indent = (text, spaces) => text.split("\n").map(line => " ".repeat(spaces) + line).join("\n");
      if (language === "c") runnable = "#include <stdio.h>\n" + (id === "tool-copy" ? "#include <string.h>\n" : "") + "\nint main(void) {\n" + indent(code, 4) + "\n    return 0;\n}";
      if (language === "java") {
        const dependency = {"tool-positions":"List", "tool-read-fields":"Scanner", "tool-copy":"Arrays"}[id];
        runnable = "import java.util." + dependency + ";\n\npublic class Main {\n    public static void main(String[] args) {\n" + indent(code, 8) + "\n    }\n}";
      }
      if (language === "cpp") runnable = item.headers.map(name => "#include <" + name + ">").join("\n") + "\n\nint main() {\n" + indent(code, 4) + "\n}";
    }
    const marker = previewAt[id] || toolPreview[id]?.[language];
    return {
      id, title:item.title, description:item.description, kind:"code", filename:filenames[language],
      code, steps, preview:marker && code.split("\n").find(line => line.includes(marker))?.trim(),
      example:runnable ? {...item.example, source:runnable} : item.example
    };
  }

  // Language files declare their own chapter order. String entries reuse published lesson IDs.
  window.TypeProgrammingCourses = { units, getLesson, curricula:{}, filenames };
})();
