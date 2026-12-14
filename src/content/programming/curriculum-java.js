window.TypeProgrammingCourses.curricula.java = [
  {
    id:"program-frames", title:"程序入口与控制台读写",
    description:"从 main 和标准输出开始，读取一行订单，把金额和编号按格式打印出来。",
    lessons:[
      "program-entry",
      "program-read-pair",
      {
        id:"java-scanner", title:"读取数量和下一行的备注", previewAt:"nextLine",
        source:String.raw`Scanner in = new Scanner(System.in);
int count = in.nextInt();
in.nextLine();
String note = in.nextLine();
System.out.println(count + ": " + note);`
      },
      {
        id:"java-print", title:"对齐编号和金额", previewAt:"printf",
        source:String.raw`int id = 7;
double total = 18.5;
System.out.printf("ID %04d%n", id);
System.out.printf("Total %.2f%n", total);`
      },
      {
        id:"java-console", title:"用缓冲流读取一行", previewAt:"BufferedReader",
        source:String.raw`var input = new InputStreamReader(System.in);
var reader = new BufferedReader(input);
String line = reader.readLine();
if (line != null) System.out.println(line.strip());`
      }
    ]
  },
  {
    id:"values", title:"基本类型、运算与金额",
    description:"练习整数和浮点数转换、拆箱，以及金额的精度处理。",
    lessons:[
      "variables",
      "integer-math",
      {
        id:"java-duration", title:"把分钟换算成毫秒", previewAt:"60_000L",
        source:String.raw`final long minuteMillis = 60_000L;
int minutes = 45;
long elapsed = minutes * minuteMillis;
System.out.println(elapsed);`
      },
      {
        id:"java-percent", title:"求平均分并保留一位小数", previewAt:"(double)",
        source:String.raw`int total = 257;
int count = 3;
double mean = (double) total / count;
System.out.printf("%.1f%n", mean);`
      },
      {
        id:"java-boxing", title:"处理可能为空的整数", previewAt:"intValue",
        source:String.raw`Integer saved = Integer.valueOf("42");
int value = saved == null ? 0 : saved.intValue();
String text = Integer.toString(value);
System.out.println(text);`
      },
      {
        id:"java-money", title:"用 BigDecimal 算折后金额", previewAt:"multiply",
        source:String.raw`BigDecimal price = new BigDecimal("19.90");
BigDecimal rate = new BigDecimal("0.85");
BigDecimal amount = price.multiply(rate);
amount = amount.setScale(2, RoundingMode.HALF_UP);
System.out.println(amount.toPlainString());`
      }
    ]
  },
  {
    id:"flow", title:"控制流与方法",
    description:"用分支和循环处理多组数据，再把计算提取成可复用的方法。",
    lessons:[
      "if-else",
      {
        id:"java-switch", title:"用 switch 表达式翻译状态码", previewAt:"switch",
        source:String.raw`int status = 404;
String text = switch (status) {
    case 200 -> "OK";
    case 404 -> "Not found";
    default -> "Unknown";
};`
      },
      "for-count",
      "while-digits",
      {
        id:"java-skip", title:"跳过负数再累计", previewAt:"continue",
        source:String.raw`int[] amounts = {6, -1, 9};
int total = 0;
for (int amount : amounts) {
    if (amount < 0) continue;
    total += amount;
}`
      },
      "function-square",
      "program-helper",
      {
        id:"java-varargs", title:"用可变参数累加费用", previewAt:"int...",
        source:String.raw`static int sum(int... costs) {
    int total = 0;
    for (int cost : costs) total += cost;
    return total;
}`
      },
      "program-read-eof",
      "program-cases"
    ]
  },
  {
    id:"sequences", title:"数组与字符串",
    description:"从数组遍历练到文本清洗、内容比较和构建多行输出。",
    lessons:[
      "array-index",
      "array-update",
      "array-sum",
      {
        id:"java-matrix", title:"累计二维表格的每一行", previewAt:"int[] row",
        source:String.raw`int[][] table = {{3, 5}, {7, 9}};
for (int[] row : table) {
    int sum = 0;
    for (int value : row) sum += value;
    System.out.println(sum);
}`
      },
      "string-basics",
      "word-length",
      "count-letter",
      "substring",
      {
        id:"java-compare", title:"清理命令并忽略大小写", previewAt:"equalsIgnoreCase",
        source:String.raw`String input = " Quit ";
String command = input.strip();
if ("quit".equalsIgnoreCase(command)) {
    System.out.println("Bye");
}`
      },
      {
        id:"java-split", title:"拆分标签并保留末尾空字段", previewAt:"split",
        source:String.raw`String row = "Lin,82,";
String[] fields = row.split(",", -1);
String name = fields[0].strip();
int score = Integer.parseInt(fields[1]);
boolean missing = fields[2].isBlank();`
      },
      {
        id:"java-builder", title:"用 StringBuilder 拼接路径", previewAt:"append",
        source:String.raw`StringBuilder path = new StringBuilder();
path.append("reports");
path.append('/').append(2026);
path.append("/summary.csv");
String file = path.toString();`
      }
    ]
  },
  {
    id:"java-objects", title:"对象、类与封装",
    description:"从构造方法写起，用实例方法维护状态，再练习记录类和枚举。",
    lessons:[
      {
        id:"java-constructor", title:"把参数保存到实例字段", previewAt:"this.name",
        source:String.raw`class User {
    private final String name;
    User(String name) {
        this.name = name;
    }
}`
      },
      {
        id:"java-balance", title:"更新余额并返回新值", previewAt:"balance +=",
        source:String.raw`class Wallet {
    private int balance;
    int deposit(int cents) {
        if (cents <= 0) return balance;
        balance += cents;
        return balance;
    }
}`
      },
      {
        id:"java-factory", title:"用静态方法创建默认配置", previewAt:"static Options",
        source:String.raw`record Options(int limit, boolean verbose) {
    static Options defaults() {
        int limit = 20;
        return new Options(limit, false);
    }
}`
      },
      {
        id:"java-record", title:"读取订单记录的组件", previewAt:"record",
        source:String.raw`record Order(String sku, int units) {}
Order order = new Order("A17", 3);
String sku = order.sku();
int units = order.units();
System.out.println(sku + " x " + units);`
      },
      {
        id:"java-enum", title:"用枚举表示配送状态", previewAt:"enum",
        source:String.raw`enum State { NEW, PAID, SENT }
State state = State.NEW;
if (state == State.NEW) state = State.PAID;
String label = state.name();`
      }
    ]
  },
  {
    id:"java-interfaces", title:"继承、接口与 Lambda",
    description:"用接口约定行为，覆盖父类方法，再把筛选和转换规则写成函数。",
    lessons:[
      {
        id:"java-override", title:"覆盖父类的显示名称", previewAt:"extends",
        source:String.raw`class Item {
    String label() { return "Item"; }
}
class Book extends Item {
    @Override
    String label() { return "Book"; }
}`
      },
      {
        id:"java-interface", title:"实现配送计费接口", previewAt:"implements",
        source:String.raw`interface Shipping {
    int cost(int grams);
}
class Standard implements Shipping {
    public int cost(int grams) {
        return grams <= 500 ? 6 : 9;
    }
}`
      },
      {
        id:"java-predicate", title:"把有效分数写成判断条件", previewAt:"Predicate",
        source:String.raw`Predicate<Integer> valid = n -> n >= 0 && n <= 100;
int score = 92;
if (valid.test(score)) {
    System.out.println("Accepted");
}`
      },
      {
        id:"java-reference", title:"用方法引用转换文本", previewAt:"::parseInt",
        source:String.raw`Function<String, Integer> parse = Integer::parseInt;
String raw = " 120 ";
int seconds = parse.apply(raw.strip());
System.out.println(seconds);`
      },
      {
        id:"java-compareby", title:"按分数倒序，同分按姓名", previewAt:"comparingInt",
        source:String.raw`record Player(String name, int score) {}
Comparator<Player> order = Comparator
    .comparingInt(Player::score)
    .reversed()
    .thenComparing(Player::name);`
      }
    ]
  },
  {
    id:"java-errors", title:"异常、断言与资源",
    description:"从数字格式错误练到主动抛出异常、保留原始原因和自动关闭文件。",
    lessons:[
      {
        id:"java-parse", title:"给错误输入设置回退值", previewAt:"catch",
        source:String.raw`int port;
try {
    port = Integer.parseInt("8080");
} catch (NumberFormatException e) {
    port = 80;
}`
      },
      {
        id:"java-throw", title:"拒绝越界的页码", previewAt:"throw new",
        source:String.raw`static int pageIndex(int page) {
    if (page < 1) {
        throw new IllegalArgumentException("Invalid page");
    }
    return page - 1;
}`
      },
      {
        id:"java-wrap", title:"保留读取失败的原因", previewAt:"UncheckedIOException",
        source:String.raw`static String load(Path file) {
    try {
        return Files.readString(file);
    } catch (IOException e) {
        throw new UncheckedIOException("Load failed", e);
    }
}`
      },
      {
        id:"java-close", title:"自动关闭读取器", previewAt:"try (",
        source:String.raw`static String firstLine(Path file) throws IOException {
    try (var reader = Files.newBufferedReader(file)) {
        String line = reader.readLine();
        return line == null ? "" : line;
    }
}`
      },
      {
        id:"java-assertion", title:"断言拆分后的时分范围", previewAt:"assert",
        source:String.raw`int total = 125;
int hours = total / 60;
int minutes = total % 60;
assert minutes >= 0 && minutes < 60;
assert hours * 60 + minutes == total;`
      }
    ]
  },
  {
    id:"toolbox", title:"泛型、集合与数组工具",
    description:"从编号遍历练到列表、集合、映射、队列和泛型方法。",
    lessons:[
      "tool-positions",
      "tool-read-fields",
      "tool-copy",
      {
        id:"java-generic", title:"取出非空列表的首项", previewAt:"<T>",
        source:String.raw`static <T> T first(List<T> items) {
    if (items.isEmpty()) {
        throw new NoSuchElementException();
    }
    return items.get(0);
}`
      },
      {
        id:"java-list", title:"增删候选名单", previewAt:"ArrayList",
        source:String.raw`List<String> names = new ArrayList<>();
names.add("Lin");
names.add(0, "Jo");
names.remove("Lin");
names.sort(String::compareTo);`
      },
      {
        id:"java-set", title:"保留首次出现的编号", previewAt:"LinkedHashSet",
        source:String.raw`Set<Integer> seen = new LinkedHashSet<>();
for (int id : List.of(3, 1, 3)) {
    if (!seen.add(id)) continue;
    System.out.println(id);
}`
      },
      {
        id:"java-map", title:"用 merge 统计词频", previewAt:"merge",
        source:String.raw`Map<String, Integer> counts = new HashMap<>();
for (String word : List.of("tea", "tea", "milk")) {
    counts.merge(word, 1, Integer::sum);
}
int total = counts.getOrDefault("tea", 0);`
      },
      {
        id:"java-entries", title:"遍历键值对生成库存清单", previewAt:"entrySet",
        source:String.raw`Map<String, Integer> stock = Map.of("pen", 3, "ink", 5);
for (var entry : stock.entrySet()) {
    String key = entry.getKey();
    int units = entry.getValue();
    System.out.printf("%s: %d%n", key, units);
}`
      },
      {
        id:"java-deque", title:"按到达顺序处理任务", previewAt:"ArrayDeque",
        source:String.raw`Deque<String> jobs = new ArrayDeque<>();
jobs.addLast("read");
jobs.addLast("write");
while (!jobs.isEmpty()) {
    String next = jobs.removeFirst();
    System.out.println(next);
}`
      },
      {
        id:"java-heap", title:"优先取出最短任务", previewAt:"PriorityQueue",
        source:String.raw`Queue<Integer> times = new PriorityQueue<>();
times.offer(15);
times.offer(8);
Integer shortest = times.poll();`
      },
      {
        id:"java-arrays", title:"排序后用二分查找编号", previewAt:"binarySearch",
        source:String.raw`int[] ids = {8, 5, 2};
Arrays.sort(ids);
int index = Arrays.binarySearch(ids, 5);
if (index >= 0) System.out.println(index);`
      }
    ]
  },
  {
    id:"java-streams", title:"Stream 与文件处理",
    description:"清理、筛选、分组和汇总集合中的数据，再把结果写到文件中。",
    lessons:[
      {
        id:"java-stream", title:"去掉空标签再去重", previewAt:"filter",
        source:String.raw`List<String> tags = List.of(" red", "", "red");
var clean = tags.stream()
    .map(String::strip)
    .filter(s -> !s.isEmpty())
    .distinct()
    .toList();`
      },
      {
        id:"java-group", title:"按首字母分组", previewAt:"groupingBy",
        source:String.raw`var words = List.of("tea", "toast", "milk");
var groups = words.stream()
    .collect(Collectors.groupingBy(s -> s.charAt(0)));
System.out.println(groups.get('t'));`
      },
      {
        id:"java-sum", title:"汇总非负金额", previewAt:"mapToInt",
        source:String.raw`var amounts = List.of(10, -1, 35);
int total = amounts.stream()
    .filter(n -> n >= 0)
    .mapToInt(Integer::intValue)
    .sum();`
      },
      {
        id:"java-optional", title:"查找第一个匹配项", previewAt:"findFirst",
        source:String.raw`var names = List.of("Lin", "Mo");
String result = names.stream()
    .filter(name -> name.startsWith("M"))
    .findFirst()
    .orElse("Unknown");`
      },
      {
        id:"java-write", title:"创建目录并保存文本", previewAt:"writeString",
        source:String.raw`Path dir = Path.of("reports");
Files.createDirectories(dir);
Path file = dir.resolve("daily.txt");
Files.writeString(file, "Done\n");`
      }
    ]
  },
  "algorithms",
  "naming",
  "development",
  {
    id:"java-report", title:"综合练习 · 订单汇总",
    assemble([order, tally, print], indent) {
      return "import java.nio.file.*;\nimport java.util.*;\nimport java.io.IOException;\n\n" +
        "public class Main {\n" + indent(order, 4) +
        "\n\n    public static void main(String[] args) throws IOException {\n" +
        indent(tally + "\n" + print, 8) + "\n    }\n}";
    },
    description:"orders.txt 每行写商品编号和整数数量，如 A17 3。合并同款商品，按编号输出到 summary.txt。",
    lessons:[
      {
        id:"java-report-parse", title:"把一行文本转换为订单", previewAt:"record",
        source:String.raw`record Order(String sku, int units) {
    static Order parse(String line) {
        String[] parts = line.strip().split("\\s+");
        int units = Integer.parseInt(parts[1]);
        return new Order(parts[0], units);
    }
}`
      },
      {
        id:"java-report-tally", title:"按商品编号合并正数订单", previewAt:"merge",
        source:String.raw`Map<String, Integer> totals = new TreeMap<>();
for (String line : Files.readAllLines(Path.of("orders.txt"))) {
    if (line.isBlank()) continue;
    Order order = Order.parse(line);
    if (order.units() <= 0) continue;
    totals.merge(order.sku(), order.units(), Integer::sum);
}`
      },
      {
        id:"java-report-print", title:"对齐字段并保存清单", previewAt:"formatted",
        source:String.raw`List<String> report = new ArrayList<>();
totals.forEach((sku, count) -> {
    String row = "%-12s %5d".formatted(sku, count);
    report.add(row);
});
Files.write(Path.of("summary.txt"), report);`
      }
    ]
  }
];
