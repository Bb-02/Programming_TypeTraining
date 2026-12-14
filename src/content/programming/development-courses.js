/* Naming references: PEP 8 (peps.python.org/pep-0008/), Google Java Style §5
 * (google.github.io/styleguide/javaguide.html), Linux v5.19 coding style §4
 * (kernel.org/doc/html/v5.19/process/coding-style.html), and C++ Core Guidelines
 * ES.7, NL.8 (isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines).
 * Resource handling: Java SE 21 JLS §14.20.3, Python 3.13 tutorial §8.8,
 * C++ Core Guidelines R.1, and WG14 N1570 §7.21.
 */
(() => {
  "use strict";

  const variants = (cpp, c, python, java) => ({ cpp, c, python, java });
  const part = (title, body, code) => ({ title, body, code });
  const lesson = (id, title, description, ...parts) => ({ id, title, description, parts });
  const extensions = { cpp: "cpp", c: "c", python: "py", java: "java" };
  const curriculum = [
    {
      id: "naming", title: "变量与命名", description: "从局部下标到函数名，练习把业务含义、单位和状态写进标识符。",
      lessons: [
        lesson("name-purpose", "让名称说清用途", "给一组测验分数求和，区分贯穿整个操作的总分与循环里的临时下标。",
          part("为累计值取名", variants(
            "total_score 说明累计的是总分。本课程的 C++ 例子采用小写和下划线，同一项目应保持一致。",
            "total_score 表示累计总分。Linux 内核风格指南第 4 节讨论了按作用域和用途选择名称，本例借用这一习惯。",
            "按 PEP 8 的写法，用下划线连接 total 和 score。scores 是分数列表，total_score 保存累计值。",
            "按 Google Java 风格写局部变量 totalScore。将 total 和 score 合为小驼峰名称，说明它保存总分。"),
            variants("int scores[] = {7, 8, 9};\nint total_score = 0;", "int scores[] = {7, 8, 9};\nint total_score = 0;", "scores = [7, 8, 9]\ntotal_score = 0", "int[] scores = {7, 8, 9};\nint totalScore = 0;")),
          part("把短名称留给局部循环", variants(
            "i 只在这三次迭代中作下标。C++ Core Guidelines ES.7 建议让常见局部名称简短，作用范围更大的名称更具体。",
            "i 只在循环体内标记当前位置，scores[i] 取出一项。退出循环时总分为 24。",
            "遍历元素即可求和，每次取出的分数叫 score。循环结束后 total_score 为 24。",
            "i 只充当数组下标，scores.length 决定迭代次数。循环结束后 totalScore 为 24。"),
            variants("for (int i = 0; i < 3; ++i) {\n    total_score += scores[i];\n}", "for (int i = 0; i < 3; ++i) {\n    total_score += scores[i];\n}", "for score in scores:\n    total_score += score", "for (int i = 0; i < scores.length; i++) {\n    totalScore += scores[i];\n}"))
        ),
        lesson("name-units", "把单位写进名称", "给一次请求计算剩余时间。从名称检查相减的两个数是否使用同一单位。",
          part("约定时间单位", variants("本例用 _ms 表示毫秒，两个变量都用 int 保存本次请求的短时间段。", "输入下划线时按住另一只手的 Shift。_ms 表明两个时间段均以毫秒为单位。", "timeout_ms 和 elapsed_ms 共享 _ms 后缀。将单位写在名称中是本例的接口约定。", "Ms 是毫秒的简写。timeoutMs 和 elapsedMs 的末尾大写 M，保持小驼峰形式。"),
            variants("int timeout_ms = 1500;\nint elapsed_ms = 400;", "int timeout_ms = 1500;\nint elapsed_ms = 400;", "timeout_ms = 1500\nelapsed_ms = 400", "int timeoutMs = 1500;\nint elapsedMs = 400;")),
          part("保留结果的单位", "用超时预算减去已用时间，结果为 1100 毫秒。这里 ms 是团队熟悉的毫秒缩写。遇到 rc 这种也可能代表返回码的缩写，应写清是重试次数还是返回码。",
            variants("int remaining_ms = timeout_ms - elapsed_ms;", "int remaining_ms = timeout_ms - elapsed_ms;", "remaining_ms = timeout_ms - elapsed_ms", "int remainingMs = timeoutMs - elapsedMs;"))
        ),
        lesson("name-predicates", "让布尔值能回答问题", "把“是否在线”和“还有重试机会吗”组合成一个可以直接用于条件判断的名称。",
          part("为状态和条件命名", variants("bool is_online 是当前网络状态，has_budget 表示重试次数尚未达到 3。", "本片段使用 C11 的 <stdbool.h>。is_online 和 has_budget 均保存真假值。", "Python 的布尔字面量 True 首字母大写。has_budget 回答是否还有重试余量。", "boolean isOnline 表示在线状态，hasBudget 表示重试次数小于上限。"),
            variants("bool is_online = true;\nint retry_count = 1;\nbool has_budget = retry_count < 3;", "bool is_online = true;\nint retry_count = 1;\nbool has_budget = retry_count < 3;", "is_online = True\nretry_count = 1\nhas_budget = retry_count < 3", "boolean isOnline = true;\nint retryCount = 1;\nboolean hasBudget = retryCount < 3;")),
          part("读出完整判断", "本例用 can 表达“能否重试”。在线且有余量时，结果为真。is、has、can 是命名选择，可按项目约定调整。",
            variants("bool can_retry = is_online && has_budget;", "bool can_retry = is_online && has_budget;", "can_retry = is_online and has_budget", "boolean canRetry = isOnline && hasBudget;"))
        ),
        lesson("name-collections", "区分一组数据和其中一项", "统计排队人数达到十人的队列数，练习在复数集合名与单项名称之间切换。",
          part("为一组队列长度命名", "lengths 表示多条队列的人数，count 表示符合条件的队列数。先把计数初始化为零。",
            variants("int queue_lengths[] = {4, 12, 17};\nint busy_queue_count = 0;", "int queue_lengths[] = {4, 12, 17};\nint busy_queue_count = 0;", "queue_lengths = [4, 12, 17]\nbusy_queue_count = 0", "int[] queueLengths = {4, 12, 17};\nint busyQueueCount = 0;")),
          part("取出单项再计数", variants("范围 for 中的 queue_length 是当前队列的人数。有 12、17 人的两条队列会计数。", "用 i 定位数组元素，用 queue_length 指称这一项的含义。最终计数为 2。", "对比 for 两侧的 queue_length 和 queue_lengths。条件成立时只更新计数。", "增强 for 的冒号左侧是当前人数 queueLength，右侧是数组 queueLengths。最后计得两条队列。"),
            variants("for (int queue_length : queue_lengths) {\n    if (queue_length >= 10) ++busy_queue_count;\n}", "for (int i = 0; i < 3; ++i) {\n    int queue_length = queue_lengths[i];\n    if (queue_length >= 10) ++busy_queue_count;\n}", "for queue_length in queue_lengths:\n    if queue_length >= 10:\n        busy_queue_count += 1", "for (int queueLength : queueLengths) {\n    if (queueLength >= 10) {\n        busyQueueCount++;\n    }\n}"))
        ),
        lesson("name-actions", "用动词给函数命名", "实现一个把分数限制在 0 到 100 的函数，让调用者从名称中读出动作。",
          part("同时写出动作和对象", variants("clamp 表示把值限制到区间。clamp_score 接收一个整数，再返回修正后的分数。", "函数名 clamp_score 指明动作和对象，score 是参与这次计算的输入。", "按照 PEP 8，函数名使用小写单词。clamp_score 的参数 score 表示传入的分数。", "按 Google Java 风格，方法名通常是动词或动词短语。clampScore 是类中的静态方法。"),
            variants("int clamp_score(int score) {", "int clamp_score(int score) {", "def clamp_score(score):", "static int clampScore(int score) {")),
          part("实现名称承诺的行为", "低于 0 的分数变成 0，超过 100 的变成 100，区间内的值原样返回。",
            variants("    if (score < 0) return 0;\n    if (score > 100) return 100;\n    return score;\n}", "    if (score < 0) return 0;\n    if (score > 100) return 100;\n    return score;\n}", "    return max(0, min(score, 100))", "    return Math.max(0, Math.min(score, 100));\n}"))
        ),
        lesson("name-refactor", "重命名时追踪每个引用", "把旧代码中的 n 改成未读消息数。把声明、递减和状态判断一起改写，保留读掉一条消息的行为。",
          part("从旧名字找到领域含义", "旧变量 n 记录三条未读消息。新名字用 count 交代数量，比照抄类型叫 unreadInt 更能解释用途。完成中文注释后切回英文写新声明。",
            variants("// n 曾表示未读消息数\nint unread_count = 3;", "// n 曾表示未读消息数\nint unread_count = 3;", "# n 曾表示未读消息数\nunread_count = 3", "// n 曾表示未读消息数\nint unreadCount = 3;")),
          part("更新写入点和读取点", variants("进入一条消息时计数减一，随后用同一名称计算 has_unread。剩余 2 条，判断为真。", "计数从 3 变为 2。本片段用 <stdbool.h> 中的 bool 声明 has_unread。", "声明后的两处引用同步使用 unread_count。减一和比较操作保持原有含义。", "unreadCount 同时出现在递减和比较中。读完一条后还剩 2 条，hasUnread 为真。"),
            variants("--unread_count;\nbool has_unread = unread_count > 0;", "--unread_count;\nbool has_unread = unread_count > 0;", "unread_count -= 1\nhas_unread = unread_count > 0", "unreadCount--;\nboolean hasUnread = unreadCount > 0;"))
        )
      ]
    },
    {
      id: "development", title: "开发场景", description: "在调用方与被调用方之间传递结果，练习输入校验、异常、缺省配置和文件资源管理。",
      lessons: [
        lesson("dev-validate", "校验必填名称", "定义一个小接口，拒绝缺失或长度为零的名称。空格也是字符，是否清理空白由更上层的规则决定。",
          part("写出接口的输入", variants("本片段使用 <string> 和 <stdexcept>。常量引用接收已有字符串，调用者传入空字符串时需要处理错误。", "name 可以是空指针或指向以零结尾的字符串。返回值 0 表示通过，-1 表示名称缺失，NULL 来自 <stddef.h>。", "调用者约定传入字符串或 None。函数会在无法获得名称时报告 ValueError。", "这是类中的静态方法。String 引用可能为 null，也可能引用长度为零的字符串。"),
            variants("void require_name(const std::string& name) {", "int validate_name(const char *name) {", "def require_name(name):", "static void requireName(String name) {")),
          part("先处理无效值", variants("empty() 检查长度是否为零。throw 将 invalid_argument 和可读消息传给调用方。", "|| 从左到右短路。先检查空指针，随后检查首字符是否为零。其余输入返回 0。", "None 与空字符串都触发 raise。有效输入走到函数末尾并返回 None。", "|| 短路保证只有 name 非空时才调用 isEmpty()。throw new 创建并抛出带消息的异常，结束当前调用。"),
            variants('    if (name.empty()) {\n        throw std::invalid_argument("name required");\n    }\n}', "    if (name == NULL || *name == '\\0') {\n        return -1;\n    }\n    return 0;\n}", '    if name is None or name == "":\n        raise ValueError("name required")', '    if (name == null || name.isEmpty()) {\n        throw new IllegalArgumentException("name required");\n    }\n}'))
        ),
        lesson("dev-happy-path", "校验后完成正常计算", "商品单价为 250 分，每单可购买 1 到 20 件。守住数量边界后，用一行计算小计。",
          part("守住数量边界", variants("qty 是整数件数。数量落到区间外时，报告 <stdexcept> 中的 out_of_range。", "out_cents 是写入小计的地址。先检查输出指针和数量，出错返回 -1。NULL 由 <stddef.h> 声明。", "约定 qty 是整数。范围比较 1 <= qty <= 20 包含两个端点，无效数量触发 ValueError。", "方法的参数是整数。数量低于 1 或高于 20 时抛 IllegalArgumentException，调用方可读取异常消息。"),
            variants('int subtotal_cents(int qty) {\n    if (qty < 1 || qty > 20) {\n        throw std::out_of_range("quantity 1..20");\n    }', 'int subtotal_cents(int qty, int *out_cents) {\n    if (out_cents == NULL || qty < 1 || qty > 20) {\n        return -1;\n    }', 'def subtotal_cents(qty):\n    if not 1 <= qty <= 20:\n        raise ValueError("quantity 1..20")', 'static int subtotalCents(int qty) {\n    if (qty < 1 || qty > 20) {\n        throw new IllegalArgumentException("quantity 1..20");\n    }')),
          part("写出正常返回", variants("通过校验便直接返回件数乘 250。买 2 件时结果为 500 分。", "用 *out_cents 写入小计，以 0 返回成功状态。两件商品写入 500 分。", "缩进回到函数的第一层，返回以分为单位的小计。两件商品返回 500。", "在 if 之后返回小计，减少正常路径的嵌套。数量为 2 时返回 500。"),
            variants("    return qty * 250;\n}", "    *out_cents = qty * 250;\n    return 0;\n}", "    return qty * 250", "    return qty * 250;\n}"))
        ),
        lesson("dev-handle-error", "在调用处处理失败", "沿用上一课的小计接口，尝试购买 0 件商品，在调用方给出失败原因。",
          part("尝试一次调用", variants("在调用处用 try 包住可能抛出异常的小计操作。本片段还使用 <iostream>。", "为输出值预留地址。只有函数返回 0 时才读取 cents。本片段的输出使用 <stdio.h>。", "调用上一课的 subtotal_cents。无效数量会中断求值，外层 print 不会执行。", "把 subtotalCents(0) 放进 try。计算失败时跳过正常的 println，转到匹配的 catch。"),
            variants("try {\n    std::cout << subtotal_cents(0) << '\\n';", 'int cents;\nif (subtotal_cents(0, &cents) == 0) {\n    printf("%d\\n", cents);', "try:\n    print(subtotal_cents(0))", "try {\n    System.out.println(subtotalCents(0));")),
          part("处理预期的错误", variants("按常量引用捕获 out_of_range，用 what() 读取原因。标准错误流和普通输出分开。", "失败分支不读输出值。向 stderr 写出数量范围和换行。", "except 捕获 ValueError，用 error 取得异常对象并显示消息。其余异常继续向外传递。", "catch 选择 IllegalArgumentException。error.getMessage() 取出上一课提供的消息，打印到标准错误。"),
            variants("} catch (const std::out_of_range& error) {\n    std::cerr << error.what() << '\\n';\n}", '} else {\n    fputs("quantity 1..20\\n", stderr);\n}', "except ValueError as error:\n    print(error)", "} catch (IllegalArgumentException error) {\n    System.err.println(error.getMessage());\n}"))
        ),
        lesson("dev-default", "读取缺省配置", "重试配置显式设成 0，缺失时才使用缺省值 2。练习区分“值为零”和“键不存在”。",
          part("准备配置和缺省值", variants("本片段使用 <map> 和 <string>。retry 对应数值 0，表示禁用重试。", "用并行数组保存键和值。本片段需要 <string.h>，两个数组均有一项。", "字典里存在 retry 键，即使值为 0 也应保留。", "Map.of 创建只读配置，需 Java 9 或更高版本和 java.util.Map 导入。"),
            variants('std::map<std::string, int> config = {{"retry", 0}};', 'const char *keys[] = {"retry"};\nint values[] = {0};\nint retry_limit = 2;', 'config = {"retry": 0}', 'Map<String, Integer> config = Map.of("retry", 0);')),
          part("按键是否存在来选择", variants("find 返回迭代器，与 end() 比较可以识别缺失。键存在时读取 second，本例取到 0。", "strcmp 返回 0 表示匹配。此时用同一下标的值覆盖缺省值并结束循环，最后得到 0。", "get 的第二个参数只在键缺失时生效。这里 retry_limit 等于 0。", "getOrDefault 在键缺失时返回 2，本例的已有值为 0。结果自动拆箱为 int。"),
            variants('auto entry = config.find("retry");\nint retry_limit = entry == config.end() ? 2 : entry->second;', 'for (int i = 0; i < 1; ++i) {\n    if (strcmp(keys[i], "retry") == 0) {\n        retry_limit = values[i];\n        break;\n    }\n}', 'retry_limit = config.get("retry", 2)', 'int retryLimit = config.getOrDefault("retry", 2);'))
        ),
        lesson("dev-resource", "读文件后释放资源", "检查本地文件有没有数据。只取一个字节，把空文件、读取失败和关闭资源的时机分清楚。",
          part("取得文件资源", variants("使用 <fstream>、<string>、<stdexcept>。局部 ifstream 负责关闭文件，打开失败时抛出 runtime_error。", "传入有效路径字符串，用 <stdio.h> 的 fopen 以二进制读取模式打开。约定失败返回 -1。", "with 进入后获得文件对象。二进制模式以字节读取，打开或读取失败会向调用者抛出 OSError。", "导入 java.io.InputStream、java.io.IOException、java.nio.file.Files 和 Path。try 括号内声明的流会自动关闭。"),
            variants('bool has_data(const std::string& path) {\n    std::ifstream input(path, std::ios::binary);\n    if (!input) throw std::runtime_error("open failed");', 'int has_data(const char *path) {\n    FILE *input = fopen(path, "rb");\n    if (input == NULL) return -1;', 'def has_data(path):\n    with open(path, "rb") as input_file:', 'static boolean hasData(Path path) throws IOException {\n    try (InputStream input = Files.newInputStream(path)) {')),
          part("处理空文件并完成关闭", variants("成功读到一个字节就返回 true。bad() 表示底层读取故障，正常到达文件末尾则返回 false。退出函数时流对象析构。", "fgetc 用 int 保留所有字节值以及 EOF。先保存 ferror，再调用 fclose。读或关闭失败均返回 -1，空文件返回 0，有内容返回 1。", "read(1) 在空文件上返回 b\"\"，比较后得到真假值。即使 return 或读取抛异常，with 也会关闭文件。", "读到 EOF 时 read() 返回 -1，否则返回字节值。无论提前 return 还是有异常，try-with-resources 都会关闭流。"),
            variants('    char first;\n    if (input.get(first)) return true;\n    if (input.bad()) throw std::runtime_error("read failed");\n    return false;\n}', '    int first = fgetc(input);\n    int failed = ferror(input);\n    if (fclose(input) != 0 || failed) return -1;\n    return first != EOF;\n}', '        return input_file.read(1) != b""', "        return input.read() != -1;\n    }\n}"))
        ),
        lesson("dev-upload", "组合接口检查上传文件", "把名称校验和文件检查接到上传入口。有效且非空的文件可以继续，预期的失败会给出原因。",
          part("复用已经练过的接口", variants("在同一源文件中复用 require_name 和 has_data。入口先校验路径字符串，再读取文件。", "先调用 validate_name。失败时写出缺少路径的原因并返回 0；其余调用继续检查文件。", "复用 require_name 和 has_data，约定 path 是字符串或 None。先验证名称，再访问文件。", "复用 requireName 和 hasData。Path.of 需要 Java 11 及以上；非法路径也可能抛 IllegalArgumentException。"),
            variants("bool check_upload(const std::string& path) {\n    try {\n        require_name(path);\n        return has_data(path);", 'int check_upload(const char *path) {\n    if (validate_name(path) != 0) {\n        fputs("path required\\n", stderr);\n        return 0;\n    }', "def check_upload(path):\n    try:\n        require_name(path)\n        return has_data(path)", "static boolean checkUpload(String path) {\n    try {\n        requireName(path);\n        return hasData(Path.of(path));")),
          part("在入口报告失败", variants("入口分别捕获参数错误与文件操作错误，用 <iostream> 的 cerr 报告原因并返回 false。空文件也会返回 false。", "按上一课的约定，负数是文件操作失败，0 是空文件，1 是有数据。失败时说明原因，正常时沿用结果。", "一次匹配参数错误与文件操作错误，输出异常的具体原因。有效空文件直接返回 False。", "多异常 catch 用 | 分隔两类异常。IOException 属于受检异常，在此处处理。空文件沿正常路径返回 false。"),
            variants("    } catch (const std::invalid_argument& error) {\n        std::cerr << error.what() << '\\n';\n    } catch (const std::runtime_error& error) {\n        std::cerr << error.what() << '\\n';\n    }\n    return false;\n}", '    int status = has_data(path);\n    if (status < 0) {\n        fputs("file read failed\\n", stderr);\n        return 0;\n    }\n    return status;\n}', "    except (ValueError, OSError) as error:\n        print(error)\n        return False", "    } catch (IllegalArgumentException | IOException error) {\n        System.err.println(error.getMessage());\n        return false;\n    }\n}"))
        )
      ]
    }
  ];

  const units = curriculum.map(({ id, title, description, lessons }) => ({
    id, title, description, lessons: lessons.map(({ id, title }) => ({ id, title }))
  }));
  const lessons = new Map(curriculum.flatMap(unit => unit.lessons.map(item => [item.id, item])));

  function getLesson(language, id) {
    const item = lessons.get(id);
    if (!item || !Object.prototype.hasOwnProperty.call(extensions, language)) return null;
    const lines = [];
    const steps = item.parts.map(({ title, body, code }) => {
      const from = lines.length + 1;
      lines.push(...code[language].split("\n"));
      return { from, to: lines.length, title, body: typeof body === "string" ? body : body[language] };
    });
    return {
      id, title: item.title, description: item.description, kind: "code",
      filename: id.replace(/-/g, "_") + "." + extensions[language], code: lines.join("\n"), steps
    };
  }

  window.TypeDevelopment = { units, getLesson };
})();
