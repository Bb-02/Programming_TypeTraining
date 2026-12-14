/* Each entry names the actual lines practiced. Languages share a spelling only
   where the source is identical. Whole programs live in the reference catalog. */
(() => {
  "use strict";
  const phrases = {
    "program-entry": {
      cpp: ["int main() {", "std::cout << \"Ready\\n\";"],
      python: ["def main():", "print(\"Ready\")"],
      java: ["public static void main(String[] args) {", "System.out.println(\"Ready\");"],
      c: ["int main(void) {", "puts(\"Ready\");"]
    },
    "program-read-pair": {
      cpp: ["std::cin >> left >> right;", "std::cout << left + right << '\\n';"],
      python: ["fields = input().split()", "left, right = map(int, fields)"],
      java: ["int left = input.nextInt();", "int right = input.nextInt();"],
      c: ["scanf(\"%d%d\", &left, &right);", "printf(\"%d\\n\", left + right);"]
    },
    "program-helper": {
      cpp: ["int remaining(int total, int done) {", "return total > done ? total - done : 0;"],
      python: ["def remaining(total, done):", "return max(0, total - done)"],
      java: ["static int remaining(int total, int done) {", "return Math.max(0, total - done);"]
    },
    "program-read-eof": {
      cpp: ["while (std::cin >> value) {", "total += value;"],
      python: ["for line in sys.stdin:", "total += sum(map(int, line.split()))"],
      java: ["while (input.hasNextLong()) {", "total += input.nextLong();"],
      c: ["while (scanf(\"%lld\", &value) == 1) {", "total += value;"]
    },
    "program-cases": {
      cpp: ["for (int i = 0; i < cases; ++i) {", "std::cout << solve(a, b) << '\\n';"],
      python: ["for _ in range(cases):", "print(solve(a, b))"],
      java: ["for (int i = 0; i < cases; i++) {", "System.out.println(solve(a, b));"],
      c: ["for (int i = 0; i < cases; ++i) {", "printf(\"%d\\n\", solve(a, b));"]
    },
    "variables": {
      cpp: ["int start = 3;", "int step = 2;", "int next = start + step;"],
      python: ["start = 3", "step = 2", "next_pos = start + step"]
    },
    "integer-math": {
      cpp: ["int hour = total / 60;", "int minute = total % 60;"],
      python: ["hour = total // 60", "minute = total % 60"]
    },
    "if-else": {
      cpp: ["if (a > b) {", "} else {"],
      python: ["if a > b:", "else:"]
    },
    "for-count": {
      cpp: ["for (int i = 1; i <= 5; i++) {", "total += i;"],
      python: ["for i in range(1, 6):", "total += i"]
    },
    "while-digits": {
      cpp: ["while (n > 0) {", "n /= 10;"],
      python: ["while n > 0:", "n //= 10"]
    },
    "function-square": {
      cpp: ["int square(int x) {", "return x * x;"],
      python: ["def square(x):", "return x * x"],
      java: ["static int square(int x) {", "return x * x;"]
    },
    "string-basics": {
      cpp: ["std::string word = \"hello\";", "word += suffix;"],
      python: ["word = \"hello\"", "word += suffix"],
      java: ["String word = \"hello\";", "word += suffix;"],
      c: ["char word[32] = \"hello\";", "strcat(word, suffix);"]
    },
    "array-index": {
      cpp: ["int first = a[0];", "int middle = a[1];", "int last = a[2];"],
      python: ["first = a[0]", "middle = a[1]", "last = a[2]"]
    },
    "array-update": {
      cpp: ["a[pos] += 2;", "a[pos] -= 2;"],
      python: ["a[pos] += 2", "a[pos] -= 2"]
    },
    "array-sum": {
      cpp: ["for (int value : a) {", "total += value;"],
      python: ["for value in a:", "total += value"],
      c: ["for (int i = 0; i < 4; i++) {", "total += a[i];"]
    },
    "word-length": {
      cpp: ["auto n = word.size();", "char last = word[n - 1];"],
      python: ["n = len(word)", "last = word[n - 1]"],
      java: ["int n = word.length();", "char last = word.charAt(n - 1);"],
      c: ["size_t n = strlen(word);", "char last = word[n - 1];"]
    },
    "count-letter": {
      cpp: ["for (char ch : word) {", "if (ch == 'a') {"],
      python: ["for ch in word:", "if ch == \"a\":"],
      java: ["for (char ch : word.toCharArray()) {", "if (ch == 'a') {"],
      c: ["for (int i = 0; word[i] != '\\0'; i++) {", "if (word[i] == 'a') {"]
    },
    "substring": {
      cpp: ["auto part = word.substr(1, 3);", "auto ending = word.substr(4, 2);"],
      python: ["part = word[1:4]", "ending = word[4:6]"],
      java: ["String part = word.substring(1, 4);", "String ending = word.substring(4, 6);"],
      c: ["memcpy(part, word + 1, 3);", "memcpy(ending, word + 4, 2);"]
    },
    "stl-vector": {
      cpp: ["scores.push_back(8);", "scores.push_back(13);", "auto last = scores.back();"]
    },
    "stl-iterators": {
      cpp: ["auto it = values.cbegin();", "++it;", "total += *it;"]
    },
    "stl-find": {
      cpp: ["auto it = std::find(ids.begin(), ids.end(), 7);", "if (it != ids.end()) {"]
    },
    "stl-sort": {
      cpp: ["std::sort(scores.begin(), scores.end());", "std::sort(ids.begin(), ids.end());"]
    },
    "stl-bounds": {
      cpp: ["auto first = std::lower_bound(scores.begin(), scores.end(), 5);", "auto last = std::upper_bound(scores.begin(), scores.end(), 5);"]
    },
    "stl-unique": {
      cpp: ["auto tail = std::unique(ids.begin(), ids.end());", "ids.erase(tail, ids.end());"]
    },
    "stl-set": {
      cpp: ["ids.insert(4);", "ids.insert(2);"]
    },
    "stl-map": {
      cpp: ["++counts[word];", "for (const auto& [word, count] : counts) {"]
    },
    "stl-map-find": {
      cpp: ["auto it = points.find(team);", "if (it != points.end()) {", "int score = it->second;"]
    },
    "stl-map-clear": {
      cpp: ["counts.clear();", "++counts[id];"]
    },
    "stl-hash": {
      cpp: ["auto it = stock.find(7);", "if (it != stock.end()) {", "int left = it->second;"]
    },
    "stl-queue": {
      cpp: ["int next = jobs.front();", "jobs.pop();"]
    },
    "stl-heap": {
      cpp: ["int best = jobs.top();", "jobs.pop();"]
    },
    "stl-ranks": {
      cpp: ["auto it = std::lower_bound(levels.begin(), levels.end(), score);", "auto rank = it - levels.begin() + 1;"]
    },
    "tool-positions": {
      python: ["for place, name in enumerate(names, start=1):", "print(place, name)"],
      java: ["for (int i = 0; i < names.size(); i++) {", "var name = names.get(i);"],
      c: ["for (size_t i = 0; i < sizeof names / sizeof names[0]; ++i) {", "printf(\"%zu %s\\n\", i + 1, names[i]);"]
    },
    "tool-read-fields": {
      python: ["name, raw_score = input().split()", "score = int(raw_score)"],
      java: ["String name = input.next();", "int score = input.nextInt();"],
      c: ["if (scanf(\"%15s%d\", name, &score) == 2) {", "printf(\"%s %d\\n\", name, score + 1);"]
    },
    "tool-copy": {
      python: ["updated = scores.copy()", "updated[0] += 1"],
      java: ["int[] copy = Arrays.copyOf(scores, scores.length);", "copy[0]++;"],
      c: ["memcpy(copy, scores, sizeof scores);", "++copy[0];"]
    },
    "linear-search": {
      cpp: ["if (a[i] == 7) {", "pos = i;", "break;"],
      python: ["if a[i] == 7:", "pos = i", "break"]
    },
    "prefix-sum": {
      cpp: ["p[i + 1] = p[i] + a[i];", "int sum = p[3] - p[1];"],
      python: ["p[i + 1] = p[i] + a[i]", "total = p[3] - p[1]"]
    },
    "two-pointers": {
      cpp: ["while (left < right) {", "std::swap(a[left], a[right]);"],
      python: ["while left < right:", "a[left], a[right] = a[right], a[left]"],
      java: ["int t = a[left];", "a[left] = a[right];", "a[right] = t;"],
      c: ["int t = a[left];", "a[left] = a[right];", "a[right] = t;"]
    },
    "lower-bound": {
      cpp: ["int mid = lo + (hi - lo) / 2;", "lo = mid + 1;", "hi = mid;"],
      python: ["mid = lo + (hi - lo) // 2", "lo = mid + 1", "hi = mid"]
    },
    "euclid": {
      cpp: ["int r = a % b;", "a = b;", "b = r;"],
      python: ["r = a % b", "a = b", "b = r"]
    },
    "insertion-sort": {
      cpp: ["while (j > 0 && a[j - 1] > value) {", "a[j] = a[j - 1];"],
      python: ["while j > 0 and a[j - 1] > value:", "a[j] = a[j - 1]"]
    },
    "bubble-neighbors": {
      cpp: ["int left = a[j];", "int right = a[j + 1];"],
      python: ["left = a[j]", "right = a[j + 1]"]
    },
    "bubble-compare": {
      cpp: ["bool reversed = a[j] > a[j + 1];", "bool ordered = a[j] <= a[j + 1];"],
      python: ["reversed_pair = a[j] > a[j + 1]", "ordered = a[j] <= a[j + 1]"],
      java: ["boolean reversed = a[j] > a[j + 1];", "boolean ordered = a[j] <= a[j + 1];"],
      c: ["int reversed = a[j] > a[j + 1];", "int ordered = a[j] <= a[j + 1];"]
    },
    "bubble-swap": {
      cpp: ["int temp = a[0];", "a[0] = a[1];", "a[1] = temp;"],
      python: ["temp = a[0]", "a[0] = a[1]", "a[1] = temp"]
    },
    "bubble-pass": {
      cpp: ["for (int j = 0; j < 3; j++) {", "if (a[j] > a[j + 1]) {"],
      python: ["for j in range(3):", "if a[j] > a[j + 1]:"]
    },
    "bubble-bound": {
      cpp: ["for (int end = n - 1; end > 0; end--) {", "for (int j = 0; j < end; j++) {"],
      python: ["for end in range(n - 1, 0, -1):", "for j in range(end):"]
    },
    "bubble-sort": {
      cpp: ["for (int j = 0; j < end; j++) {", "if (a[j] > a[j + 1]) {", "std::swap(a[j], a[j + 1]);"],
      python: ["for j in range(end):", "if a[j] > a[j + 1]:", "a[j], a[j + 1] = a[j + 1], a[j]"],
      java: ["for (int end = a.length - 1; end > 0; end--) {", "for (int j = 0; j < end; j++) {", "if (a[j] > a[j + 1]) {"],
      c: ["for (int end = 3; end > 0; end--) {", "for (int j = 0; j < end; j++) {", "if (a[j] > a[j + 1]) {"]
    },
    "name-purpose": {
      cpp: ["int total_score = 0;", "total_score += scores[i];"],
      python: ["total_score = 0", "total_score += score"],
      java: ["int totalScore = 0;", "totalScore += scores[i];"]
    },
    "name-units": {
      cpp: ["int timeout_ms = 1500;", "int elapsed_ms = 400;", "int remaining_ms = timeout_ms - elapsed_ms;"],
      python: ["timeout_ms = 1500", "elapsed_ms = 400", "remaining_ms = timeout_ms - elapsed_ms"],
      java: ["int timeoutMs = 1500;", "int elapsedMs = 400;", "int remainingMs = timeoutMs - elapsedMs;"]
    },
    "name-predicates": {
      cpp: ["bool is_online = true;", "bool has_budget = retry_count < 3;", "bool can_retry = is_online && has_budget;"],
      python: ["is_online = True", "has_budget = retry_count < 3", "can_retry = is_online and has_budget"],
      java: ["boolean isOnline = true;", "boolean hasBudget = retryCount < 3;", "boolean canRetry = isOnline && hasBudget;"]
    },
    "name-collections": {
      cpp: ["for (int queue_length : queue_lengths) {", "if (queue_length >= 10) ++busy_queue_count;"],
      python: ["for queue_length in queue_lengths:", "if queue_length >= 10:"],
      java: ["for (int queueLength : queueLengths) {", "if (queueLength >= 10) {"],
      c: ["int queue_length = queue_lengths[i];", "if (queue_length >= 10) ++busy_queue_count;"]
    },
    "name-actions": {
      cpp: ["int clamp_score(int score) {", "if (score < 0) return 0;"],
      python: ["def clamp_score(score):", "return max(0, min(score, 100))"],
      java: ["static int clampScore(int score) {", "return Math.max(0, Math.min(score, 100));"]
    },
    "name-refactor": {
      cpp: ["int unread_count = 3;", "--unread_count;", "bool has_unread = unread_count > 0;"],
      python: ["unread_count = 3", "unread_count -= 1", "has_unread = unread_count > 0"],
      java: ["int unreadCount = 3;", "unreadCount--;", "boolean hasUnread = unreadCount > 0;"]
    },
    "comment-switch": {
      cpp: ["// 记录总数", "int total = 0;"],
      python: ["# 记录总数", "total = 0"]
    },
    "inline-comment": {
      cpp: ["int left = 0; // 左端点", "int right = 8; // 右端点"],
      python: ["left = 0  # 左端点", "right = 8  # 右端点"]
    },
    "halfwidth": {
      cpp: ["// 先取余数，再继续。", "int rest = 17 % 5;"],
      python: ["# 先取余数，再继续。", "rest = 17 % 5"]
    },
    "mixed-identifier": {
      cpp: ["// 让 i 指向末尾", "int i = n - 1;"],
      python: ["# 让 i 指向末尾", "i = n - 1"]
    },
    "comment-loop": {
      cpp: ["// 累加 1 到 3", "for (int i = 1; i <= 3; i++) {", "sum += i;"],
      python: ["# 累加 1 到 3", "for i in range(1, 4):", "total += i"]
    },
    "annotated-bubble": {
      cpp: ["// 交换逆序对", "if (a[j] > a[j + 1]) {"],
      python: ["# 交换逆序对", "if a[j] > a[j + 1]:"]
    },
    "dev-validate": {
      cpp: ["if (name.empty()) {", "throw std::invalid_argument(\"name required\");"],
      python: ["if name is None or name == \"\":", "raise ValueError(\"name required\")"],
      java: ["if (name == null || name.isEmpty()) {", "throw new IllegalArgumentException(\"name required\");"],
      c: ["if (name == NULL || *name == '\\0') {", "return -1;"]
    },
    "dev-happy-path": {
      cpp: ["if (qty < 1 || qty > 20) {", "throw std::out_of_range(\"quantity 1..20\");", "return qty * 250;"],
      python: ["if not 1 <= qty <= 20:", "raise ValueError(\"quantity 1..20\")", "return qty * 250"],
      java: ["if (qty < 1 || qty > 20) {", "throw new IllegalArgumentException(\"quantity 1..20\");", "return qty * 250;"],
      c: ["if (out_cents == NULL || qty < 1 || qty > 20) {", "return -1;", "*out_cents = qty * 250;"]
    },
    "dev-handle-error": {
      cpp: ["} catch (const std::out_of_range& error) {", "std::cerr << error.what() << '\\n';"],
      python: ["except ValueError as error:", "print(error)"],
      java: ["} catch (IllegalArgumentException error) {", "System.err.println(error.getMessage());"],
      c: ["if (subtotal_cents(0, &cents) == 0) {", "fputs(\"quantity 1..20\\n\", stderr);"]
    },
    "dev-default": {
      cpp: ["auto entry = config.find(\"retry\");", "int retry_limit = entry == config.end() ? 2 : entry->second;"],
      python: ["retry_limit = config.get(\"retry\", 2)", "timeout = config.get(\"timeout\", 5)"],
      java: ["int retryLimit = config.getOrDefault(\"retry\", 2);", "int timeout = config.getOrDefault(\"timeout\", 5);"],
      c: ["if (strcmp(keys[i], \"retry\") == 0) {", "retry_limit = values[i];"]
    },
    "dev-resource": {
      cpp: ["std::ifstream input(path, std::ios::binary);", "if (input.get(first)) return true;"],
      python: ["with open(path, \"rb\") as input_file:", "return input_file.read(1) != b\"\""],
      java: ["try (InputStream input = Files.newInputStream(path)) {", "return input.read() != -1;"],
      c: ["FILE *input = fopen(path, \"rb\");", "int first = fgetc(input);", "if (fclose(input) != 0 || failed) return -1;"]
    },
    "dev-upload": {
      cpp: ["require_name(path);", "return has_data(path);"],
      python: ["require_name(path)", "return has_data(path)"],
      java: ["requireName(path);", "return hasData(Path.of(path));"],
      c: ["if (validate_name(path) != 0) {", "int status = has_data(path);"]
    }
  };

  // Additions are separate so saved edition-3 drafts and practice fragments keep their exact text.
  const sequences = {cpp:{
    "stl-vector": ["scores.push_back(8);", "scores.push_back(13);", "auto last = scores.back();", "scores.pop_back();", "auto count = scores.size();"],
    "stl-iterators": ["auto it = values.cbegin();", "auto end = values.cend();", "while (it != end) {", "total += *it;", "++it;"],
    "stl-find": ["auto it = std::find(ids.begin(), ids.end(), 7);", "if (it != ids.end()) {", "auto index = it - ids.begin();", "auto missing = std::find(ids.begin(), ids.end(), 9);", "bool found = missing != ids.end();"],
    "stl-sort": ["std::sort(scores.begin(), scores.end());", "int smallest = scores.front();", "int largest = scores.back();", "std::sort(ids.begin(), ids.end());", "std::sort(ids.rbegin(), ids.rend());"],
    "stl-bounds": ["auto first = std::lower_bound(scores.begin(), scores.end(), 5);", "auto last = std::upper_bound(scores.begin(), scores.end(), 5);", "auto count = last - first;", "auto range = std::equal_range(scores.begin(), scores.end(), 5);", "auto matches = range.second - range.first;"],
    "stl-unique": ["std::sort(ids.begin(), ids.end());", "auto tail = std::unique(ids.begin(), ids.end());", "ids.erase(tail, ids.end());", "auto count = ids.size();", "ids.erase(std::unique(ids.begin(), ids.end()), ids.end());"],
    "stl-set": ["ids.insert(4);", "auto inserted = ids.insert(7).second;", "auto removed = ids.erase(4);", "for (int id : ids) {", "std::cout << id << '\\n';"],
    "stl-map": ["std::map<std::string, int> counts;", "++counts[word];", "auto distinct = counts.size();", "for (const auto& [word, count] : counts) {", "std::cout << word << ' ' << count << '\\n';"],
    "stl-map-find": ["auto it = points.find(team);", "if (it != points.end()) {", "int score = it->second;", "auto team_id = it->first;", "int result = it == points.end() ? 0 : it->second;"],
    "stl-map-clear": ["counts.clear();", "++counts[id];", "auto distinct = counts.size();", "auto hits = counts.find(id);", "if (hits != counts.end()) {"],
    "stl-hash": ["stock[9] += 2;", "auto it = stock.find(7);", "if (it != stock.end()) {", "int left = it->second;", "auto removed = stock.erase(7);"],
    "stl-queue": ["std::queue<int> jobs;", "jobs.push(12);", "while (!jobs.empty()) {", "int next = jobs.front();", "jobs.pop();"],
    "stl-heap": ["std::priority_queue<int> jobs;", "jobs.push(12);", "while (!jobs.empty()) {", "int best = jobs.top();", "jobs.pop();"],
    "stl-ranks": ["auto levels = scores;", "std::sort(levels.begin(), levels.end());", "levels.erase(std::unique(levels.begin(), levels.end()), levels.end());", "for (int score : scores) {", "auto it = std::lower_bound(levels.begin(), levels.end(), score);", "auto rank = it - levels.begin() + 1;"],
    "stl-stack": ["std::stack<int> history;", "history.push(9);", "while (!history.empty()) {", "int last = history.top();", "history.pop();"],
    "stl-brackets": ["std::stack<char> opens;", "if (ch == '(' || ch == '[') {", "opens.push(ch);", "char expected = ch == ')' ? '(' : '[';", "if (opens.empty() || opens.top() != expected) {", "opens.pop();"],
    "stl-deque": ["jobs.push_back(13);", "jobs.push_front(3);", "int urgent = jobs.front();", "jobs.pop_front();", "int newest = jobs.back();", "jobs.pop_back();"],
    "stl-extrema": ["auto low = std::min_element(scores.begin(), scores.end());", "auto high = std::max_element(scores.begin(), scores.end());", "int next = 11;", "int smallest = std::min(*low, next);", "int largest = std::max(*high, next);"],
    "stl-accumulate": ["std::vector<int> scores{5, 8, 13};", "auto sum = std::accumulate(scores.begin(), scores.end(), 0LL);", "auto start = scores.begin() + 1;", "auto tail = std::accumulate(start, scores.end(), 0LL);", "std::cout << sum << ' ' << tail << '\\n';"]
  }, c:{
    "string-basics": ["char word[32] = \"hello\";", "char suffix[] = \" world\";", "strcat(word, suffix);", "strcat(word, \"!\");", "size_t length = strlen(word);"],
    "dev-resource": ["FILE *input = fopen(path, \"rb\");", "if (input == NULL) return -1;", "int first = fgetc(input);", "int failed = ferror(input);", "if (fclose(input) != 0 || failed) return -1;", "return first != EOF;"]
  }};

  const extensions = {
    "program-entry": {
      cpp:["int status = 0;", "return status;"],
      python:["if __name__ == \"__main__\":", "main()"],
      java:["String message = \"Ready\";", "System.out.println(message);"],
      c:["int status = 0;", "return status;"]
    },
    "program-read-pair": {
      cpp:["int left, right;", "int gap = right - left;"],
      python:["gap = right - left", "print(left + right)"],
      java:["int gap = right - left;", "System.out.println(left + right);"],
      c:["int left, right;", "int gap = right - left;"]
    },
    "program-helper": {
      cpp:["int pending = remaining(8, 3);", "int overdue = remaining(8, 9);"],
      python:["pending = remaining(8, 3)", "overdue = remaining(8, 9)"],
      java:["int pending = remaining(8, 3);", "int overdue = remaining(8, 9);"]
    },
    "program-read-eof": {
      cpp:["long long total = 0;", "std::cout << total << '\\n';"],
      python:["total = 0", "print(total)"],
      java:["long total = 0;", "System.out.println(total);"],
      c:["long long total = 0;", "printf(\"%lld\\n\", total);"]
    },
    "program-cases": {
      cpp:["std::cin >> cases;", "std::cin >> a >> b;"],
      python:["cases = int(input())", "a, b = map(int, input().split())"],
      java:["int cases = input.nextInt();", "int a = input.nextInt();"],
      c:["if (scanf(\"%d\", &cases) != 1) return 1;", "if (scanf(\"%d%d\", &a, &b) != 2) return 1;"]
    },
    "variables": {cpp:["int limit = start + step * 3;", "next += step;"], python:["limit = start + step * 3", "next_pos += step"]},
    "integer-math": {cpp:["int reconstructed = hour * 60 + minute;", "int seconds = minute * 60;"], python:["reconstructed = hour * 60 + minute", "seconds = minute * 60"]},
    "if-else": {cpp:["if (a == b) {", "} else if (a < b) {"], python:["if a == b:", "elif a < b:"]},
    "for-count": {cpp:["for (int i = 0; i < count; ++i) {", "total += scores[i];"], python:["for i in range(count):", "total += scores[i]"]},
    "while-digits": {cpp:["int digit = n % 10;", "sum += digit;"], python:["digit = n % 10", "total += digit"]},
    "function-square": {cpp:["int area = square(side);", "return square(width) + square(height);"], python:["area = square(side)", "return square(width) + square(height)"]},
    "string-basics": {
      cpp:["word.push_back('!');", "auto length = word.size();"],
      python:["word += \"!\"", "length = len(word)"],
      java:["word += \"!\";", "int length = word.length();"]
    },
    "array-index": {cpp:["int pos = 1;", "int value = a[pos];"], python:["pos = 1", "value = a[pos]"]},
    "array-update": {cpp:["int before = a[pos];", "a[pos] = before + delta;"], python:["before = a[pos]", "a[pos] = before + delta"]},
    "array-sum": {cpp:["int total = 0;", "total += bonus;"], python:["total = 0", "total += bonus"]},
    "word-length": {
      cpp:["char first = word.front();", "bool empty = word.empty();"],
      python:["first = word[0]", "empty = not word"],
      java:["char first = word.charAt(0);", "boolean empty = word.isEmpty();"],
      c:["char first = word[0];", "int empty = n == 0;"]
    },
    "count-letter": {cpp:["int count = 0;", "++count;"], python:["count = 0", "count += 1"]},
    "substring": {
      cpp:["auto prefix = word.substr(0, 2);", "auto rest = word.substr(2);"],
      python:["prefix = word[:2]", "rest = word[2:]"],
      java:["String prefix = word.substring(0, 2);", "String rest = word.substring(2);"],
      c:["char prefix[3] = {0};", "memcpy(prefix, word, 2);"]
    },
    "tool-positions": {
      python:["names.append(\"Mia\")", "first = names[0]"],
      java:["int place = i + 1;", "System.out.println(place + \" \" + name);"],
      c:["size_t place = i + 1;", "const char *name = names[i];"]
    },
    "tool-read-fields": {
      python:["fields = input().split()", "print(name, score + 1)"],
      java:["int updated = score + 1;", "System.out.println(name + \" \" + updated);"],
      c:["char name[16];", "int score;"]
    },
    "tool-copy": {
      python:["first = scores[0]", "print(first, updated[0])"],
      java:["int first = scores[0];", "System.out.println(copy[0] - first);"],
      c:["int copy[3];", "int first = scores[0];"]
    },
    "linear-search": {cpp:["int pos = -1;", "if (pos >= 0) {"], python:["pos = -1", "if pos >= 0:"]},
    "prefix-sum": {cpp:["p[0] = 0;", "int range = p[right + 1] - p[left];"], python:["p[0] = 0", "segment = p[right + 1] - p[left]"]},
    "two-pointers": {cpp:["++left;", "--right;"], python:["left += 1", "right -= 1"]},
    "lower-bound": {cpp:["while (lo < hi) {", "if (a[mid] < target) {"], python:["while lo < hi:", "if a[mid] < target:"]},
    "euclid": {cpp:["while (b != 0) {", "return a;"], python:["while b != 0:", "return a"]},
    "insertion-sort": {cpp:["int value = a[i];", "a[j] = value;"], python:["value = a[i]", "a[j] = value"]},
    "bubble-neighbors": {cpp:["int next = j + 1;", "int gap = a[next] - a[j];"], python:["next_pos = j + 1", "gap = a[next_pos] - a[j]"]},
    "bubble-compare": {cpp:["if (a[j] > a[j + 1]) {", "int larger = a[j];"], python:["if a[j] > a[j + 1]:", "larger = a[j]"]},
    "bubble-swap": {cpp:["int saved = a[j];", "a[j] = a[j + 1];", "a[j + 1] = saved;"], python:["saved = a[j]", "a[j] = a[j + 1]", "a[j + 1] = saved"]},
    "bubble-pass": {cpp:["int next = j + 1;", "if (a[j] > a[next]) {"], python:["next_pos = j + 1", "if a[j] > a[next_pos]:"]},
    "bubble-bound": {cpp:["int end = n - 1;", "int next = j + 1;"], python:["end = n - 1", "next_pos = j + 1"]},
    "bubble-sort": {cpp:["int next = j + 1;", "if (a[j] > a[next]) {"], python:["next_pos = j + 1", "if a[j] > a[next_pos]:"]},
    "name-purpose": {
      cpp:["int score_count = 0;", "++score_count;"],
      python:["score_count = 0", "score_count += 1"],
      java:["int scoreCount = 0;", "++scoreCount;"]
    },
    "name-units": {cpp:["int delay_ms = remaining_ms / 2;"], python:["delay_ms = remaining_ms // 2"], java:["int delayMs = remainingMs / 2;"]},
    "name-predicates": {cpp:["if (can_retry) {"], python:["if can_retry:"], java:["if (canRetry) {"]},
    "name-collections": {cpp:["int busy_queue_count = 0;", "int queue_limit = 10;"], python:["busy_queue_count = 0", "busy_queue_count += 1"], java:["int busyQueueCount = 0;", "++busyQueueCount;"]},
    "name-actions": {cpp:["if (score > 100) return 100;", "int final_score = clamp_score(raw_score);"], python:["final_score = clamp_score(raw_score)", "best_score = max(best_score, final_score)"], java:["int finalScore = clampScore(rawScore);", "int bestScore = Math.max(previousBest, finalScore);"]},
    "name-refactor": {cpp:["if (has_unread) {"], python:["if has_unread:"], java:["if (hasUnread) {"]},
    "comment-switch": {cpp:["// 加入本轮得分", "total += score;"], python:["# 加入本轮得分", "total += score"]},
    "inline-comment": {cpp:["int width = right - left; // 区间长度", "left += 1;"], python:["width = right - left  # 区间长度", "left += 1"]},
    "halfwidth": {cpp:["// 计算下一位。", "int digit = value % 10;"], python:["# 计算下一位。", "digit = value % 10"]},
    "mixed-identifier": {cpp:["// 跳过末尾的空位", "i -= 1;"], python:["# 跳过末尾的空位", "i -= 1"]},
    "comment-loop": {cpp:["// 保存累计值", "int result = sum;"], python:["# 保存累计值", "result = total"]},
    "annotated-bubble": {cpp:["// 比较相邻的两项", "int next = j + 1;"], python:["# 比较相邻的两项", "next_pos = j + 1"]},
    "dev-validate": {
      cpp:["require_name(path);", "if (path.empty()) {"],
      python:["require_name(path)", "if not path:"],
      java:["requireName(path);", "if (path.isBlank()) {"],
      c:["if (validate_name(path) != 0) {", "return 0;"]
    },
    "dev-happy-path": {cpp:["int subtotal = qty * 250;"], python:["subtotal = qty * 250"]},
    "dev-handle-error": {
      cpp:["try {", "int cents = subtotal_cents(qty);"],
      python:["try:", "cents = subtotal_cents(qty)"],
      java:["try {", "int cents = subtotalCents(qty);"],
      c:["int cents = 0;", "int status = subtotal_cents(qty, &cents);"]
    },
    "dev-default": {
      cpp:["auto delay = config.find(\"delay\");", "int delay_ms = delay == config.end() ? 50 : delay->second;"],
      python:["delay_ms = config.get(\"delay\", 50)", "timeout_ms = timeout * 1000"],
      java:["int delayMs = config.getOrDefault(\"delay\", 50);", "int timeoutMs = timeout * 1000;"],
      c:["int retry_limit = 2;", "int timeout_ms = 5000;"]
    },
    "dev-resource": {
      cpp:["char first;", "if (!input.is_open()) return false;"],
      python:["first = input_file.read(1)", "return bool(first)"],
      java:["int first = input.read();", "return first != -1;"]
    },
    "dev-upload": {
      cpp:["bool ready = has_data(path);", "if (ready) {"],
      python:["ready = has_data(path)", "if ready:"],
      java:["boolean ready = hasData(Path.of(path));", "if (ready) {"],
      c:["if (status < 0) return -1;", "return status;"]
    }
  };

  function keywordPhrases(lesson) {
    const word = lesson.title;
    // All catalog spellings are identifiers or hyphenated contextual keywords.
    const token = new RegExp("\\b" + word + "\\b");
    const use = lesson.code.split("\n").slice(lesson.firstCodeLine - 1).find(line => token.test(line));
    return [[word, word, word].join(" "), use.trim()];
  }

  function practiceLines(lines, version = 3) {
    const [first, ...others] = lines;
    const groups = [{title:"原句复打", body:"把同一句敲两遍。行末按 Enter 接着练。", lines:[first, first]}];
    if (others.length) {
      groups.push({title:"换句复打", body:"换一种写法，每句连续敲两遍。", lines:others.flatMap(line => [line, line])});
      groups.push({title:"交替连打", body:"把刚才的写法按顺序连起来，打完这一组就结算。", lines});
    } else {
      groups.push({title:"最后一遍", body:"看一眼刚才容易停顿的位置，再把整句连起来。", lines});
    }
    let count = 0;
    const steps = groups.map(group => {
      const from = count + 1;
      count += group.lines.length;
      return {from, to:count, title:group.title, body:group.body};
    });
    return {kind:"code", statementDrill:true, materialVersion:version, steps, preview:first, phrases:lines,
      code:groups.flatMap(group => group.lines).join("\n")};
  }

  function fromLesson(lesson, language, version) {
    const choices = phrases[lesson.id];
    let lines = choices && (choices[language] || choices.cpp);
    let edition = 3;
    if (lesson.id.startsWith("kw-")) {
      lines = keywordPhrases(lesson);
    } else if (version >= 4) {
      const extra = extensions[lesson.id];
      lines = sequences[language]?.[lesson.id] || [...lines, ...(extra[language] || extra.cpp)];
      edition = 4;
    }
    if (!lines) return null;
    return {
      id:lesson.id, title:lesson.title, description:lesson.description, filename:lesson.filename,
      ...practiceLines(lines, edition),
      example:lesson.example && {...lesson.example, source:lesson.example.source || lesson.code},
      reference:lesson.example ? undefined : lesson.code.split("\n").slice((lesson.firstCodeLine || 1) - 1).join("\n")
    };
  }
  window.TypeStatementDrills = {fromLesson, practiceLines};
})();
