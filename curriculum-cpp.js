window.TypeProgrammingCourses.curricula.cpp = [
  {
    id:"program-frames", title:"程序入口与流式读写",
    description:"从一行输出开始，练习连续读取、保留空格和控制小数位数。",
    lessons:[
      "program-entry",
      "program-read-pair",
      {
        id:"cpp-line", title:"读入带空格的姓名", previewAt:"getline",
        source:String.raw`std::string name;
std::cout << "Name: ";
if (std::getline(std::cin, name)) {
    std::cout << "Hi, " << name << '\n';
}`
      },
      {
        id:"cpp-precision", title:"固定金额的小数位数", previewAt:"setprecision",
        source:String.raw`int count = 3;
double price = 4.75;
std::cout << std::fixed << std::setprecision(2);
std::cout << count * price << '\n';`
      },
      {
        id:"cpp-pad", title:"给发票编号补零", previewAt:"setw",
        source:String.raw`int id = 42;
std::cout << "INV-";
std::cout << std::setfill('0') << std::setw(6);
std::cout << id << '\n';`
      }
    ]
  },
  {
    id:"values", title:"类型、表达式与引用",
    description:"练习常量、类型推导、显式转换，再用引用和指针访问同一个值。",
    lessons:[
      "variables",
      "integer-math",
      {
        id:"cpp-convert", title:"把得票数转换为占比", previewAt:"static_cast",
        source:String.raw`int votes = 17;
int total = 32;
auto share = static_cast<double>(votes) / total;
std::cout << share * 100 << "%\n";`
      },
      {
        id:"cpp-constant", title:"换算缓冲区大小", previewAt:"constexpr",
        source:String.raw`constexpr int kib = 1024;
constexpr int page = 4 * kib;
int pages = 16;
auto bytes = pages * page;`
      },
      {
        id:"cpp-alias", title:"通过引用更新库存", previewAt:"int&",
        source:String.raw`int stock = 30;
int& available = stock;
available -= 2;
const int& remaining = stock;
std::cout << remaining << '\n';`
      },
      {
        id:"cpp-pointer", title:"用空指针表示未选中", previewAt:"nullptr",
        source:String.raw`int score = 90;
int* selected = nullptr;
if (score >= 60) selected = &score;
if (selected) std::cout << *selected << '\n';`
      }
    ]
  },
  {
    id:"flow", title:"分支、循环与多组输入",
    description:"从条件和循环写起，练习跳过空行、提前退出和按组处理数据。",
    lessons:[
      "if-else",
      {
        id:"cpp-discount", title:"用条件表达式选择折扣", previewAt:"?",
        source:String.raw`int units = 12;
int price = 500;
int percent = units >= 10 ? 90 : 100;
int cents = units * price * percent / 100;`
      },
      "for-count",
      "while-digits",
      {
        id:"cpp-skip", title:"读到结束标记就停止", previewAt:"break",
        source:String.raw`std::string line;
while (std::getline(std::cin, line)) {
    if (line.empty()) continue;
    if (line == "END") break;
    std::cout << line << '\n';
}`
      },
      "program-read-eof",
      "program-cases"
    ]
  },
  {
    id:"sequences", title:"数组、vector 与字符串",
    description:"先用下标和范围循环访问序列，再拆分路径、替换文本和拼接标签。",
    lessons:[
      "array-index",
      "array-update",
      "array-sum",
      {
        id:"cpp-array", title:"用定长数组记录每日销量", previewAt:"std::array",
        source:String.raw`std::array<int, 7> sold{};
sold.fill(0);
sold.at(2) = 15;
sold.back() = 9;`
      },
      {
        id:"cpp-range", title:"按引用统一修改分数", previewAt:"int&",
        source:String.raw`std::vector<int> scores{80, 95, 99};
for (int& score : scores) {
    score += 5;
    if (score > 100) score = 100;
}`
      },
      "string-basics",
      "word-length",
      "count-letter",
      "substring",
      {
        id:"cpp-path", title:"按最后一个斜杠拆文件名", previewAt:"rfind",
        source:String.raw`std::string path = "logs/run.txt";
auto pos = path.rfind('/');
if (pos != std::string::npos) {
    auto file = path.substr(pos + 1);
    std::cout << file << '\n';
}`
      },
      {
        id:"cpp-replace", title:"替换模板中的用户名", previewAt:"replace",
        source:String.raw`std::string text = "Hello, {user}";
auto pos = text.find("{user}");
if (pos != std::string::npos) {
    text.replace(pos, 6, "Lin");
}`
      },
      {
        id:"cpp-view", title:"用 string_view 去掉前缀", previewAt:"remove_prefix",
        source:String.raw`std::string_view tag = "id:204";
if (tag.substr(0, 3) == "id:") {
    tag.remove_prefix(3);
    std::cout << tag << '\n';
}`
      }
    ]
  },
  {
    id:"functions", title:"函数与参数传递",
    description:"练习返回值、常量引用、默认参数和重载，用函数表达一件具体的事。",
    lessons:[
      "function-square",
      "program-helper",
      {
        id:"cpp-ref", title:"用常量引用统计通过人数", previewAt:"const std::",
        source:String.raw`int passed(const std::vector<int>& scores) {
    int count = 0;
    for (int score : scores)
        if (score >= 60) ++count;
    return count;
}`
      },
      {
        id:"cpp-mutate", title:"交换两个引用参数",
        source:String.raw`void exchange(int& a, int& b) {
    int saved = a;
    a = b;
    b = saved;
}`
      },
      {
        id:"cpp-default", title:"给文件名设置默认后缀", previewAt:"ext =",
        source:String.raw`std::string filename(int id, std::string ext = ".txt") {
    std::string base = "report_";
    base += std::to_string(id);
    return base + ext;
}`
      },
      {
        id:"cpp-overload", title:"让整数和字符串共用函数名",
        source:String.raw`std::string label(int code) {
    return "#" + std::to_string(code);
}
std::string label(const std::string& name) {
    return "@" + name;
}`
      }
    ]
  },
  {
    id:"cpp-classes", title:"类、构造函数与继承",
    description:"用结构体保存一行数据，再把初始化、只读查询和更新操作放进类里。",
    lessons:[
      {
        id:"cpp-record", title:"给商品定义字段", previewAt:"struct",
        source:String.raw`struct Item {
    std::string name;
    int cents;
};
Item pen{"Pen", 250};
int cost = pen.cents * 3;`
      },
      {
        id:"cpp-ctor", title:"通过初始化列表设置坐标", previewAt:": x",
        source:String.raw`struct Point {
    int x, y;
    Point(int a, int b) : x(a), y(b) {}
};
Point origin{0, 0};`
      },
      {
        id:"cpp-counter", title:"封装计数器的读写", previewAt:"const {",
        source:String.raw`class Counter {
    int value = 0;
public:
    void add() { ++value; }
    int get() const { return value; }
};`
      },
      {
        id:"cpp-member", title:"在类外实现成员函数", previewAt:"::add",
        source:String.raw`struct Cart {
    int total = 0;
    void add(int cents);
};
void Cart::add(int cents) {
    total += cents;
}`
      },
      {
        id:"cpp-virtual", title:"用虚函数约定报价接口", previewAt:"override",
        source:String.raw`struct Price {
    virtual int cents() const = 0;
    virtual ~Price() = default;
};
struct Free : Price {
    int cents() const override { return 0; }
};`
      }
    ]
  },
  {
    id:"cpp-streams", title:"文件流与字符串流",
    description:"把文本拆成字段，再把字段拼成一行，练习读取文件和追加日志。",
    lessons:[
      {
        id:"cpp-fields", title:"把一行解析为姓名和分数", previewAt:"istringstream",
        source:String.raw`std::istringstream row("Lin 92");
std::string name;
int score;
if (row >> name >> score) {
    std::cout << name << ": " << score << '\n';
}`
      },
      {
        id:"cpp-csv", title:"用逗号分隔简单字段", previewAt:"getline",
        source:String.raw`std::istringstream row("red,blue,green");
std::vector<std::string> tags;
std::string field;
while (std::getline(row, field, ',')) {
    tags.push_back(field);
}`
      },
      {
        id:"cpp-join", title:"拼出一行日志", previewAt:"ostringstream",
        source:String.raw`std::ostringstream out;
out << "task=" << 17;
out << " status=" << "ok";
std::string message = out.str();`
      },
      {
        id:"cpp-file", title:"逐行读取非空配置", previewAt:"ifstream",
        source:String.raw`std::ifstream in("settings.txt");
std::string line;
while (std::getline(in, line)) {
    if (line.empty()) continue;
    std::cout << line << '\n';
}`
      },
      {
        id:"cpp-append", title:"追加一条运行记录", previewAt:"ofstream",
        source:String.raw`std::ofstream log("run.log", std::ios::app);
if (log) {
    log << "processed=" << 42 << '\n';
    log.flush();
}`
      }
    ]
  },
  "stl",
  {
    id:"cpp-generic", title:"泛型算法与 Lambda",
    description:"用条件筛选、转换和排序一批数据，再把公共操作写成模板。",
    lessons:[
      {
        id:"cpp-predicate", title:"统计超时任务", previewAt:"count_if",
        source:String.raw`std::vector<int> times{80, 310, 500};
int limit = 300;
auto slow = [limit](int ms) { return ms > limit; };
auto count = std::count_if(times.begin(), times.end(), slow);`
      },
      {
        id:"cpp-filter", title:"移除无效编号", previewAt:"remove_if",
        source:String.raw`std::vector<int> ids{3, -1, 7};
auto bad = [](int id) { return id < 0; };
auto end = std::remove_if(ids.begin(), ids.end(), bad);
ids.erase(end, ids.end());`
      },
      {
        id:"cpp-transform", title:"把秒数批量转为毫秒", previewAt:"transform",
        source:String.raw`std::vector<int> secs{2, 5, 8};
std::vector<int> ms;
auto convert = [](int n) { return n * 1000; };
auto out = std::back_inserter(ms);
std::transform(secs.begin(), secs.end(), out, convert);`
      },
      {
        id:"cpp-custom", title:"按单词长度稳定排序", previewAt:"stable_sort",
        source:String.raw`std::vector<std::string> words{"sky", "a", "sea"};
auto shorter = [](const auto& a, const auto& b) {
    return a.size() < b.size();
};
std::stable_sort(words.begin(), words.end(), shorter);`
      },
      {
        id:"cpp-partial", title:"只排出最小的三个值", previewAt:"partial_sort",
        source:String.raw`std::vector<int> times{15, 7, 4, 12, 8};
auto cut = times.begin() + 3;
std::partial_sort(times.begin(), cut, times.end());
times.erase(cut, times.end());`
      },
      {
        id:"cpp-pair", title:"按键插入，检查是否新增", previewAt:"auto [",
        source:String.raw`std::map<int, std::string> users;
auto [it, added] = users.emplace(7, "Lin");
if (added) {
    std::cout << it->second << '\n';
}`
      },
      {
        id:"cpp-template", title:"为不同类型复用区间判断", previewAt:"template",
        source:String.raw`template <typename T>
bool in_range(T value, T low, T high) {
    if (value < low) return false;
    return value <= high;
}`
      }
    ]
  },
  {
    id:"cpp-ownership", title:"对象生命周期与所有权",
    description:"练习移动对象、转移独占指针、共享资源和检查弱引用。",
    lessons:[
      {
        id:"cpp-move", title:"把字符串移入队列", previewAt:"std::move",
        source:String.raw`std::vector<std::string> jobs;
std::string job = "export";
jobs.push_back(std::move(job));
job = "upload";`
      },
      {
        id:"cpp-unique", title:"移交独占指针", previewAt:"make_unique",
        source:String.raw`auto count = std::make_unique<int>(5);
++*count;
std::unique_ptr<int> owner = std::move(count);
if (owner) std::cout << *owner << '\n';`
      },
      {
        id:"cpp-shared", title:"共享一份列表", previewAt:"make_shared",
        source:String.raw`auto ids = std::make_shared<std::vector<int>>();
auto copy = ids;
copy->push_back(42);
ids.reset();
std::cout << copy->size() << '\n';`
      },
      {
        id:"cpp-weak", title:"使用前尝试取得共享对象", previewAt:"lock()",
        source:String.raw`auto owner = std::make_shared<int>(42);
std::weak_ptr<int> watch = owner;
if (auto value = watch.lock()) {
    std::cout << *value << '\n';
}`
      }
    ]
  },
  "algorithms",
  "naming",
  "development",
  {
    id:"cpp-report", title:"综合练习 · 词频排行榜",
    assemble(parts, indent) {
      const headers = ["algorithm", "cctype", "iostream", "map", "string", "utility", "vector"];
      const includes = headers.map(name => "#include <" + name + ">").join("\n");
      return includes + "\n\nint main() {\n" + indent(parts.join("\n"), 4) + "\n}";
    },
    description:"从输入流提取单词，统一大小写、统计次数，再按频率和字母顺序输出前几名。",
    lessons:[
      {
        id:"cpp-report-read", title:"把英文单词统一成小写", previewAt:"tolower",
        source:String.raw`std::map<std::string, int> counts;
std::string word;
while (std::cin >> word) {
    for (char& ch : word)
        ch = static_cast<char>(std::tolower(static_cast<unsigned char>(ch)));
    ++counts[word];
}`
      },
      {
        id:"cpp-report-rank", title:"给同频词规定排序规则", previewAt:"a.second >",
        source:String.raw`using Row = std::pair<std::string, int>;
auto earlier = [](const Row& a, const Row& b) {
    if (a.second != b.second) return a.second > b.second;
    return a.first < b.first;
};`
      },
      {
        id:"cpp-report-print", title:"按排名输出前三项", previewAt:"std::sort",
        source:String.raw`std::vector<Row> rows(counts.begin(), counts.end());
std::sort(rows.begin(), rows.end(), earlier);
std::size_t rank = 0;
for (const auto& [name, count] : rows) {
    if (++rank > 3) break;
    std::cout << name << ": " << count << '\n';
}`
      }
    ]
  }
];
