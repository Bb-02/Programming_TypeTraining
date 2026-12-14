window.TypeProgrammingCourses.curricula.c = [
  {
    id:"program-frames", title:"程序入口与格式化读写",
    description:"先输出一行文字，再读取商品数量、单价和时间，练熟格式串里的百分号与地址符。",
    lessons:[
      "program-entry",
      "program-read-pair",
      {
        id:"c-receipt", title:"小票上的数量和单价", previewAt:"%.2f",
        source:String.raw`int count = 3;
double price = 4.5;
double subtotal = price * count;
printf("%d items\n", count);
printf("Total: %.2f\n", subtotal);`
      },
      {
        id:"c-clock", title:"按冒号读取时刻", previewAt:"scanf",
        source:String.raw`int hour, minute;
if (scanf("%d:%d", &hour, &minute) == 2) {
    int minutes = hour * 60 + minute;
    printf("%02d:%02d\n", hour, minute);
    printf("%d min\n", minutes);
}`
      },
      {
        id:"c-initial", title:"跳过空白读取选项", previewAt:"scanf",
        source:String.raw`char choice;
printf("Continue? ");
if (scanf(" %c", &choice) == 1) {
    printf("Option: %c\n", choice);
}`
      }
    ]
  },
  {
    id:"values", title:"数据类型与表达式",
    description:"从整除和取余开始，练习单位换算、类型转换与位运算。",
    lessons:[
      "variables",
      "integer-math",
      {
        id:"c-temperature", title:"把华氏温度换成摄氏温度",
        source:String.raw`const double offset = 32.0;
double fahrenheit = 77.0;
double celsius = (fahrenheit - offset) * 5.0 / 9.0;
printf("%.1f C\n", celsius);`
      },
      {
        id:"c-ratio", title:"把通过率显示成百分比", previewAt:"(double)",
        source:String.raw`int passed = 17;
int total = 20;
double rate = (double)passed / total;
printf("%.1f%%\n", rate * 100);`
      },
      {
        id:"c-pages", title:"给末尾不足一页的记录留位置", previewAt:"% limit",
        source:String.raw`int rows = 53;
const int limit = 10;
int pages = rows / limit;
pages += rows % limit != 0;
printf("%d pages\n", pages);`
      },
      {
        id:"c-flags", title:"用掩码打开和关闭选项", previewAt:"flags ",
        source:String.raw`unsigned flags = 0;
const unsigned bold = 1u << 2;
flags |= bold;
int enabled = (flags & bold) != 0;
flags &= ~bold;`
      }
    ]
  },
  {
    id:"flow", title:"分支与循环",
    description:"用分支定价，用循环累计读数。最后练两种常见输入格式，读到末尾或按组读取。",
    lessons:[
      "if-else",
      {
        id:"c-delivery", title:"按重量分段计费", previewAt:"else if",
        source:String.raw`int grams = 850;
int fee = 0;
if (grams <= 500) fee = 6;
else if (grams <= 1000) fee = 9;
else fee = 12;`
      },
      {
        id:"c-menu", title:"按菜单编号分派命令", previewAt:"switch",
        source:String.raw`int option = getchar();
switch (option) {
    case '1': puts("Open"); break;
    case '2': puts("Save"); break;
    default: puts("Unknown");
}`
      },
      "for-count",
      "while-digits",
      {
        id:"c-positive", title:"跳过无效读数", previewAt:"continue",
        source:String.raw`int total = 0;
for (int i = 0; i < 5; ++i) {
    int value;
    if (scanf("%d", &value) != 1) break;
    if (value < 0) continue;
    total += value;
}`
      },
      {
        id:"c-retry", title:"重复询问直到输入有效", previewAt:"while (",
        source:String.raw`int level;
do {
    printf("Level (1-5): ");
    if (scanf("%d", &level) != 1) return 1;
} while (level < 1 || level > 5);`
      },
      "program-read-eof",
      "program-cases"
    ]
  },
  {
    id:"sequences", title:"数组与字符序列",
    description:"先按下标处理成绩和座位表，再在字符数组里找分隔符、截取字段。",
    lessons:[
      "array-index",
      "array-update",
      "array-sum",
      {
        id:"c-histogram", title:"统计每个数字的出现次数", previewAt:"++freq",
        source:String.raw`int freq[10] = {0};
int ch;
while ((ch = getchar()) != EOF) {
    if (ch >= '0' && ch <= '9') {
        ++freq[ch - '0'];
    }
}`
      },
      {
        id:"c-matrix", title:"逐行统计空座", previewAt:"seats[row]",
        source:String.raw`int seats[3][4] = {{1, 0, 1, 0}};
for (int row = 0; row < 3; ++row) {
    int free_count = 0;
    for (int col = 0; col < 4; ++col)
        free_count += seats[row][col] == 0;
    printf("%d\n", free_count);
}`
      },
      "string-basics",
      "word-length",
      "count-letter",
      "substring",
      {
        id:"c-reverse", title:"原地翻转编号", previewAt:"code[left]",
        source:String.raw`char code[] = "A207";
size_t n = strlen(code);
for (size_t left = 0; left < n / 2; ++left) {
    char tmp = code[left];
    code[left] = code[n - 1 - left];
    code[n - 1 - left] = tmp;
}`
      }
    ]
  },
  {
    id:"functions", title:"函数、参数与递归",
    description:"从计算一个值，到把整组数据传进函数，最后用递归把问题缩小一步。",
    lessons:[
      "function-square",
      "program-helper",
      {
        id:"c-clamp", title:"把音量限制在给定范围",
        source:String.raw`int clamp(int value, int low, int high) {
    if (value < low) return low;
    if (value > high) return high;
    return value;
}`
      },
      {
        id:"c-average", title:"传入数组和长度",
        source:String.raw`double mean(const int a[], size_t n) {
    if (n == 0) return 0.0;
    double sum = 0.0;
    for (size_t i = 0; i < n; ++i)
        sum += a[i];
    return sum / n;
}`
      },
      {
        id:"c-ticket", title:"用静态局部变量生成流水号", previewAt:"static",
        source:String.raw`unsigned next_ticket(void) {
    static unsigned last = 0;
    ++last;
    return last;
}`
      },
      {
        id:"c-recursive", title:"递归计算十进制数位和", previewAt:"digit_sum(n",
        source:String.raw`unsigned digit_sum(unsigned n) {
    if (n < 10) return n;
    unsigned last = n % 10;
    return last + digit_sum(n / 10);
}`
      }
    ]
  },
  {
    id:"pointers", title:"指针与动态内存",
    description:"从取地址和解引用练到指针遍历、按需申请空间和安全扩容。",
    lessons:[
      {
        id:"c-address", title:"用指针修改库存", previewAt:"*stock",
        source:String.raw`int boxes = 12;
int *stock = &boxes;
*stock -= 3;
printf("%d\n", boxes);`
      },
      {
        id:"c-swap", title:"把两个地址传给交换函数",
        source:String.raw`void swap(int *left, int *right) {
    int tmp = *left;
    *left = *right;
    *right = tmp;
}`
      },
      {
        id:"c-cursor", title:"用首尾指针累计数据", previewAt:"p != end",
        source:String.raw`int samples[] = {3, 6, 8};
const int *end = samples + 3;
int sum = 0;
for (const int *p = samples; p != end; ++p) {
    sum += *p;
}`
      },
      {
        id:"c-out", title:"用输出参数拆分分钟数", previewAt:"*hours =",
        source:String.raw`void split_time(int total, int *hours, int *mins) {
    if (!hours || !mins) return;
    *hours = total / 60;
    *mins = total % 60;
}`
      },
      {
        id:"c-suffix", title:"从最后一个点定位扩展名", previewAt:"strrchr",
        source:String.raw`const char *extension(const char *name) {
    const char *dot = strrchr(name, '.');
    if (!dot || dot == name) return "";
    return dot + 1;
}`
      },
      {
        id:"c-allocate", title:"按元素大小申请并释放缓冲区", previewAt:"malloc",
        source:String.raw`size_t count = 32;
int *scores = malloc(count * sizeof *scores);
if (scores == NULL) return 1;
scores[0] = 85;
free(scores);`
      },
      {
        id:"c-zero", title:"用 calloc 创建计数表", previewAt:"calloc",
        source:String.raw`unsigned *hits = calloc(256, sizeof *hits);
if (!hits) return 1;
int ch;
while ((ch = getchar()) != EOF) ++hits[ch];
free(hits);`
      },
      {
        id:"c-resize", title:"扩容失败时保留原指针", previewAt:"realloc",
        source:String.raw`int grow(int **data, size_t bytes) {
    if (bytes == 0) return 0;
    int *next = realloc(*data, bytes);
    if (next == NULL) return 0;
    *data = next;
    return 1;
}`
      }
    ]
  },
  {
    id:"records", title:"结构体、枚举与链表",
    description:"给一条记录定义字段，练习用点号和箭头访问成员，再串起多个节点。",
    lessons:[
      {
        id:"c-student", title:"定义学生记录和类型别名", previewAt:"typedef",
        source:String.raw`typedef struct {
    int id;
    char name[32];
    double score;
} Student;
Student first = {7, "Lin", 88.5};`
      },
      {
        id:"c-member", title:"通过结构体指针更新成绩", previewAt:"row->score",
        source:String.raw`struct Grade { int id; double score; };
struct Grade grade = {7, 88.5};
struct Grade *row = &grade;
row->score += 2.0;
printf("%d %.1f\n", grade.id, grade.score);`
      },
      {
        id:"c-top", title:"在结构体数组里找最高分", previewAt:"team[i].",
        source:String.raw`struct Entry { int id; int score; };
struct Entry team[] = {{1, 86}, {2, 93}, {3, 90}};
size_t best = 0;
for (size_t i = 1; i < 3; ++i)
    if (team[i].score > team[best].score) best = i;
printf("%d\n", team[best].id);`
      },
      {
        id:"c-state", title:"用枚举表示订单状态", previewAt:"enum",
        source:String.raw`enum State { NEW, PAID, SHIPPED };
enum State order = NEW;
if (order == NEW) order = PAID;
if (order == PAID) puts("Ready to ship");`
      },
      {
        id:"c-node", title:"把节点插到链表头部", previewAt:"next =",
        source:String.raw`struct Node { int value; struct Node *next; };
struct Node *head = NULL;
struct Node first = {7, NULL};
first.next = head;
head = &first;`
      },
      {
        id:"c-traverse", title:"沿着 next 遍历链表", previewAt:"p = p->next",
        source:String.raw`struct Node { int value; struct Node *next; };
int sum_list(const struct Node *head) {
    int sum = 0;
    for (const struct Node *p = head; p; p = p->next)
        sum += p->value;
    return sum;
}`
      }
    ]
  },
  {
    id:"toolbox", title:"标准库与文本处理",
    description:"给名单编号、复制数据，再清理行尾、比较命令、解析字段和生成文件名。",
    lessons:[
      "tool-positions",
      "tool-read-fields",
      "tool-copy",
      {
        id:"c-newline", title:"读整行并去掉行尾换行", previewAt:"strcspn",
        source:String.raw`char line[128];
if (fgets(line, sizeof line, stdin)) {
    line[strcspn(line, "\r\n")] = '\0';
    puts(line);
}`
      },
      {
        id:"c-compare", title:"用 strcmp 区分命令", previewAt:"strcmp",
        source:String.raw`char command[16];
if (scanf("%15s", command) == 1) {
    if (strcmp(command, "quit") == 0) return 0;
    puts("Continue");
}`
      },
      {
        id:"c-ctype", title:"把标签转换成小写", previewAt:"tolower",
        source:String.raw`char tag[] = "Draft-V2";
for (size_t i = 0; tag[i]; ++i) {
    unsigned char ch = (unsigned char)tag[i];
    tag[i] = (char)tolower(ch);
}
puts(tag);`
      },
      {
        id:"c-format", title:"生成带补零编号的文件名", previewAt:"snprintf",
        source:String.raw`char name[32];
int id = 7;
int n = snprintf(name, sizeof name, "img_%04d.png", id);
if (n >= 0 && (size_t)n < sizeof name) puts(name);`
      },
      {
        id:"c-parse", title:"检查十进制字符串是否完整", previewAt:"strtol",
        source:String.raw`const char *text = "120";
char *end;
errno = 0;
long n = strtol(text, &end, 10);
if (!errno && end != text && *end == '\0')
    printf("%ld\n", n);`
      }
    ]
  },
  {
    id:"files", title:"文件读写与错误处理",
    description:"分别练习打开、逐行读取、追加、定位和检查读写结果。",
    lessons:[
      {
        id:"c-readfile", title:"逐行读取配置文件", previewAt:"fopen",
        source:String.raw`FILE *in = fopen("settings.txt", "r");
if (!in) return 1;
char line[128];
while (fgets(line, sizeof line, in)) fputs(line, stdout);
int failed = ferror(in);
fclose(in);`
      },
      {
        id:"c-append", title:"向日志末尾追加记录", previewAt:"fprintf",
        source:String.raw`FILE *logfile = fopen("run.log", "a");
if (!logfile) return 1;
int written = fprintf(logfile, "items=%d\n", 12);
if (fclose(logfile) != 0 || written < 0) return 1;`
      },
      {
        id:"c-scanfile", title:"只累计读到的有效分数", previewAt:"fscanf",
        source:String.raw`FILE *file = fopen("scores.txt", "r");
if (!file) return 1;
double score, total = 0;
while (fscanf(file, "%lf", &score) == 1)
    total += score;
fclose(file);`
      },
      {
        id:"c-binary", title:"按块读取二进制文件", previewAt:"fread",
        source:String.raw`FILE *in = fopen("image.bin", "rb");
if (!in) return 1;
unsigned char block[512];
size_t n = fread(block, 1, sizeof block, in);
printf("%zu bytes\n", n);
fclose(in);`
      },
      {
        id:"c-seek", title:"跳过文件头再读一个字节", previewAt:"fseek",
        source:String.raw`FILE *in = fopen("data.bin", "rb");
if (!in) return 1;
if (fseek(in, 16L, SEEK_SET) == 0) {
    int ch = fgetc(in);
    if (ch != EOF) printf("%02X\n", (unsigned)ch);
}
fclose(in);`
      }
    ]
  },
  "algorithms",
  "naming",
  "development",
  {
    id:"c-report", title:"综合练习 · 成绩单",
    assemble([parse, load, compare, print], indent) {
      return ["#include <stdio.h>\n#include <stdlib.h>", parse, compare,
        "int main(void) {\n" + indent(load + "\n" + print, 4) + "\n    return 0;\n}"].join("\n\n");
    },
    description:"把一行姓名和分数读成记录，筛掉无效分数，按成绩排序，再输出名次。四节连起来就是一份小报表。",
    lessons:[
      {
        id:"c-report-read", title:"解析一行学生成绩", previewAt:"sscanf",
        source:String.raw`typedef struct { char name[32]; int score; } Entry;
int parse_row(const char *line, Entry *row) {
    int n = sscanf(line, "%31s%d", row->name, &row->score);
    return n == 2 && row->score >= 0 && row->score <= 100;
}`
      },
      {
        id:"c-report-load", title:"只把有效记录放进数组", previewAt:"parse_row",
        source:String.raw`Entry rows[100];
size_t count = 0;
char line[128];
while (count < 100 && fgets(line, sizeof line, stdin)) {
    if (parse_row(line, &rows[count])) ++count;
}`
      },
      {
        id:"c-report-order", title:"为 qsort 写降序比较函数", previewAt:"return (",
        source:String.raw`int by_score(const void *a, const void *b) {
    const Entry *left = a;
    const Entry *right = b;
    return (right->score - left->score);
}`
      },
      {
        id:"c-report-print", title:"排序并对齐输出名次", previewAt:"qsort",
        source:String.raw`qsort(rows, count, sizeof rows[0], by_score);
for (size_t i = 0; i < count; ++i) {
    printf("%3zu %-12s ", i + 1, rows[i].name);
    printf("%3d\n", rows[i].score);
}`
      }
    ]
  }
];
