window.TypeProgrammingCourses.curricula.python = [
  {
    id:"program-frames", title:"运行脚本与输入输出",
    description:"从输入昵称、数量和单价开始，练习格式化字符串与对齐输出。",
    lessons:[
      "program-entry",
      "program-read-pair",
      {
        id:"python-name", title:"读取昵称并设置默认值", previewAt:"input",
        source:String.raw`raw = input("Name: ")
name = raw.strip()
name = name or "Guest"
print(f"Hello, {name}!")`
      },
      {
        id:"python-bill", title:"按购买数量计算金额", previewAt:":.2f",
        source:String.raw`price = 3.75
units = int(input("Count: "))
total = price * units
print(f"Total: {total:.2f}")`
      },
      {
        id:"python-align", title:"对齐名称和库存数量", previewAt:":<",
        source:String.raw`name = "Notebook"
stock = 12
print(f"{'Item':<16}{'Stock':>6}")
print(f"{name:<16}{stock:>6}")`
      }
    ]
  },
  {
    id:"values", title:"变量、数字与文本",
    description:"练习拆包、数值换算、清理空白和移除文件名后缀。",
    lessons:[
      "variables",
      "integer-math",
      {
        id:"python-clock", title:"把秒数拆成时分秒", previewAt:"divmod",
        source:String.raw`seconds = 3725
minutes, second = divmod(seconds, 60)
hour, minute = divmod(minutes, 60)
print(f"{hour:02}:{minute:02}:{second:02}")`
      },
      {
        id:"python-rate", title:"计算完成率", previewAt:":.1%",
        source:String.raw`done = 17
total = 24
ratio = done / total if total else 0
print(f"Progress: {ratio:.1%}")`
      },
      {
        id:"python-clean", title:"用标题生成文件名", previewAt:"replace",
        source:String.raw`title = "  Daily Notes  "
title = title.strip().lower()
slug = title.replace(" ", "-")
filename = f"{slug}.txt"`
      },
      {
        id:"python-prefix", title:"去掉路径前缀和后缀", previewAt:"removeprefix",
        source:String.raw`path = "logs/Monday.txt"
file = path.removeprefix("logs/")
day = file.removesuffix(".txt")
print(day.casefold())`
      }
    ]
  },
  {
    id:"sequences", title:"列表、切片与遍历",
    description:"从按下标取值开始，练习增删、切片、推导式和元组拆包。",
    lessons:[
      "array-index",
      "array-update",
      "array-sum",
      {
        id:"python-tasks", title:"维护待办清单", previewAt:"append",
        source:String.raw`tasks = ["read", "send"]
tasks.insert(1, "edit")
tasks.append("archive")
last = tasks.pop()
tasks.remove("send")`
      },
      {
        id:"python-slice", title:"取最近三天并按时间倒序", previewAt:"[-3:",
        source:String.raw`totals = [8, 12, 7, 15, 9]
recent = totals[-3:]
newest_first = recent[::-1]
print(newest_first)`
      },
      {
        id:"python-ticks", title:"用推导式生成刻度", previewAt:"for i in",
        source:String.raw`ticks = [i * 5 for i in range(7)]
labels = [str(n) for n in ticks]
axis = " | ".join(labels)
print(axis)`
      },
      {
        id:"python-tuple", title:"拆出首项、末项和中间项", previewAt:"*middle",
        source:String.raw`route = ("A", "B", "C", "D")
start, *middle, end = route
stops = len(middle)
print(f"{start} to {end}: {stops} stops")`
      },
      "string-basics",
      "word-length",
      "count-letter",
      "substring",
      {
        id:"python-partition", title:"从配置行提取键和值", previewAt:"partition",
        source:String.raw`line = "theme = dark"
key, sep, value = line.partition("=")
if sep:
    print(key.strip(), value.strip())`
      }
    ]
  },
  {
    id:"flow", title:"条件判断与循环",
    description:"检查输入、去掉空标签，再按结束标记或文件末尾处理多行数据。",
    lessons:[
      "if-else",
      {
        id:"python-range", title:"用连续比较验证分数", previewAt:"0 <=",
        source:String.raw`score = int(input())
if 0 <= score <= 100:
    print("Valid")
else:
    print("Out of range")`
      },
      {
        id:"python-filter", title:"排除空白项和重复标签", previewAt:"not in",
        source:String.raw`labels = ["red", "", "blue", "red"]
result = []
for tag in labels:
    if tag and tag not in result:
        result.append(tag)`
      },
      "for-count",
      "while-digits",
      {
        id:"python-sentinel", title:"读到空行时结束", previewAt:"break",
        source:String.raw`lines = []
while True:
    text = input().strip()
    if not text:
        break
    lines.append(text)`
      },
      "program-read-eof"
    ]
  },
  {
    id:"python-mappings", title:"字典与集合",
    description:"用字典保存用户信息、计数和分组，再用集合核对名单。",
    lessons:[
      {
        id:"python-profile", title:"读取默认值并更新字段", previewAt:".get(",
        source:String.raw`user = {"name": "Lin"}
city = user.get("city", "Unknown")
user["active"] = True
user.update(city=city, visits=1)
print(user["name"])`
      },
      {
        id:"python-count", title:"逐词累加出现次数", previewAt:".get(",
        source:String.raw`words = "tea milk tea".split()
counts = {}
for word in words:
    counts[word] = counts.get(word, 0) + 1
print(counts)`
      },
      {
        id:"python-items", title:"遍历库存筛选缺货项", previewAt:".items()",
        source:String.raw`stock = {"pen": 0, "ink": 3}
missing = []
for name, units in stock.items():
    if units == 0:
        missing.append(name)`
      },
      {
        id:"python-group", title:"按城市给名单分组", previewAt:"setdefault",
        source:String.raw`data = [("Lin", "Xi'an"), ("Mo", "Xi'an")]
cities = {}
for name, city in data:
    cities.setdefault(city, []).append(name)`
      },
      {
        id:"python-invert", title:"用推导式建立反向索引", previewAt:"for k, v",
        source:String.raw`codes = {"open": 1, "close": 2}
names = {v: k for k, v in codes.items()}
code = 2
print(names.get(code, "unknown"))`
      },
      {
        id:"python-sets", title:"用交集和差集核对签到名单", previewAt:" - ",
        source:String.raw`invited = {"Lin", "Mo", "Li"}
arrived = {"Mo", "Lee"}
present = invited & arrived
absent = invited - arrived
guests = arrived - invited`
      }
    ]
  },
  {
    id:"functions", title:"函数、参数与模块",
    description:"从返回值和默认参数练到可变参数、生成器和标准库模块。",
    lessons:[
      "function-square",
      "program-helper",
      {
        id:"python-defaults", title:"给问候语设置默认参数",
        source:String.raw`def welcome(name, prefix="Hi"):
    return f"{prefix}, {name}!"
print(welcome("Lin"))
print(welcome("Mo", prefix="Hello"))`
      },
      {
        id:"python-args", title:"把多个路径片段拼成一行", previewAt:"*parts",
        source:String.raw`def join_parts(*parts, sep="/"):
    clean = [part.strip("/") for part in parts]
    return sep.join(clean)
path = join_parts("logs", "daily", "run.txt")`
      },
      {
        id:"python-kwargs", title:"用关键字参数覆盖配置", previewAt:"**options",
        source:String.raw`def settings(**options):
    config = {"limit": 20, "debug": False}
    config.update(options)
    return config
current = settings(limit=50)`
      },
      {
        id:"python-yield", title:"按固定长度取出一批数据", previewAt:"yield",
        source:String.raw`def chunks(items, size):
    if size <= 0:
        raise ValueError("size must be positive")
    for start in range(0, len(items), size):
        yield items[start:start + size]`
      },
      {
        id:"python-date", title:"计算下一次复习日期", previewAt:"timedelta",
        source:String.raw`from datetime import date, timedelta
today = date.today()
review = today + timedelta(days=3)
print(review.isoformat())`
      },
      "program-cases"
    ]
  },
  {
    id:"python-classes", title:"类、实例与继承",
    description:"把计数、购物车和任务状态写成对象，练习初始化、实例方法和继承。",
    lessons:[
      {
        id:"python-counter", title:"定义计数器的初值和更新方法", previewAt:"__init__",
        source:String.raw`class Counter:
    def __init__(self):
        self.value = 0
    def increment(self):
        self.value += 1`
      },
      {
        id:"python-cart", title:"为每个购物车创建独立列表", previewAt:"self.items",
        source:String.raw`class Cart:
    def __init__(self):
        self.items = []
    def add(self, name):
        self.items.append(name)`
      },
      {
        id:"python-property", title:"用属性计算购物车总价", previewAt:"@property",
        source:String.raw`class Cart:
    def __init__(self, prices):
        self.prices = prices
    @property
    def total(self):
        return sum(self.prices)`
      },
      {
        id:"python-inherit", title:"在父类结果后追加后缀", previewAt:"super()",
        source:String.raw`class Label:
    def text(self) -> str:
        return "Draft"
class Preview(Label):
    def text(self, suffix=" (preview)") -> str:
        return super().text() + suffix`
      },
      {
        id:"python-dataclass", title:"用数据类表示一条任务", previewAt:"@dataclass",
        source:String.raw`from dataclasses import dataclass
@dataclass
class Task:
    title: str
    done: bool = False`
      }
    ]
  },
  {
    id:"toolbox", title:"迭代工具与标准库",
    description:"用 enumerate 和 zip 配对数据，再用计数器、排序键和双端队列处理记录。",
    lessons:[
      "tool-positions",
      "tool-read-fields",
      "tool-copy",
      {
        id:"python-zip", title:"把姓名和分数按位置配对", previewAt:"zip(",
        source:String.raw`names = ["Lin", "Mo"]
scores = [82, 91]
for name, score in zip(names, scores, strict=True):
    print(f"{name}: {score}")`
      },
      {
        id:"python-sorted", title:"按分数降序，同分按姓名", previewAt:"lambda",
        source:String.raw`rows = [("Lin", 82), ("Mo", 91)]
ranked = sorted(rows, key=lambda row: (-row[1], row[0]))
for rank, (name, score) in enumerate(ranked, 1):
    print(rank, name, score)`
      },
      {
        id:"python-frequent", title:"用 Counter 找出高频标签", previewAt:"most_common",
        source:String.raw`from collections import Counter
words = "tea coffee tea milk coffee tea".split()
counts = Counter(words)
for word, n in counts.most_common(2):
    print(word, n)`
      },
      {
        id:"python-deque", title:"保留最近三次输入", previewAt:"deque(",
        source:String.raw`from collections import deque
recent = deque(maxlen=3)
for key in "abcd":
    recent.append(key)
print(list(recent))`
      },
      {
        id:"python-any", title:"检查必填字段和异常值", previewAt:"all(",
        source:String.raw`row = {"name": "Lin", "age": "18"}
required = ("name", "age")
complete = all(row.get(k) for k in required)
empty = any(not value for value in row.values())`
      }
    ]
  },
  {
    id:"files", title:"文件、异常与数据格式",
    description:"从逐行读取练到捕获异常，处理配置文件、CSV 表格和 JSON 数据。",
    lessons:[
      {
        id:"python-read", title:"逐行读取并跳过空行", previewAt:"with open",
        source:String.raw`with open("notes.txt", encoding="utf-8") as file:
    for line in file:
        text = line.strip()
        if text:
            print(text)`
      },
      {
        id:"python-path", title:"用 pathlib 创建输出目录", previewAt:"mkdir",
        source:String.raw`from pathlib import Path
folder = Path("reports") / "daily"
folder.mkdir(parents=True, exist_ok=True)
file = folder / "summary.txt"
file.write_text("Done\n", encoding="utf-8")`
      },
      {
        id:"python-except", title:"处理无法转成整数的输入", previewAt:"except",
        source:String.raw`def parse_count(text):
    try:
        return int(text)
    except ValueError:
        return None`
      },
      {
        id:"python-config", title:"配置缺失时使用默认值", previewAt:"FileNotFoundError",
        source:String.raw`from pathlib import Path
path = Path("theme.txt")
try:
    theme = path.read_text(encoding="utf-8").strip()
except FileNotFoundError:
    theme = "dark"`
      },
      {
        id:"python-csv", title:"按表头读取 CSV 文件", previewAt:"DictReader",
        source:String.raw`import csv
with open("scores.csv", newline="", encoding="utf-8") as file:
    rows = csv.DictReader(file)
    for row in rows:
        print(row["name"], row["score"])`
      },
      {
        id:"python-json", title:"把配置转成 JSON 再读回来", previewAt:"json.dumps",
        source:String.raw`import json
config = {"theme": "dark", "limit": 20}
text = json.dumps(config, indent=2)
loaded = json.loads(text)
print(loaded["theme"])`
      }
    ]
  },
  {
    id:"python-tests", title:"测试与边界检查",
    description:"把正常输入、空值和预期异常写成可重复执行的检查，最后练习 pytest 参数化。",
    lessons:[
      {
        id:"python-test", title:"检查首尾空格和大小写", previewAt:"assert",
        source:String.raw`def normalize(text):
    return text.strip().lower()
def test_normalize():
    assert normalize(" Tea ") == "tea"
    assert normalize("  ") == ""`
      },
      {
        id:"python-raises", title:"检查无效输入触发的异常", previewAt:"raises",
        source:String.raw`import pytest
def test_invalid_number():
    with pytest.raises(ValueError):
        int("none")`
      },
      {
        id:"python-params", title:"对多组数据运行同一条断言", previewAt:"parametrize",
        source:String.raw`import pytest
@pytest.mark.parametrize("n, result", [(0, 0), (-2, 2)])
def test_distance(n, result):
    assert abs(n) == result`
      }
    ]
  },
  "algorithms",
  "naming",
  "development",
  {
    id:"python-report", title:"综合练习 · 日志分析",
    assemble(parts) {
      return parts.join("\n\n");
    },
    description:"读取末列为响应码的访问日志，统计失败请求，再把结果按频率写进报告。",
    lessons:[
      {
        id:"python-report-read", title:"从日志行中取出响应码", previewAt:"rsplit",
        source:String.raw`def status_code(line):
    parts = line.rsplit(maxsplit=1)
    if len(parts) != 2:
        return None
    code = parts[-1]
    return int(code) if code.isdecimal() else None`
      },
      {
        id:"python-report-count", title:"累计客户端和服务端错误", previewAt:"counts[",
        source:String.raw`from collections import Counter
counts = Counter()
with open("access.log", encoding="utf-8") as logs:
    for code in map(status_code, logs):
        if code is not None and 400 <= code < 600:
            counts[code] += 1`
      },
      {
        id:"python-report-write", title:"按频率写出错误摘要", previewAt:"most_common",
        source:String.raw`from pathlib import Path
rows = []
for code, count in counts.most_common():
    rows.append(f"{code}: {count}\n")
Path("errors.txt").write_text("".join(rows), encoding="utf-8")`
      }
    ]
  }
];
