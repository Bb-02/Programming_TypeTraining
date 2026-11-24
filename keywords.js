/* Versioned, offline keyword drills. The first two lines practice spelling;
   the final lines are short excerpts in the selected programming language.

   C11, §6.4.1: https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf
   C++17, §5.10–11: https://www.open-std.org/jtc1/sc22/wg21/docs/papers/2017/n4659.pdf
   Java SE 17, §3.9–10: https://docs.oracle.com/javase/specs/jls/se17/html/jls-3.html#jls-3.9
   Python 3.12, §2.3: https://docs.python.org/3.12/reference/lexical_analysis.html#keywords
*/
(() => {
  "use strict";

  // Rows are [spelling, usage note, example, optional classification].
  const sharedStatements = [
    ["for", "圆括号中依次写初始化、继续条件和更新。两处分号把三个部分隔开。", "for (int i = 0; i < 3; i++) {\n    total += i;\n}"],
    ["if", "条件放在圆括号里，满足条件才执行花括号中的更新。", "if (value > best) {\n    best = value;\n}"],
    ["else", "给前面的 if 补上另一条路径。右花括号后留空格，再输入 else。", "if (a > b) {\n    best = a;\n} else {\n    best = b;\n}"],
    ["while", "先检查循环条件。每轮将 n 除以 2，直到 n 小于等于 1。", "while (n > 1) {\n    n /= 2;\n}"],
    ["do", "先执行一次循环体，再检查 while 条件。右圆括号后还有一个分号。", "do {\n    n--;\n} while (n > 0);"],
    ["break", "在循环内找到第一个目标时，用 break 退出当前循环。", "for (int i = 0; i < n; i++) {\n    if (a[i] == target) break;\n}"],
    ["continue", "跳过本轮剩余语句。这个循环只累加非零元素。", "for (int i = 0; i < n; i++) {\n    if (a[i] == 0) continue;\n    sum += a[i];\n}"],
    ["return", "把值交给调用者并结束当前函数或方法。注意返回值后面的分号。", "int square(int x) {\n    return x * x;\n}"],
    ["switch", "根据整数值选择分支。先闭合圆括号，再打开花括号。", "switch (mode) {\n    case 1: count++; break;\n    default: break;\n}"],
    ["case", "在 switch 里给常量分支加标签。冒号后输入该分支的动作。", "switch (mode) {\n    case 0: count = 0; break;\n}"],
    ["default", "在 switch 中接住其他取值。标签末尾是半角冒号。", "switch (mode) {\n    case 1: count++; break;\n    default: count = 0;\n}"],
    ["int", "先输入整数类型，再输入变量名和初值。变量名与类型之间留空格。", "int count = 0;"],
    ["char", "用半角单引号包住一个字母，再把它保存到字符变量中。", "char grade = 'A';"],
    ["short", "声明 short 整数，练习词尾 rt 的连续指法。", "short offset = 12;"],
    ["long", "声明 long 整数。常量尾部的大写 L 可与数字 1 区分。", "long distance = 1000L;"],
    ["float", "小数常量末尾的 f 指明单精度类型。留意 float 中相邻的 oa。", "float ratio = 0.5f;"],
    ["double", "用双精度浮点数保存均值。小数点使用英文句点。", "double mean = 2.5;"],
  ];

  const cAndCpp = [
    ["const", "声明后保持上界常量的值。先写限定词，再写类型。", "const int limit = 32;"],
    ["enum", "为一组整数常量起名字。花括号后保留声明的分号。", "enum Color { Red, Green, Blue };"],
    ["extern", "声明一个在别处定义的变量。这里仅给出名称和类型。", "extern int total;"],
    ["goto", "在同一函数内跳到标签。goto 后写标签名，标签定义处使用冒号。", "if (done) goto finish;\ncount++;\nfinish: return count;"],
    ["inline", "定义一个短小的辅助函数。是否把调用展开由编译器决定。", "static inline int twice(int x) {\n    return x + x;\n}"],
    ["signed", "显式指定有符号整数，可以保存负数。", "signed int delta = -1;"],
    ["sizeof", "获得类型或对象的字节数。这里验证两个 char 元素组成的数组占两字节。", "char pair[2];\nint fits = sizeof(pair) == 2;"],
    ["static", "函数内的静态局部变量只初始化一次，下一次调用保留上一次的值。", "int next_id(void) {\n    static int id = 0;\n    return ++id;\n}"],
    ["struct", "把 x 和 y 两个成员组织成点类型，结构体定义后要输入分号。", "struct Point {\n    int x;\n    int y;\n};"],
    ["typedef", "给已有类型定义另一个名字。新名字在声明最后。", "typedef unsigned int Index;"],
    ["union", "多个成员共享存储空间。写一个成员时要考虑另一个成员的值。", "union Number {\n    int whole;\n    float fraction;\n};"],
    ["unsigned", "声明只表示非负值的整数。常量的 u 后缀表示无符号。", "unsigned int mask = 1u;"],
    ["void", "返回类型写 void 表示函数不返回值。通过指针清零调用者的整数。", "void clear(int *value) {\n    *value = 0;\n}"],
    ["volatile", "通过这个指针读取硬件状态等可能在程序外变化的值。跨线程同步需要专门的原子操作。", "int read_status(const volatile int *reg) {\n    return *reg;\n}"],
  ];

  const cOnly = [
    ["auto", "在 C11 块作用域内显式指定自动存储期。这里还需要写出 int 类型。", "auto int count = 0;"],
    ["register", "在函数内给自动变量加寄存器存储类说明。编译器决定存放位置。", "register int index = 0;"],
    ["restrict", "用 restrict 描述访问关系。在这个赋值函数中，应传入指向不同对象的输入与输出指针。", "void copy_one(int *restrict dst, const int *restrict src) {\n    *dst = *src;\n}"],
    ["_Alignas", "让字节数组满足 int 的对齐要求。下划线后第一个字母大写。", "_Alignas(int) unsigned char buffer[sizeof(int)];"],
    ["_Alignof", "读取类型的对齐要求，结果的类型为 size_t。", "_Static_assert(_Alignof(char) == 1, \"char alignment\");"],
    ["_Atomic", "在支持 C11 原子类型的实现中，声明原子整数。圆括号中填被限定的类型。", "_Atomic(int) count = 0;"],
    ["_Bool", "把真或假保存在 C11 的布尔类型中。比较表达式产生 0 或 1。", "_Bool empty = count == 0;"],
    ["_Complex", "在支持复数类型的 C11 实现中声明双精度复数。实数初值对应零虚部。", "double _Complex value = 1.0;"],
    ["_Generic", "按控制表达式类型挑选结果。类型与结果用冒号对应，逗号分隔各项。", "int is_int = _Generic(3, int: 1, default: 0);"],
    ["_Imaginary", "此拼写为虚数类型保留。示例声明适用于实现了 C11 附录 G 虚数类型的工具链。", "double _Imaginary component;", "条件支持的关键字"],
    ["_Noreturn", "声明函数不会返回给调用者。这个函数进入一个无限循环。", "_Noreturn void wait_forever(void) {\n    for (;;) {}\n}"],
    ["_Static_assert", "在编译期检查条件。条件和字符串诊断之间要输入英文逗号。", "_Static_assert(sizeof(char) == 1, \"char size\");"],
    ["_Thread_local", "在文件作用域声明线程局部变量，各线程分别保存自己的计数。", "_Thread_local int counter = 0;"],
  ];

  const cppOnly = [
    ["alignas", "为对象指定与 int 相同的对齐要求。", "alignas(int) unsigned char buffer[sizeof(int)];"],
    ["alignof", "查询类型的对齐要求。括号内使用类型名。", "constexpr auto alignment = alignof(double);"],
    ["asm", "练习汇编声明的外形。字符串内容及对该声明的支持取决于实现。", "asm(\"\");"],
    ["auto", "从初始化表达式推导类型。右边的整数使 index 成为 int。", "auto index = 0;"],
    ["bool", "用比较结果初始化布尔变量。", "bool empty = count == 0;"],
    ["catch", "捕获 try 块抛出的异常，按声明的类型匹配处理。", "try { throw 7; }\ncatch (int code) { result = code; }"],
    ["char16_t", "保存一个 UTF-16 代码单元。字符字面量使用小写 u 前缀。", "char16_t unit = u'A';"],
    ["char32_t", "保存一个 UTF-32 代码单元。大写 U 与 char16_t 示例的小写 u 不同。", "char32_t unit = U'A';"],
    ["class", "声明类并定义公共成员。类定义结束的大括号后有分号。", "class Counter {\npublic:\n    int value = 0;\n};"],
    ["constexpr", "让常量在编译期可用，可用它指定普通数组的长度。", "constexpr int width = 4;\nint row[width] = {};"],
    ["const_cast", "在原对象可修改时，去掉只读引用上的 const 限定。练习下划线和尖括号。", "int value = 1;\nconst int& view = value;\nint& edit = const_cast<int&>(view);"],
    ["decltype", "从表达式得到类型。对未加括号的变量名，这里得到其声明类型 int。", "int first = 1;\ndecltype(first) second = 2;"],
    ["delete", "释放用单对象 new 创建的对象。数组分配需要匹配 delete[]。", "int* number = new int(3);\ndelete number;"],
    ["dynamic_cast", "在多态类层次中向下转换指针。假定 Shape 是多态基类，Circle 是派生类；不匹配时得到空指针。", "Circle* circle = dynamic_cast<Circle*>(shape);"],
    ["explicit", "让单参数构造函数只参与允许显式构造的上下文。", "struct Id {\n    explicit Id(int n) : value(n) {}\n    int value;\n};"],
    ["export", "C++17 保留此拼写。练习在维护注释中写清版本，区分后续标准中的模块语法。", "// export is reserved in C++17.", "保留未用"],
    ["false", "小写 false 是布尔字面量。初始化时在等号两边留空格。", "bool found = false;"],
    ["friend", "把一个非成员函数声明为友元，允许它读取类的私有数据。", "class Box {\n    int value = 0;\n    friend int read(const Box&);\n};"],
    ["mutable", "用 mutable 标记缓存字段，使 const 成员函数可以更新该字段。", "struct Cache {\n    mutable int hits = 0;\n    void hit() const { ++hits; }\n};"],
    ["namespace", "把相关名称放入命名空间。两个英文冒号组成作用域运算符。", "namespace limits { constexpr int max = 10; }\nint size = limits::max;"],
    ["new", "申请并初始化一个对象，这个短片段结束前释放它。", "int* item = new int{4};\ndelete item;"],
    ["noexcept", "声明函数不会向调用者传播异常。限定词放在参数列表之后。", "int zero() noexcept { return 0; }"],
    ["nullptr", "用专用的空指针字面量初始化指针。词尾是 ptr 三个字母。", "int* head = nullptr;"],
    ["operator", "用 operator 后接运算符声明重载。这里比较两个点的一维坐标。", "struct Point {\n    int x;\n    bool operator==(Point other) const { return x == other.x; }\n};"],
    ["private", "在访问说明符后输入冒号。其后声明的成员只能由有权限的代码访问。", "class Counter {\nprivate:\n    int value = 0;\n};"],
    ["protected", "让派生类成员也可按访问规则使用该基类字段。", "class Base {\nprotected:\n    int height = 0;\n};"],
    ["public", "公开访问接口。输入 public 和冒号后，再写成员声明。", "class Counter {\npublic:\n    int value = 0;\n};"],
    ["register", "C++17 保留此词。旧标准中的寄存器存储类写法在这一版本已移除。", "// register is reserved in C++17.", "保留未用"],
    ["reinterpret_cast", "把对象指针转换为可查看对象表示的字符指针。右尖括号之后紧跟参数圆括号。", "int value = 7;\nauto bytes = reinterpret_cast<const unsigned char*>(&value);"],
    ["static_assert", "在编译时检查约束。C++17 允许像这里一样省略诊断文本。", "static_assert(sizeof(char) == 1);"],
    ["static_cast", "进行显式数值转换。先把总和转为 double，避免整数除法丢掉小数部分。", "double mean = static_cast<double>(sum) / count;"],
    ["template", "在模板参数列表中声明类型 T。后续参数与返回类型共用这一类型。", "template <typename T>\nT larger(T a, T b) { return a > b ? a : b; }"],
    ["this", "成员函数中使用 this 指向当前对象，箭头选择其字段。", "struct Box {\n    int value;\n    void set(int value) { this->value = value; }\n};"],
    ["thread_local", "让每个线程拥有各自的变量实例。中间用下划线连接两个单词。", "thread_local int counter = 0;"],
    ["throw", "用 throw 抛出异常对象。调用方可以用相应类型的 catch 捕获。", "if (count == 0) throw 0;"],
    ["true", "小写 true 表示布尔真值。", "bool sorted = true;"],
    ["try", "将可能抛出异常的语句放入 try 块，并给出对应的处理分支。", "try { result = parse(); }\ncatch (int code) { result = code; }"],
    ["typeid", "查询类型信息。包含 <typeinfo> 后可用双等号比较两个 type_info。", "bool same = typeid(int) == typeid(long);"],
    ["typename", "指明依赖于模板参数的限定名代表类型。两个英文冒号连接 T 与 value_type。", "template <class T>\nusing Value = typename T::value_type;"],
    ["using", "为类型写一个别名，别名在等号左侧。", "using Index = unsigned int;"],
    ["virtual", "在基类声明虚函数，让派生类可以覆盖其行为。", "struct Shape {\n    virtual int area() const = 0;\n};"],
    ["wchar_t", "声明宽字符。宽字符字面量使用大写 L 前缀。", "wchar_t letter = L'A';"],
    ["final", "放在类名后面表示禁止派生。在这个语法位置它具有特殊含义。", "class Leaf final {};", "特殊含义标识符"],
    ["override", "放在派生类虚函数声明末尾，请编译器检查它确实覆盖了基类方法。", "struct Base { virtual int id() const = 0; };\nstruct Node : Base { int id() const override { return 1; } };", "特殊含义标识符"],
  ];

  const cppOperators = [
    ["and", "逻辑与 &&", "bool ready = valid and found;"],
    ["and_eq", "按位与赋值 &=", "mask and_eq 7u;"],
    ["bitand", "按位与 &", "unsigned low = value bitand 7u;"],
    ["bitor", "按位或 |", "unsigned flags = a bitor b;"],
    ["compl", "按位取反 ~", "unsigned inverted = compl mask;"],
    ["not", "逻辑非 !", "bool missing = not found;"],
    ["not_eq", "不等于 !=", "bool distinct = left not_eq right;"],
    ["or", "逻辑或 ||", "bool stop = empty or done;"],
    ["or_eq", "按位或赋值 |=", "flags or_eq 4u;"],
    ["xor", "按位异或 ^", "unsigned changed = old_mask xor mask;"],
    ["xor_eq", "按位异或赋值 ^=", "mask xor_eq 1u;"],
  ].map(([word, symbol, example]) => [word, "这是" + symbol + " 的替代拼写。注意两侧标识符与单词之间的空格。", example, "运算符替代写法"]);

  const javaOnly = [
    ["abstract", "抽象类可以声明只有签名的抽象方法。方法参数列表后直接输入分号。", "abstract class Shape {\n    abstract int area();\n}"],
    ["assert", "断言在启用时检查条件，条件为假会抛出 AssertionError。冒号后可附一段诊断说明。", "assert count >= 0 : \"negative count\";"],
    ["boolean", "Java 布尔类型拼写为完整的 boolean。比较表达式为它提供真值。", "boolean empty = count == 0;"],
    ["byte", "byte 是 8 位有符号整数。这个初值在它的取值范围内。", "byte level = 12;"],
    ["catch", "接在 try 块后，按异常类型接住解析失败并设置回退值。", "try { value = Integer.parseInt(text); }\ncatch (NumberFormatException e) { value = 0; }"],
    ["class", "声明具名类，并在花括号中写字段。类名首字母使用大写。", "class Counter {\n    int value = 0;\n}"],
    ["const", "Java 17 为这个词保留了拼写。声明不可重新赋值的变量时，使用片段中的 final。", "// const is reserved in Java.\nfinal int limit = 10;", "保留未用"],
    ["enum", "定义一组具名枚举常量。值之间用英文逗号分隔。", "enum Direction { LEFT, RIGHT }"],
    ["extends", "在子类声明中指定父类。此处 Child 从 Parent 继承。", "class Parent {}\nclass Child extends Parent {}"],
    ["final", "final 局部变量完成一次赋值后就不能再次赋值。", "final int limit = 32;"],
    ["finally", "把收尾操作放进 finally。示例会在 try 块正常结束或抛出异常离开时清理列表。", "try { process(items); }\nfinally { items.clear(); }"],
    ["goto", "Java 17 保留这个词。要从内层循环退出到带标签的外层，可用带标签的 break。", "// goto is reserved in Java.\nouter: for (int x : values) {\n    if (x < 0) break outer;\n}", "保留未用"],
    ["implements", "在类声明中列出要实现的接口；这里实现 Runnable 的 run 方法。", "class Job implements Runnable {\n    public void run() {}\n}"],
    ["import", "在源文件开头导入类型，然后便可以使用短名称。包层级用英文句点分隔。", "import java.util.ArrayList;"],
    ["instanceof", "检查对象是否属于指定类型。Java 17 支持同时绑定模式变量 s。", "if (value instanceof String s) {\n    count = s.length();\n}"],
    ["interface", "定义接口及其方法签名。实现类可以按这个约定提供行为。", "interface Sized {\n    int size();\n}"],
    ["native", "声明由本机代码实现的方法。此处没有方法体，声明以分号结尾。", "class Bridge {\n    native int read();\n}"],
    ["new", "调用构造器新建对象。左侧变量类型和右侧构造类型可以对照输入。", "StringBuilder text = new StringBuilder();"],
    ["package", "在源文件开头声明所属包。句点分隔包名层级，末尾写分号。", "package practice.sort;"],
    ["private", "把字段的直接访问限制在声明它的顶层类及其嵌套类型范围内。", "class Counter {\n    private int value;\n}"],
    ["protected", "给成员赋予包内访问和相应的子类访问权限。", "class Base {\n    protected int height;\n}"],
    ["public", "公开方法的访问权限。在类中定义一个返回当前计数的方法。", "public int size() {\n    return count;\n}"],
    ["static", "将成员归属于类。这个辅助方法可以通过类名调用。", "static int twice(int x) {\n    return x + x;\n}"],
    ["strictfp", "旧代码会用 strictfp 标记严格浮点语义。Java 17 已统一采用严格浮点语义，这个修饰词仍可识别。", "strictfp class LegacyMath {}", "历史修饰关键字"],
    ["super", "在子类构造器中调用父类构造器。在 Java 17 中显式调用放在第一条语句。", "class Child extends Parent {\n    Child() { super(); }\n}"],
    ["synchronized", "同一时刻只允许一个线程持有同一把监视器锁。同步块在圆括号内写锁对象。", "synchronized (lock) {\n    count++;\n}"],
    ["this", "用 this 选择当前实例的字段，把同名参数赋给它。注意 this 后面是英文句点。", "void setValue(int value) {\n    this.value = value;\n}"],
    ["throw", "构造并抛出一个异常对象。throw 后接表达式。", "if (count < 0) {\n    throw new IllegalArgumentException();\n}"],
    ["throws", "在方法签名中声明可能抛出的受检异常。注意词尾比 throw 多一个 s。", "void read() throws java.io.IOException {\n    System.in.read();\n}"],
    ["transient", "在默认对象序列化时跳过这个实例字段。常用于可重新计算的缓存。", "class Row implements java.io.Serializable {\n    transient int cachedSize;\n}"],
    ["try", "让文件读取器在离开 try 块时自动关闭。调用位置需要处理或声明 IOException。", "try (var reader = new java.io.StringReader(\"abc\")) {\n    first = reader.read();\n}"],
    ["void", "在类里定义没有返回值的方法。先输入返回类型，再输入方法名。", "void clear() {\n    count = 0;\n}"],
    ["volatile", "共享字段加 volatile 后，其他线程可按内存模型观察到写入。复合操作仍需要额外同步。", "class Worker {\n    volatile boolean running = true;\n}"],
    ["_", "单独的下划线在 Java 17 中是保留词。它仍能作为较长标识符的一部分。", "// _ is reserved in Java 17.\nint first_index = 0;", "保留未用"],
  ];

  const javaContext = [
    ["exports", "在 module-info.java 中导出包，使其他模块能按规则访问包的公开类型。", "module app.core {\n    exports app.api;\n}"],
    ["module", "在模块描述符中声明命名模块及其依赖。", "module app.core {\n    requires java.sql;\n}"],
    ["non-sealed", "重新开放直接子类，允许它继续被继承。non 与 sealed 之间只有一条连字符。", "sealed class Shape permits BaseShape {}\nnon-sealed class BaseShape extends Shape {}"],
    ["open", "在模块名前加 open，允许对该模块中所有包进行深层反射。", "open module app.model {}"],
    ["opens", "在模块描述符中开放指定包，以便框架通过深层反射访问。", "module app.core {\n    opens app.model;\n}"],
    ["permits", "列出密封类允许的直接子类。每个直接子类也要表明继承策略。", "sealed class Shape permits Circle {}\nfinal class Circle extends Shape {}"],
    ["provides", "在模块描述符中把服务接口与实现类对应起来。", "module app.impl {\n    provides app.api.Task with app.impl.Job;\n}"],
    ["record", "记录类的组件写在类名后的圆括号中，编译器会生成相应的访问方法。", "record Point(int x, int y) {}"],
    ["requires", "在 module-info.java 中声明当前模块需要读取的模块。", "module app.db {\n    requires java.sql;\n}"],
    ["sealed", "限制类的直接子类集合。这里使用 permits 指定 Circle。", "sealed class Shape permits Circle {}\nfinal class Circle extends Shape {}"],
    ["to", "在模块描述符中，把某个包仅导出给点名的模块。", "module app.core {\n    exports app.api to app.client;\n}"],
    ["transitive", "把依赖设为可传递。读取 app.db 的模块也可读取此处的 java.sql。", "module app.db {\n    requires transitive java.sql;\n}"],
    ["uses", "在模块描述符里声明本模块会通过 ServiceLoader 使用某个服务。", "module app.client {\n    uses app.api.Task;\n}"],
    ["var", "从局部变量的初始化表达式推导静态类型。此处推导为 String。", "var label = \"sorted\";"],
    ["with", "在 provides 指令中，with 之后填写提供服务的实现类型。", "module app.impl {\n    provides app.api.Task with app.impl.Job;\n}"],
    ["yield", "在 switch 表达式的分支块中交出分支结果。注意箭头由减号和大于号组成。", "int score = switch (level) {\n    case 1 -> { yield 10; }\n    default -> 0;\n};"],
  ].map(row => [...row, "上下文关键字"]);

  const javaLiterals = [
    ["true", "Java 的布尔真值属于字面量。", "boolean sorted = true;", "字面量"],
    ["false", "Java 的布尔假值属于字面量。", "boolean found = false;", "字面量"],
    ["null", "空引用使用 null 字面量，四个字母全为小写。", "String label = null;", "字面量"],
  ];

  const python = [
    ["for", "依次取出可迭代对象中的元素。变量与序列之间写 in，行尾是半角冒号。", "for value in [2, 4, 6]:\n    print(value)"],
    ["if", "条件后加冒号，再缩进四个空格输入分支内容。", "if count > 0:\n    print(count)"],
    ["elif", "跟在 if 分支后检查下一个条件。四个字母连成一个词。", "if value < 0:\n    sign = -1\nelif value > 0:\n    sign = 1"],
    ["else", "当前面的条件都未满足时，执行 else 下的缩进块。", "if a > b:\n    best = a\nelse:\n    best = b"],
    ["while", "在条件仍成立时重复执行缩进块。两个斜杠和等号组成整除赋值。", "while n > 1:\n    n //= 2"],
    ["break", "找到目标后离开当前循环，后面的元素就不会再被访问。", "for value in values:\n    if value == target:\n        break"],
    ["continue", "跳过本轮余下的语句，并开始下一次循环。", "for value in values:\n    if value < 0:\n        continue\n    total += value"],
    ["def", "定义函数，依次写函数名、参数和冒号。函数体保持缩进。", "def square(x):\n    return x * x"],
    ["return", "在函数中结束当前调用，将表达式的值交回调用者。", "def first(items):\n    return items[0]"],
    ["True", "布尔常量的首字母是大写 T。按住对侧 Shift，输入首字母后松开。", "sorted_ok = True"],
    ["False", "布尔常量的首字母是大写 F，其余字母小写。", "found = False"],
    ["None", "使用 None 表示缺失的结果。大写 N 开头，检查时通常用 is None。", "result = None\nif result is None:\n    print('empty')"],
    ["and", "逻辑与会短路。只有列表非空才读取首元素。", "if items and items[0] > 0:\n    print(items[0])"],
    ["as", "在导入时使用别名，本例用 alias m 访问 math 模块。", "import math as m\nroot = m.sqrt(9)"],
    ["assert", "在调试时验证条件，失败时抛出 AssertionError。逗号后可写诊断消息。", "assert count >= 0, 'negative count'"],
    ["async", "使用 async def 声明协程函数。调用它得到协程对象，运行需要等待或调度。", "async def double(value):\n    return value * 2"],
    ["await", "在协程函数内等待可等待对象。这里假定 reader.read 返回可等待对象。", "async def first_byte(reader):\n    return await reader.read(1)"],
    ["class", "用类声明包围方法定义。每进入一层代码块再缩进四格。", "class Counter:\n    def __init__(self):\n        self.value = 0"],
    ["del", "按索引删除列表元素。对非空列表，这里删除第一个元素。", "items = [3, 4]\ndel items[0]"],
    ["except", "跟在 try 块之后，指定要处理的异常类型。", "try:\n    count = int(text)\nexcept ValueError:\n    count = 0"],
    ["finally", "离开 try 语句时执行清理。文件在进入 try 之前已经打开。", "try:\n    line = file.readline()\nfinally:\n    file.close()"],
    ["from", "写出模块名称，再导入需要的名字。", "from math import sqrt\nroot = sqrt(16)"],
    ["global", "在函数内对模块级变量重新赋值前，用 global 声明此名称。", "count = 0\ndef reset():\n    global count\n    count = 0"],
    ["import", "导入模块，随后用英文句点访问它提供的函数。", "import math\narea = math.pi * 4"],
    ["in", "测试元素是否属于容器。前后的空格隔开变量名和操作符。", "if target in values:\n    print(target)"],
    ["is", "检查对象身份。判断 None 时，将 is 与首字母大写的 None 配合输入。", "if result is None:\n    result = []"],
    ["lambda", "创建只有一个表达式的匿名函数。冒号左侧是参数，右侧是返回的值。", "pairs.sort(key=lambda pair: pair[1])"],
    ["nonlocal", "嵌套函数要修改外层函数已有的局部绑定时使用 nonlocal。", "def counter():\n    n = 0\n    def step():\n        nonlocal n\n        n += 1\n        return n\n    return step"],
    ["not", "把表达式的真值取反。空列表的真值为假，所以这个分支会执行。", "items = []\nif not items:\n    print('empty')"],
    ["or", "从左到右取第一个真值对象。这里给空名字提供一个默认文本。", "label = name or 'unknown'"],
    ["pass", "给语法上需要内容的代码块放入一个空操作。", "class Empty:\n    pass"],
    ["raise", "主动抛出异常。异常类型与圆括号中的消息紧邻。", "if count < 0:\n    raise ValueError('negative count')"],
    ["try", "将可能失败的转换写进 try，分支中处理相应异常。", "try:\n    value = int(text)\nexcept ValueError:\n    value = 0"],
    ["with", "通过上下文管理器读取文件，离开代码块时自动关闭。", "with open('data.txt', encoding='utf-8') as file:\n    line = file.readline()"],
    ["yield", "从生成器函数产出一个值并挂起。下一次迭代会接着往下执行。", "def steps():\n    yield 1\n    yield 2"],
    ["match", "在结构化模式匹配语句里检查值，每个 case 分支再缩进一级。", "match code:\n    case 0:\n        print('ok')", "软关键字"],
    ["case", "在 match 内写候选模式，命中后执行该分支里的语句。", "match code:\n    case 1:\n        print('one')", "软关键字"],
    ["_", "模式匹配里的独立下划线是通配模式，可以匹配任意对象且不绑定变量。", "match value:\n    case _:\n        print('matched')", "软关键字"],
    ["type", "Python 3.12 的 type 语句用来创建类型别名。等号右侧写对应的类型表达式。", "type Pair = tuple[int, int]", "软关键字"],
  ];

  const catalogs = {
    c: { version: "C11", extension: "c", rows: [...sharedStatements, ...cAndCpp, ...cOnly] },
    cpp: { version: "C++17", extension: "cpp", rows: [...sharedStatements, ...cAndCpp, ...cppOnly, ...cppOperators] },
    java: { version: "Java 17", extension: "java", rows: [...sharedStatements, ...javaOnly, ...javaContext, ...javaLiterals] },
    python: { version: "Python 3.12", extension: "py", rows: python },
  };

  // Continue the short declarations and expressions with an operation on the
  // same value. Shared spellings can have different meanings in each language.
  const nextUse = (body, text) => ({ body, text });
  const statementUses = {
    if: nextUse("保持同一个 best，遇到更大的备选值就更新。", "if (other > best) {\n    best = other;\n}"),
    while: nextUse("前一段不断折半；这一段每轮加倍，直到重新达到 16 或更大。这里 n 的初值取正整数。", "while (n > 0 && n < 16) {\n    n *= 2;\n}"),
    do: nextUse("上一段先递减再检查。这一段从零开始，先递增，再在 n 达到 3 时结束。", "n = 0;\ndo {\n    n++;\n} while (n < 3);"),
    int: nextUse("把成功和跳过的项分开计数，再用另一个 int 记录总量。", "int skipped = 2;\nint total = count + skipped;"),
    char: nextUse("让第二个字符变量读取第一个的值，再用新的字符字面量更新原变量。", "char previous = grade;\ngrade = 'B';"),
    short: nextUse("声明另一个短整型。参与加法后由 int 保存计算结果。", "short stride = 3;\nint next = offset + stride;"),
    long: nextUse("把一段额外的距离加进长整型，两个字面量都用 L 作后缀。", "long extra = 250L;\nlong total = distance + extra;"),
    float: nextUse("用单精度数表示总量，再乘上原来的比例。", "float total = 8.0f;\nfloat part = total * ratio;"),
    double: nextUse("sum 是两次观测值的和，用原来的均值乘次数即可得到。", "double samples = 2.0;\ndouble sum = mean * samples;")
  };
  const nativeUses = {
    const: nextUse("再声明一个常量，原来的 limit 只参与读取。", "const int first = 0;\nconst int last = limit - 1;"),
    enum: nextUse("用声明过的枚举类型给当前位置命名，并与另一个枚举值比较。", "enum Color current = Green;\nint is_blue = current == Blue;"),
    extern: nextUse("在读取函数中引用外部的 total。链接程序时需要在别处提供其定义。", "int current_total(void) {\n    return total;\n}"),
    signed: nextUse("从带符号的变化量算出反方向的值，注意负号紧贴操作数。", "signed int reverse = -delta;\nint balance = delta + reverse;")
  };
  const followups = {
    c: {
      ...statementUses, ...nativeUses,
      auto: nextUse("在同一局部作用域内声明自动变量 step，再用它更新 count。", "auto int step = 2;\ncount += step;"),
      _Bool: nextUse("把前一项取反，再用两个布尔值组成条件。", "_Bool has_items = !empty;\n_Bool one = has_items && count == 1;")
    },
    cpp: {
      ...statementUses, ...nativeUses,
      asm: nextUse("空字符串是这个 asm 声明的模板。用注释说明它没有写入任何指令。", '// This asm declaration has an empty template.'),
      auto: nextUse("从右侧表达式推导 next 的类型，再把它赋给 index。", "auto next = index + 1;\nindex = next;"),
      bool: nextUse("对原来用 bool 表示的 empty 取反，再检查元素数是否刚好等于一。", "bool has_items = !empty;\nbool single = has_items && count == 1;"),
      false: nextUse("用 false 初始化另一个标记。发现匹配项时再改变状态。", "bool done = false;\nif (found) done = true;"),
      true: nextUse("发现逆序时将 sorted 改为 false，保留初始值 true 的含义。", "if (left > right) {\n    sorted = false;\n}"),
      new: nextUse("数组形式的 new 需要搭配 delete[]。方括号写在 delete 与指针之间。", "int* pair = new int[2]{};\ndelete[] pair;"),
      nullptr: nextUse("让另一个指针保存 head，并和 nullptr 比较。", "int* tail = head;\nbool empty = tail == nullptr;"),
      throw: nextUse("在另一个分支里检查负数，把保留出错值的异常对象交给调用者。", "if (count < 0) {\n    throw count;\n}"),
      using: nextUse("在新的声明中使用类型别名，为起始位置和下一位置取名。", "Index first = 0;\nIndex next = first + 1;"),
      final: nextUse("final 阻止继承；仍可以照常创建、复制具体类型的对象。", "Leaf first{};\nLeaf copy = first;"),
      and: nextUse("对 ready 再追加一个条件，操作数两侧留空格。", "bool usable = ready and count > 0;"),
      and_eq: nextUse("再保留最低一位，并用同样的替代拼写更新结果。", "unsigned low = mask;\nlow and_eq 1u;"),
      bitor: nextUse("和第三组标志作按位或，使其中的位也进入结果。", "unsigned merged = flags bitor 4u;"),
      compl: nextUse("对各位再取反一次，结果回到原来的无符号值。", "unsigned restored = compl inverted;"),
      not: nextUse("对 missing 再取反，把结果保存在表示存在性的名字中。", "bool present = not missing;"),
      or: nextUse("把另外一个结束条件并入 stop，操作数之间写英文小写 or。", "bool finished = stop or count == 0;"),
      or_eq: nextUse("按位或赋值会保留原有的标志位。继续把另一位设为 1。", "unsigned active = flags;\nactive or_eq 8u;"),
      xor: nextUse("用相同的掩码再异或一次，结果等于 old_mask。", "unsigned restored = changed xor mask;"),
      xor_eq: nextUse("保存翻转一次的结果，再用同一掩码翻转以恢复原位。", "unsigned flipped = mask;\nmask xor_eq 1u;")
    },
    java: {
      ...statementUses,
      byte: nextUse("把 level 提升到 int 参与加法，保留原来的 byte 值。", "byte step = 3;\nint nextLevel = level + step;"),
      enum: nextUse("以一个类字段记录初始方向，用带类型名的枚举常量初始化。", "Direction direction = Direction.LEFT;"),
      final: nextUse("使用已确定的上界推导最后一个下标，两个变量都只初始化一次。", "final int first = 0;\nfinal int last = limit - 1;"),
      new: nextUse("向刚创建的构建器追加文本，再提取 String 结果。", "text.append(\"ready\");\nString label = text.toString();"),
      void: nextUse("给类再加一个原地更新方法。这两个 void 方法都只更新字段。", "void add(int amount) {\n    count += amount;\n}"),
      _: nextUse("把下划线放在完整的标识符内部，再读取前一个下标。", "int next_index = first_index + 1;"),
      open: nextUse("在 module-info.java 的注释里写明 open 对模块中各包的作用。", "// All packages in app.model are open for reflection."),
      var: nextUse("再从 String 变量和方法调用推导局部变量的类型。", "var copy = label;\nvar length = copy.length();"),
      true: nextUse("出现逆序时把原来的标记改为 false，回顾两个布尔字面量。", "if (left > right) {\n    sorted = false;\n}"),
      false: nextUse("用 false 初始化另一个标记，在找到了目标时改写它。", "boolean done = false;\nif (found) done = true;"),
      null: nextUse("先比较是否为 null，再给缺少内容的标签填入默认字符串。", "if (label == null) {\n    label = \"unknown\";\n}")
    },
    python: {
      for: nextUse("这次把值加入 total。缩进的赋值语句会为每个元素执行一次。", "total = 0\nfor value in [2, 4, 6]:\n    total += value"),
      if: nextUse("再处理零值。注意比较运算符是两个等号，行末留半角冒号。", "if count == 0:\n    print('empty')"),
      while: nextUse("折半结束后，从正数重新加倍到 16。链式比较保证 n 为正。", "while 0 < n < 16:\n    n *= 2"),
      def: nextUse("在另一个函数中调用 square，两份平方值相加。", "def squared_sum(a, b):\n    return square(a) + square(b)"),
      True: nextUse("在逆序时把初始标记改为 False，两个布尔字面量首字母均大写。", "if left > right:\n    sorted_ok = False"),
      False: nextUse("检测目标值时把布尔标记从 False 改为 True。", "if target in values:\n    found = True"),
      as: nextUse("再给导入的函数取一个局部别名。用这个别名向下取整。", "from math import floor as lower\nwhole = lower(root)"),
      del: nextUse("删除后还剩元素 4。先读取它，再用切片一次清空列表。", "last = items[0]\ndel items[:]"),
      in: nextUse("把成员测试的真假值单独保存，随后再判断。", "present = target in values\nif present:\n    print('found')"),
      is: nextUse("经过缺省处理后再次检查对象身份，留意 is not 中间的空格。", "available = result is not None"),
      or: nextUse("为另一个可能为空的值选择 label 作为后备文本。", "caption = title or label\nprint(caption)"),
      pass: nextUse("定义一个暂时没有实现的函数，函数体同样可用 pass 占位。", "def on_empty():\n    pass"),
      _: nextUse("把同样的通配模式用在两项组成的序列中，只取第一项。", "match value:\n    case [first, _]:\n        print(first)"),
      type: nextUse("在类型标注中使用新建的 Pair 别名，并填入两个整数。", "point: Pair = (3, 4)\nx, y = point")
    }
  };

  function metadata(catalog, row) {
    const [word, note, , category = "关键字"] = row;
    return {
      id: "kw-" + word,
      title: word,
      category,
      description: catalog.version + " · " + category + " · " + note,
    };
  }

  function list(language) {
    const catalog = Object.hasOwn(catalogs, language) ? catalogs[language] : null;
    return catalog ? catalog.rows.map(row => metadata(catalog, row)) : [];
  }

  function getLesson(language, id) {
    const catalog = Object.hasOwn(catalogs, language) ? catalogs[language] : null;
    if (!catalog || typeof id !== "string" || !id.startsWith("kw-")) return null;
    const row = catalog.rows.find(([word]) => word === id.slice(3));
    if (!row) return null;

    const [word, note, example] = row;
    const letters = Array.from(word);
    const source = [letters.join(" "), [word, word, word].join(" "), example].join("\n");
    const extra = followups[language][word];
    const lastLine = 2 + example.split("\n").length;
    const lesson = {
      ...metadata(catalog, row),
      kind: "keys",
      firstCodeLine: 3,
      filename: word + "." + catalog.extension,
      code: source,
      steps: [
        { from: 1, to: 1, title: "逐键定位", body: letters.length === 1
          ? "看键位提示，用对应手指输入 " + word + "，然后按 Enter 换行。"
          : "用键位图定位 " + word + " 的各字符。每输入一个字符，用拇指敲空格分隔；词尾直接换行。" },
        { from: 2, to: 2, title: "连贯拼写", body: "完整拼写 " + word + " 三次，用一个半角空格分隔每次输入。保持均匀节奏。" },
        { from: 3, to: lastLine, title: row[3] === "保留未用" ? "辨识保留拼写" : "输入代码片段", body: note },
      ],
    };
    if (extra) {
      lesson.legacyText = source;
      lesson.code += "\n" + extra.text;
      lesson.steps.push({ from: lastLine + 1, to: lastLine + extra.text.split("\n").length,
        title: "继续应用", body: extra.body });
    }
    return lesson;
  }

  window.TypeKeywords = { list, getLesson };
})();
