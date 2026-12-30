export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Lesson {
  id: string;
  title: string;
  durationMinutes: number;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  learningObjective: string;
  conceptExplanation: {
    beginner: string;
    intermediate: string;
    advanced: string;
  };
  whyItMatters: string;
  visualDiagram: {
    title: string;
    steps: { label: string; detail: string }[];
  };
  realWorldExample: string;
  stepByStepDemo: string[];
  codeExample: {
    language: string;
    code: string;
  };
  practicalExercise: string;
  revisionNotes: string[];
  interviewQuestions: { question: string; keyAnswer: string }[];
  relatedProjects: string[];
  quiz: QuizQuestion[];
}

export interface Course {
  id: string;
  academyId: string;
  title: string;
  subtitle: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  trackType?: 'Primary' | 'Core' | 'Specialized' | 'Track';
  topics: string[];
  lessons: Lesson[];
}

export interface Academy {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  tagline: string;
  accent: 'violet' | 'cyan' | 'emerald';
  image?: string;
  courseCountLabel: string;
  topics: string[];
  courses: Course[];
}

export const HERO_IMAGE = '/src/assets/images/hero_cse_architecture_1798628136979.jpg';
export const DSA_IMAGE = '/src/assets/images/academy_dsa_visual_1798628136160.jpg';
export const AI_IMAGE = '/src/assets/images/academy_ai_systems_1798628136916.jpg';
export const CLOUD_IMAGE = '/src/assets/images/academy_cloud_infra_1798628138359.jpg';
export const PROJECT_IMAGE = '/src/assets/images/project_lab_showcase_1798628138493.jpg';

const buildStandardLesson = (
  id: string,
  title: string,
  durationMinutes: number,
  level: Lesson['level'],
  learningObjective: string,
  beginner: string,
  intermediate: string,
  advanced: string,
  whyItMatters: string,
  diagramTitle: string,
  diagramSteps: { label: string; detail: string }[],
  realWorldExample: string,
  stepByStepDemo: string[],
  language: string,
  code: string,
  practicalExercise: string,
  revisionNotes: string[],
  interviewQuestions: { question: string; keyAnswer: string }[],
  relatedProjects: string[],
  quiz: QuizQuestion[]
): Lesson => ({
  id,
  title,
  durationMinutes,
  level,
  learningObjective,
  conceptExplanation: { beginner, intermediate, advanced },
  whyItMatters,
  visualDiagram: { title: diagramTitle, steps: diagramSteps },
  realWorldExample,
  stepByStepDemo,
  codeExample: { language, code },
  practicalExercise,
  revisionNotes,
  interviewQuestions,
  relatedProjects,
  quiz,
});

export const ACADEMIES: Academy[] = [
  {
    id: 'programming-languages',
    number: '01',
    title: 'Programming Languages',
    shortTitle: 'Languages',
    tagline: '23 structured tracks spanning primary systems, backend, scripting, data, and hardware description languages.',
    accent: 'violet',
    courseCountLabel: '23 languages',
    topics: [
      'C', 'C++', 'Java', 'Python', 'JavaScript', 'TypeScript', 'C#', 'Go', 'Rust',
      'Kotlin', 'Swift', 'PHP', 'Ruby', 'Dart', 'SQL', 'R', 'Julia', 'MATLAB',
      'Bash', 'PowerShell', 'Assembly', 'Verilog', 'VHDL'
    ],
    courses: [
      {
        id: 'lang-cpp-mastery',
        academyId: 'programming-languages',
        title: 'C++ Systems & Competitive Programming',
        subtitle: 'Recommended primary language for DSA, memory control, and low-latency engineering.',
        difficulty: 'Intermediate',
        duration: '42 hours',
        trackType: 'Primary',
        topics: ['Syntax & Types', 'Pointers & References', 'OOP', 'STL Containers', 'RAII & Smart Pointers', 'Templates', 'Move Semantics'],
        lessons: [
          buildStandardLesson(
            'cpp-memory-raii',
            'Memory Model, Pointers & RAII Ownership',
            35,
            'Intermediate',
            'Understand stack vs heap allocation, pointer safety, and how RAII eliminates memory leaks in C++.',
            'Every variable lives in memory. Fast temporary variables sit on the stack and vanish automatically when a function finishes. Larger or longer-lived objects sit on the heap and must be cleaned up.',
            'RAII (Resource Acquisition Is Initialization) ties heap memory, file handles, and locks to stack object lifetimes. When a smart pointer such as std::unique_ptr goes out of scope, its destructor releases the resource deterministically.',
            'Zero-cost abstractions via unique_ptr and move semantics enforce single ownership at compile time without garbage-collection pauses, preserving cache locality and predictable tail latency.',
            'Production servers, game engines, and HFT systems fail catastrophically on resource leaks and unpredictable GC spikes.',
            'RAII Ownership Lifecycle',
            [
              { label: 'Acquire', detail: 'Constructor allocates resource with std::make_unique' },
              { label: 'Own', detail: 'Stack handle enforces exclusive ownership' },
              { label: 'Transfer', detail: 'std::move hands ownership with zero copy' },
              { label: 'Release', detail: 'Destructor frees resource on scope exit' }
            ],
            'Database connection pools return borrowed sockets automatically even when an exception unwinds the call stack.',
            [
              'Allocate a Buffer struct inside std::make_unique<Buffer>(1024).',
              'Pass ownership into a processor function using std::move.',
              'Observe automatic destructor cleanup when the function exits — no manual delete needed.'
            ],
            'cpp',
            `#include <iostream>\n#include <memory>\n#include <vector>\n\nstruct Buffer {\n  std::vector<int> data;\n  explicit Buffer(size_t n) : data(n, 0) {\n    std::cout << "Allocated " << n << " ints\\n";\n  }\n  ~Buffer() { std::cout << "Released cleanly\\n"; }\n};\n\nvoid consume(std::unique_ptr<Buffer> buf) {\n  buf->data[0] = 42;\n  std::cout << "First element: " << buf->data[0] << "\\n";\n}\n\nint main() {\n  auto ptr = std::make_unique<Buffer>(256);\n  consume(std::move(ptr)); // Ownership transferred safely\n  return 0;\n}`,
            'Refactor a raw-pointer linked list node destructor into std::unique_ptr<Node> links and trace ownership transfers.',
            [
              'Prefer std::unique_ptr by default; use std::shared_ptr only for genuine shared ownership.',
              'Never call raw new/delete in modern application code.',
              'Move semantics eliminate deep copies while leaving the source pointer empty.'
            ],
            [
              { question: 'What is the difference between unique_ptr and shared_ptr?', keyAnswer: 'unique_ptr enforces exclusive ownership with zero reference-count overhead; shared_ptr uses an atomic control block for reference counting.' },
              { question: 'Why can stack unwinding cause leaks with raw pointers?', keyAnswer: 'An exception jumps past a trailing delete statement, whereas stack-allocated smart pointers always run destructors.' }
            ],
            ['In-Memory Key-Value Store', 'Concurrent Task Scheduler'],
            [
              {
                id: 'q1',
                question: 'Which smart pointer guarantees exclusive ownership with zero reference-counting overhead?',
                options: ['std::shared_ptr', 'std::unique_ptr', 'std::weak_ptr', 'raw T*'],
                correctIndex: 1,
                explanation: 'std::unique_ptr is move-only and compiles down to the size of a single raw pointer.'
              }
            ]
          ),
          buildStandardLesson(
            'cpp-stl-complexity',
            'STL Containers & Complexity Trade-offs',
            30,
            'Beginner',
            'Select the right STL container based on asymptotic complexity and CPU cache behavior.',
            'Vectors store items side by side like apartments in a hallway. Maps keep items sorted like a dictionary. Hash maps jump straight to a locker using a label.',
            'std::vector offers O(1) amortized push_back and superior cache locality. std::unordered_map gives average O(1) lookup, while std::map uses a balanced red-black tree for guaranteed O(log n) ordered operations.',
            'Contiguous memory traversal in std::vector frequently beats pointer-heavy std::list even at higher asymptotic costs due to hardware prefetcher behavior and fewer cache misses.',
            'Choosing the wrong container causes Time Limit Exceeded (TLE) in interviews and high CPU usage in production APIs.',
            'Container Selection Guide',
            [
              { label: 'Contiguous', detail: 'vector / array for fast iteration & random access' },
              { label: 'Hash Key', detail: 'unordered_map for O(1) average frequency lookup' },
              { label: 'Sorted', detail: 'map / set for range queries & lower_bound' },
              { label: 'Priority', detail: 'priority_queue for top-K & Dijkstra' }
            ],
            'Rate limiters use hash maps for O(1) IP bucket lookups and deques for sliding-window timestamps.',
            [
              'Count element frequencies with unordered_map<int, int>.',
              'Maintain top K largest items with a min-heap priority_queue.',
              'Compare vector binary search vs set lookup on sorted static arrays.'
            ],
            'cpp',
            `#include <unordered_map>\n#include <vector>\n\nstd::vector<int> twoSum(const std::vector<int>& nums, int target) {\n  std::unordered_map<int, int> seen;\n  for (int i = 0; i < (int)nums.size(); ++i) {\n    int need = target - nums[i];\n    if (auto it = seen.find(need); it != seen.end()) {\n      return {it->second, i};\n    }\n    seen[nums[i]] = i;\n  }\n  return {};\n}`,
            'Implement an LRU Cache skeleton using std::list paired with std::unordered_map iterators.',
            [
              'Pre-allocate vectors with reserve(n) when size is known.',
              'Use emplace_back to construct objects in place.',
              'Beware unordered_map hash collisions on adversarial contest inputs.'
            ],
            [
              { question: 'Why is std::vector usually faster than std::list?', keyAnswer: 'Contiguous storage hits L1/L2 cache lines efficiently and avoids per-node heap allocations.' }
            ],
            ['Library Management System', 'High-Throughput Log Aggregator'],
            [
              {
                id: 'q2',
                question: 'What is the worst-case lookup complexity of std::map?',
                options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
                correctIndex: 1,
                explanation: 'std::map is implemented as a self-balancing red-black tree guaranteeing O(log n) lookup.'
              }
            ]
          ),
        ],
      },
      {
        id: 'lang-python-core',
        academyId: 'programming-languages',
        title: 'Python for Engineering, Automation & AI',
        subtitle: 'Recommended primary language for scripting, backend APIs, data science, and machine learning.',
        difficulty: 'Beginner',
        duration: '36 hours',
        trackType: 'Primary',
        topics: ['Data Types', 'Comprehensions', 'Functions & Decorators', 'OOP', 'Exceptions', 'Asyncio', 'Type Hints'],
        lessons: [
          buildStandardLesson(
            'py-generators-async',
            'Generators, Iterators & Memory-Safe Pipelines',
            28,
            'Intermediate',
            'Build lazy data pipelines that process gigabytes of data with constant memory.',
            'A normal function builds the entire list before returning. A generator hands you one item at a time like a conveyor belt.',
            'Functions using yield return a generator object implementing __iter__ and __next__, suspending stack frame state between values so large files stream smoothly.',
            'Chained generator expressions form composable pull-based dataflow graphs in O(1) auxiliary heap space; combine with itertools and typing.Iterator for production ETL.',
            'Reading massive CSV or log files directly into lists causes out-of-memory (OOM) crashes in cloud containers.',
            'Streaming Pipeline Flow',
            [
              { label: 'Source', detail: 'Read file line by line lazily' },
              { label: 'Transform', detail: 'Parse JSON records via generator' },
              { label: 'Filter', detail: 'Yield only matching error events' },
              { label: 'Sink', detail: 'Aggregate counts in O(1) memory' }
            ],
            'Data engineering pipelines parse multi-gigabyte S3 logs without exhausting container RAM.',
            [
              'Open a file safely with a context manager (with open(...)).',
              'Yield stripped lines instead of calling readlines().',
              'Chain a filter generator to sum matching entries.'
            ],
            'python',
            `from typing import Iterator\n\ndef read_errors(lines: Iterator[str]) -> Iterator[str]:\n    for line in lines:\n        clean = line.strip()\n        if clean.startswith("ERROR:"):\n            yield clean\n\n# Constant O(1) memory regardless of stream size\nsample = iter(["INFO: boot", "ERROR: timeout", "INFO: retry", "ERROR: db down"])\nprint(list(read_errors(sample)))`,
            'Write a chunked batch generator that yields slices of size k from any iterable.',
            [
              'Use generator expressions (x for x in items) instead of [x for x in items] when iterating once.',
              'Generators are single-pass iterators — convert to list only when random indexing is required.'
            ],
            [
              { question: 'How does yield differ from return?', keyAnswer: 'yield pauses execution and preserves local state, resuming on the next iteration instead of terminating the frame.' }
            ],
            ['AI Resume Analyzer', 'ETL Log Pipeline'],
            [
              {
                id: 'q3',
                question: 'What is the space complexity of iterating over a generator that yields N integers one by one?',
                options: ['O(1)', 'O(log N)', 'O(N)', 'O(N^2)'],
                correctIndex: 0,
                explanation: 'A generator produces one value at a time without storing the entire sequence in memory.'
              }
            ]
          ),
        ],
      },
      {
        id: 'lang-java-ts',
        academyId: 'programming-languages',
        title: 'Java, TypeScript, Go & Rust Tracks',
        subtitle: 'Enterprise backend, type-safe web engineering, cloud concurrency, and memory-safe systems.',
        difficulty: 'Intermediate',
        duration: '54 hours',
        trackType: 'Primary',
        topics: ['Java OOP & Streams', 'TypeScript Generics', 'Go Goroutines', 'Rust Ownership', 'Kotlin & Swift', 'SQL'],
        lessons: [
          buildStandardLesson(
            'ts-generics-safety',
            'TypeScript Discriminated Unions & Type Safety',
            25,
            'Intermediate',
            'Model API states without impossible combinations using discriminated unions and generics.',
            'Instead of guessing if a response has data or an error, TypeScript lets you tag each state clearly so the editor catches mistakes before you run code.',
            'A discriminated union attaches a literal tag field (e.g., status: "idle" | "loading" | "error" | "success") enabling exhaustive switch narrowing at compile time.',
            'Pairing generic Result<T, E> types with branded identifiers prevents cross-entity ID mixups and eliminates entire classes of runtime null-dereference defects.',
            'Frontends and Node APIs built with strict discriminated unions ship significantly fewer undefined-property crashes.',
            'Exhaustive State Union',
            [
              { label: 'loading', detail: 'No data yet; render skeleton' },
              { label: 'error', detail: 'Guaranteed message string present' },
              { label: 'success', detail: 'Guaranteed strongly typed T payload' }
            ],
            'Payment checkout flows enforce that orderId exists only when status === "confirmed".',
            [
              'Define ApiState<T> as a union of literal status objects.',
              'Narrow inside switch(state.status) without type assertions.',
              'Add a never check in default to catch unhandled states.'
            ],
            'typescript',
            `type ApiState<T> =\n  | { status: 'loading' }\n  | { status: 'error'; message: string }\n  | { status: 'success'; data: T };\n\nfunction describe<T>(state: ApiState<T>): string {\n  switch (state.status) {\n    case 'loading': return 'Fetching...';\n    case 'error': return state.message;\n    case 'success': return 'Ready';\n  }\n}`,
            'Model a file-upload workflow with idle, uploading(progress), failed(reason), and uploaded(url) states.',
            [
              'Avoid the any escape hatch; prefer unknown with type guards.',
              'Enable strict: true in tsconfig.json for real guarantees.'
            ],
            [
              { question: 'Why is unknown safer than any in TypeScript?', keyAnswer: 'unknown forces runtime narrowing before using properties, whereas any disables type checking completely.' }
            ],
            ['E-commerce Website', 'Learning Management System'],
            [
              {
                id: 'q4',
                question: 'Which TypeScript type requires narrowing before accessing its properties?',
                options: ['any', 'unknown', 'object', 'Function'],
                correctIndex: 1,
                explanation: 'unknown accepts any value but disallows operations until narrowed safely.'
              }
            ]
          ),
        ],
      },
      {
        id: 'lang-specialized-catalog',
        academyId: 'programming-languages',
        title: 'Full 23-Language Reference Map',
        subtitle: 'Recommended depth paths across scripting, mobile, data science, and hardware description languages.',
        difficulty: 'Beginner',
        duration: 'Self-paced',
        trackType: 'Specialized',
        topics: ['C#', 'Kotlin', 'Swift', 'PHP', 'Ruby', 'Dart', 'SQL', 'R', 'Julia', 'MATLAB', 'Bash', 'PowerShell', 'Assembly', 'Verilog', 'VHDL'],
        lessons: [
          buildStandardLesson(
            'lang-map-choosing',
            'Choosing Your Primary vs Specialized Language Stack',
            20,
            'Beginner',
            'Build deep mastery in 2 primary languages while navigating the remaining 21 purposefully.',
            'Trying to learn 20 languages superficially leaves you unable to build real software. Pick one primary language for DSA and one ecosystem for projects.',
            'Combine one strongly typed systems/interview language (C++ or Java) with one rapid full-stack/AI ecosystem (TypeScript or Python), then pick specialized tools (SQL, Bash, Verilog, Kotlin, Swift, Rust, Go) only when a project demands them.',
            'Understanding paradigms (imperative, OOP, functional, declarative SQL, concurrent CSP/Go, RTL Verilog/VHDL) makes adopting any new syntax take days rather than months.',
            'Interviewers evaluate depth, idiomatic style, and debugging fluency — never how many logos appear on a resume.',
            'Recommended Mastery Pyramid',
            [
              { label: 'Tier 1 (Master)', detail: 'C++ / Java + Python / TypeScript + SQL' },
              { label: 'Tier 2 (Build)', detail: 'Go, Rust, Kotlin, Swift, Dart, Bash' },
              { label: 'Tier 3 (Domain)', detail: 'R, Julia, MATLAB, C#, PHP, Ruby' },
              { label: 'Tier 4 (Low-Level)', detail: 'Assembly, Verilog, VHDL, PowerShell' }
            ],
            'A backend SDE masters Java + SQL + Bash, then adds Go for high-concurrency microservices.',
            [
              'Select one primary DSA language and solve 100+ problems in it.',
              'Build 3 end-to-end projects in your primary development stack.',
              'Use SQL and Bash weekly across databases and Linux terminals.'
            ],
            'bash',
            `# Practical Bash pipeline: find top 5 largest source files\nfind src -type f -name "*.ts*" -exec wc -l {} + | sort -rn | head -n 6`,
            'Create a personal 12-week language depth plan with weekly project deliverables.',
            [
              'Learn paradigms, not just syntax memorization.',
              'SQL and Bash pay compounding dividends across every CSE role.'
            ],
            [
              { question: 'Should you switch DSA languages mid-preparation?', keyAnswer: 'Only early on; switching late costs muscle memory for standard library APIs under interview pressure.' }
            ],
            ['Personal Portfolio', 'Cloud Deployment Platform'],
            [
              {
                id: 'q5',
                question: 'Which two languages are specialized for digital hardware description (RTL)?',
                options: ['Ruby and Dart', 'Verilog and VHDL', 'Julia and R', 'PHP and Swift'],
                correctIndex: 1,
                explanation: 'Verilog and VHDL describe hardware circuits and FPGA/ASIC logic.'
              }
            ]
          ),
        ],
      },
    ],
  },
  {
    id: 'dsa',
    number: '02',
    title: 'Data Structures & Algorithms',
    shortTitle: 'DSA',
    tagline: 'Pattern-based problem solving from complexity analysis and arrays through graphs and dynamic programming.',
    accent: 'cyan',
    image: DSA_IMAGE,
    courseCountLabel: '24 topics · Coding Lab',
    topics: [
      'Complexity Analysis', 'Arrays', 'Strings', 'Linked Lists', 'Stacks', 'Queues',
      'Hash Tables', 'Searching', 'Sorting', 'Recursion', 'Backtracking', 'Trees',
      'BST', 'Heaps', 'Tries', 'Graphs', 'Greedy', 'Dynamic Programming',
      'Sliding Window', 'Two Pointers', 'Bit Manipulation', 'DSU', 'Shortest Paths'
    ],
    courses: [
      {
        id: 'dsa-patterns',
        academyId: 'dsa',
        title: 'Core Algorithmic Patterns',
        subtitle: 'Master the 12 reusable templates behind 80% of technical coding interviews.',
        difficulty: 'Intermediate',
        duration: '60 hours',
        trackType: 'Primary',
        topics: ['Sliding Window', 'Two Pointers', 'Binary Search on Answer', 'BFS/DFS', 'Dynamic Programming', 'Monotonic Stack'],
        lessons: [
          buildStandardLesson(
            'dsa-sliding-window',
            'Sliding Window & Two-Pointer Optimization',
            32,
            'Intermediate',
            'Reduce nested O(n²) subarray loops into crisp O(n) linear scans.',
            'Instead of re-counting every window from scratch, slide a frame forward by adding the new right element and dropping the old left element.',
            'Maintain an invariant across [left, right]. Expand right to explore; shrink left in a while loop whenever the invariant breaks. Each index is visited at most twice -> O(n).',
            'Variable-size windows require monotonic validity predicates. When negative numbers break monotonicity, pivot to prefix sums with a hash map or monotonic deque.',
            'Sliding window appears constantly in online assessments, telemetry monitoring, and TCP flow control.',
            'Window Invariant Cycle',
            [
              { label: 'Expand', detail: 'Advance right pointer & update window state' },
              { label: 'Check', detail: 'Verify constraint (e.g., sum <= K, unique chars)' },
              { label: 'Shrink', detail: 'Move left pointer until invariant holds' },
              { label: 'Record', detail: 'Update best window length or count' }
            ],
            'API rate limiters track request counts inside a moving 60-second window per client IP.',
            [
              'Initialize left = 0, map = {}, best = 0.',
              'For each right from 0 to s.length - 1, track last seen index.',
              'If duplicate falls inside [left, right], jump left to lastSeen + 1.',
              'Record max(best, right - left + 1).'
            ],
            'javascript',
            `function lengthOfLongestSubstring(s) {\n  const last = new Map();\n  let left = 0, best = 0;\n  for (let right = 0; right < s.length; right++) {\n    const ch = s[right];\n    if (last.has(ch) && last.get(ch) >= left) {\n      left = last.get(ch) + 1;\n    }\n    last.set(ch, right);\n    best = Math.max(best, right - left + 1);\n  }\n  return best;\n}`,
            'Solve "Longest Substring Without Repeating Characters" inside the interactive Coding Lab right after this lesson.',
            [
              'Time: O(n) — each character entered and left at most once.',
              'Space: O(min(n, charset)).',
              'Use a while loop to shrink when multiple duplicates can occur.'
            ],
            [
              { question: 'When does sliding window fail for subarray sum problems?', keyAnswer: 'When the array contains negative numbers, because shrinking the window no longer monotonically reduces the sum.' }
            ],
            ['Real-time Analytics Platform'],
            [
              {
                id: 'q-dsa-1',
                question: 'What prevents a sliding window from working directly on subarray sum == K with negative integers?',
                options: ['Memory limits', 'Loss of monotonicity when moving pointers', 'Recursion depth', 'Hash collisions'],
                correctIndex: 1,
                explanation: 'Negative values mean expanding or shrinking can either increase or decrease the sum.'
              }
            ]
          ),
        ],
      },
    ],
  },
  {
    id: 'core-cs',
    number: '03',
    title: 'Core Computer Science',
    shortTitle: 'Core CS',
    tagline: 'University-grade foundations: DBMS, Operating Systems, Computer Networks, OOP, Architecture, TOC, and Compilers.',
    accent: 'emerald',
    courseCountLabel: '14 subjects',
    topics: [
      'DBMS', 'Operating Systems', 'Computer Networks', 'OOP', 'COA',
      'Theory of Computation', 'Compiler Design', 'Software Engineering',
      'Discrete Math', 'DAA', 'Computer Graphics', 'Distributed Systems',
      'Parallel Computing', 'HCI'
    ],
    courses: [
      {
        id: 'core-dbms-os',
        academyId: 'core-cs',
        title: 'DBMS, Transactions & Indexing',
        subtitle: 'ACID properties, B+ Trees, normalization, MVCC, and query execution plans.',
        difficulty: 'Intermediate',
        duration: '28 hours',
        trackType: 'Core',
        topics: ['ER Modeling', 'Normalization (1NF–BCNF)', 'ACID', 'Isolation Levels', 'B+ Tree Indexing', 'MVCC'],
        lessons: [
          buildStandardLesson(
            'dbms-acid-mvcc',
            'ACID Transactions, Isolation & Deadlocks',
            30,
            'Intermediate',
            'Design reliable multi-user database transactions that survive crashes and concurrent writes.',
            'When transferring money, subtracting from one account and adding to another must succeed together or fail together — never halfway.',
            'Atomicity uses undo/redo logs, Consistency enforces constraints, Isolation shields concurrent reads/writes (Read Committed, Repeatable Read, Serializable), and Durability flushes Write-Ahead Logs (WAL) to disk.',
            'PostgreSQL implements Snapshot Isolation via MVCC (Multi-Version Concurrency Control), eliminating reader-writer locks while requiring attention to write skew anomalies.',
            'E-commerce inventory, banking ledgers, and ticket booking systems lose money without correct isolation levels.',
            'Write-Ahead Log Pipeline',
            [
              { label: 'Begin', detail: 'Assign monotonic transaction ID' },
              { label: 'WAL', detail: 'Append intent to durable log before page write' },
              { label: 'Validate', detail: 'Check row locks / MVCC visibility snapshot' },
              { label: 'Commit', detail: 'fsync commit record & expose atomically' }
            ],
            'Seat-reservation systems use SELECT ... FOR UPDATE or optimistic version columns to avoid double-booking.',
            [
              'Inspect EXPLAIN ANALYZE on a filtered SQL query.',
              'Reproduce a lost update under Read Committed.',
              'Prevent it using atomic conditional UPDATE or row locking.'
            ],
            'sql',
            `BEGIN;\nUPDATE accounts\nSET balance = balance - 500\nWHERE id = 101 AND balance >= 500;\n\nUPDATE accounts\nSET balance = balance + 500\nWHERE id = 202;\nCOMMIT;`,
            'Compare sequential scan vs B-Tree index scan cost in PostgreSQL on 100,000 rows.',
            [
              'Always index foreign keys and high-selectivity WHERE predicates.',
              'Read Committed prevents dirty reads; Repeatable Read prevents non-repeatable reads.'
            ],
            [
              { question: 'Why is a B+ Tree preferred over a binary search tree for disk indexes?', keyAnswer: 'High fan-out keeps tree height tiny (3–4 disk reads for millions of rows) and linked leaf nodes accelerate range scans.' }
            ],
            ['Distributed E-commerce Backend', 'Online Examination System'],
            [
              {
                id: 'q-dbms-1',
                question: 'Which anomaly occurs when two transactions read the same row, compute updates based on it, and overwrite each other?',
                options: ['Dirty read', 'Lost update', 'Syntax error', 'Hash collision'],
                correctIndex: 1,
                explanation: 'A lost update occurs when concurrent writes overwrite each other without proper locking or versioning.'
              }
            ]
          ),
        ],
      },
    ],
  },
  {
    id: 'fullstack',
    number: '04',
    title: 'Full-Stack Development',
    shortTitle: 'Full-Stack',
    tagline: 'End-to-end engineering across HTML/CSS, React, Next.js, Node/Express, Spring Boot, Django, FastAPI, SQL, and Redis.',
    accent: 'violet',
    courseCountLabel: '26 modules',
    topics: [
      'HTML & CSS', 'JavaScript', 'TypeScript', 'React', 'Next.js', 'Angular', 'Vue',
      'Accessibility', 'Node.js', 'Express', 'Spring Boot', 'Django', 'FastAPI',
      'REST APIs', 'Auth & Security', 'MySQL', 'PostgreSQL', 'MongoDB', 'Redis'
    ],
    courses: [
      {
        id: 'fs-rest-security',
        academyId: 'fullstack',
        title: 'Production REST APIs & Security',
        subtitle: 'Design resilient APIs with authentication, rate limiting, validation, and observability.',
        difficulty: 'Intermediate',
        duration: '34 hours',
        trackType: 'Primary',
        topics: ['HTTP Semantics', 'JWT & Sessions', 'RBAC', 'Input Validation', 'Rate Limiting', 'Pagination'],
        lessons: [
          buildStandardLesson(
            'fs-api-validation',
            'Stateless REST Architecture, RBAC & Validation',
            26,
            'Intermediate',
            'Prevent broken access control and malformed payloads on backend endpoints.',
            'Never trust data coming from the browser. Always check who the user is, what they are allowed to touch, and whether the data matches expected rules.',
            'Authenticate with verified tokens or HttpOnly cookies, authorize against resource ownership on the server (RBAC/ABAC), validate schemas strictly, and return consistent HTTP status codes (400/401/403/404/429).',
            'Apply cursor pagination for stable performance, idempotency keys on mutating payment routes, and strict CSP/CORS allowlists.',
            'Broken access control (IDOR) is consistently the #1 web vulnerability in real-world products.',
            'Request Security Pipeline',
            [
              { label: 'Rate Limit', detail: 'Reject abuse before expensive DB calls' },
              { label: 'Authenticate', detail: 'Verify signed identity token' },
              { label: 'Authorize', detail: 'Confirm caller owns resource or holds role' },
              { label: 'Validate', detail: 'Enforce strict typed payload bounds' }
            ],
            'Every edit endpoint in a SaaS workspace verifies orgId ownership before executing an UPDATE.',
            [
              'Extract validated user identity from middleware.',
              'Reject unknown fields and oversized strings.',
              'Query scoped strictly by ownerId.'
            ],
            'typescript',
            `app.patch('/api/projects/:id', requireAuth, async (req, res) => {\n  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';\n  if (title.length < 2 || title.length > 120) {\n    return res.status(400).json({ error: 'Invalid title length.' });\n  }\n  // Server verifies ownership before mutating\n  const updated = await updateIfOwner(req.params.id, req.user.uid, { title });\n  if (!updated) return res.status(404).json({ error: 'Project not found.' });\n  return res.json(updated);\n});`,
            'Add a sliding-window rate limiter middleware returning HTTP 429 with a Retry-After header.',
            [
              '401 means unauthenticated; 403 means authenticated but forbidden.',
              'Always parameterize database queries.'
            ],
            [
              { question: 'What is the difference between HTTP 401 and 403?', keyAnswer: '401 indicates missing/invalid identity; 403 indicates valid identity lacking permission for the resource.' }
            ],
            ['Job Portal', 'Learning Management System'],
            [
              {
                id: 'q-fs-1',
                question: 'Which HTTP status code indicates an authenticated user lacks permission for a resource?',
                options: ['400 Bad Request', '401 Unauthorized', '403 Forbidden', '404 Not Found'],
                correctIndex: 2,
                explanation: '403 Forbidden communicates valid authentication with insufficient authorization.'
              }
            ]
          ),
        ],
      },
    ],
  },
  {
    id: 'ai-ml',
    number: '05',
    title: 'Artificial Intelligence & ML',
    shortTitle: 'AI & ML',
    tagline: 'From linear algebra, NumPy, and classical ML through Transformers, LLMs, RAG, AI agents, and MLOps.',
    accent: 'cyan',
    image: AI_IMAGE,
    courseCountLabel: '30 modules',
    topics: [
      'Math for AI', 'NumPy', 'Pandas', 'Statistics', 'Linear Algebra', 'Probability',
      'Regression', 'Classification', 'Clustering', 'Random Forests', 'Deep Learning',
      'CNN', 'RNN', 'Transformers', 'NLP', 'Computer Vision', 'LLMs', 'RAG',
      'Vector DBs', 'AI Agents', 'MLOps'
    ],
    courses: [
      {
        id: 'ai-rag-systems',
        academyId: 'ai-ml',
        title: 'LLMs, Embeddings & Production RAG',
        subtitle: 'Ground large language models on verified private knowledge with retrieval pipelines.',
        difficulty: 'Advanced',
        duration: '38 hours',
        trackType: 'Primary',
        topics: ['Tokenization', 'Attention Mechanism', 'Embeddings', 'Chunking Strategies', 'Hybrid Search', 'RAG Evaluation'],
        lessons: [
          buildStandardLesson(
            'ai-rag-pipeline',
            'Retrieval-Augmented Generation Architecture',
            34,
            'Advanced',
            'Design grounded AI systems that cite real documents and minimize hallucinations.',
            'Instead of asking an AI to rely only on memory, RAG looks up the exact relevant pages first and hands them to the model to answer accurately.',
            'Documents are chunked with overlap, embedded into dense vectors, indexed alongside BM25 keywords, retrieved via hybrid ranking, and injected into the prompt with explicit grounding instructions.',
            'Evaluate retrieval (Recall@K, MRR) separately from generation (faithfulness, citation accuracy) and apply metadata filtering for multi-tenant access control before vector similarity search.',
            'Enterprise assistants, developer documentation bots, and study tutors require verifiable source citations.',
            'Hybrid RAG Flow',
            [
              { label: 'Ingest', detail: 'Parse, chunk (512 tokens + overlap) & embed' },
              { label: 'Retrieve', detail: 'Combine dense vector + BM25 lexical search' },
              { label: 'Rerank', detail: 'Score top chunks with cross-encoder' },
              { label: 'Generate', detail: 'Synthesize cited answer from grounded context' }
            ],
            'Technical docs assistants answer version-specific API questions using indexed release notes.',
            [
              'Split markdown docs along semantic headings.',
              'Compute cosine similarity between query embedding and chunk vectors.',
              'Constrain system prompt to answer only from supplied excerpts.'
            ],
            'python',
            `import math\n\ndef cosine_similarity(a: list[float], b: list[float]) -> float:\n    dot = sum(x * y for x, y in zip(a, b))\n    norm = math.sqrt(sum(x*x for x in a)) * math.sqrt(sum(y*y for y in b))\n    return dot / norm if norm else 0.0`,
            'Compare Recall@5 between fixed-character chunking and heading-aware chunking on a syllabus PDF.',
            [
              'Never skip tenant/ACL filters during retrieval.',
              'Garbage chunks guarantee poor generation regardless of model size.'
            ],
            [
              { question: 'Why combine BM25 with vector search in RAG?', keyAnswer: 'Vector search captures semantic meaning while BM25 catches exact error codes, IDs, and rare technical terms.' }
            ],
            ['RAG-based Knowledge Assistant', 'AI-powered Career Assistant'],
            [
              {
                id: 'q-ai-1',
                question: 'Which metric measures whether relevant chunks appear in the top K retrieved passages?',
                options: ['Recall@K', 'BLEU', 'Perplexity', 'Epoch Loss'],
                correctIndex: 0,
                explanation: 'Recall@K measures retrieval coverage within the top K results.'
              }
            ]
          ),
        ],
      },
    ],
  },
  {
    id: 'cloud-devops',
    number: '06',
    title: 'Cloud Computing & DevOps',
    shortTitle: 'Cloud & DevOps',
    tagline: 'Linux, AWS, Azure, GCP, Docker, Kubernetes, CI/CD, Terraform, observability, and SRE practices.',
    accent: 'emerald',
    image: CLOUD_IMAGE,
    courseCountLabel: '16 modules',
    topics: [
      'Linux', 'Networking', 'AWS', 'Azure', 'Google Cloud', 'Docker',
      'Kubernetes', 'Jenkins', 'GitHub Actions', 'CI/CD', 'Terraform',
      'Monitoring', 'Logging', 'SRE', 'Cloud Security'
    ],
    courses: [
      {
        id: 'cloud-docker-cicd',
        academyId: 'cloud-devops',
        title: 'Containers, Docker & Automated CI/CD',
        subtitle: 'Ship reproducible builds from local workstation to cloud clusters.',
        difficulty: 'Intermediate',
        duration: '26 hours',
        trackType: 'Core',
        topics: ['Multi-stage Dockerfiles', 'Layer Caching', 'Non-root Containers', 'GitHub Actions', 'Zero-downtime Rollouts'],
        lessons: [
          buildStandardLesson(
            'cloud-multistage',
            'Multi-Stage Docker Builds & Production Security',
            24,
            'Intermediate',
            'Build minimal, fast, non-root container images ready for Kubernetes or Cloud Run.',
            'Shipping your build tools inside a live container wastes space and adds risk. Multi-stage builds leave the tools behind and pack only the finished app.',
            'Use a builder stage to compile TypeScript/Go/Rust, copy only compiled artifacts into an alpine or distroless runtime image, and execute as a non-root UID.',
            'Layer order drives build speed: copy lockfiles and install dependencies before copying application source so CI reuses cached layers.',
            'Smaller images deploy faster, cost less, and shrink the CVE attack surface dramatically.',
            'Two-Stage Container Build',
            [
              { label: 'Builder', detail: 'Install devDeps & compile bundle' },
              { label: 'Prune', detail: 'Drop compilers, caches & secrets' },
              { label: 'Runtime', detail: 'Copy artifact into slim non-root image' },
              { label: 'Verify', detail: 'Attach healthcheck & deploy' }
            ],
            'Node.js API images often shrink from 1.2 GB down to under 180 MB using multi-stage builds.',
            [
              'Pin base image minor versions for reproducibility.',
              'Add .dockerignore to exclude node_modules and .git.',
              'Run USER node before CMD.'
            ],
            'bash',
            `FROM node:22-alpine AS builder\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci\nCOPY . .\nRUN npm run build\n\nFROM node:22-alpine AS runtime\nWORKDIR /app\nENV NODE_ENV=production\nCOPY --from=builder /app/dist ./dist\nUSER node\nCMD ["node", "dist/server.js"]`,
            'Containerize a small Express API with a working /api/health endpoint.',
            [
              'Never bake secrets or .env files into Docker image layers.',
              'Order frequently changing layers last.'
            ],
            [
              { question: 'Why should COPY package*.json precede COPY . .?', keyAnswer: 'Docker caches the npm ci layer so source-code edits skip reinstalling packages.' }
            ],
            ['Cloud Deployment Platform', 'Microservices Application'],
            [
              {
                id: 'q-cloud-1',
                question: 'What is the primary security benefit of running a container as a non-root user?',
                options: ['Faster CPU clock', 'Reduces blast radius if the process is compromised', 'Smaller network packets', 'Automatic TLS'],
                correctIndex: 1,
                explanation: 'Non-root execution limits privileges inside the container and during escape attempts.'
              }
            ]
          ),
        ],
      },
    ],
  },
  {
    id: 'cybersecurity',
    number: '07',
    title: 'Cybersecurity',
    shortTitle: 'Security',
    tagline: 'Network defense, cryptography, OS/web application security, secure coding, SOC operations, and forensics.',
    accent: 'violet',
    courseCountLabel: '12 modules',
    topics: [
      'Network Security', 'Cryptography', 'OS Security', 'Web Security',
      'Secure Coding', 'Ethical Hacking', 'Authorized Pentesting',
      'Vulnerability Assessment', 'Digital Forensics', 'SOC', 'Incident Response', 'Cloud Security'
    ],
    courses: [
      {
        id: 'sec-web-owasp',
        academyId: 'cybersecurity',
        title: 'Application Security & Defensive Coding',
        subtitle: 'Prevent injection, XSS, SSRF, broken auth, and misconfigurations in modern apps.',
        difficulty: 'Intermediate',
        duration: '24 hours',
        trackType: 'Core',
        topics: ['XSS Prevention', 'SQL/NoSQL Injection', 'CSRF', 'SSRF Guards', 'Password Hashing (scrypt/Argon2)', 'Audit Logging'],
        lessons: [
          buildStandardLesson(
            'sec-owasp-basics',
            'Defending Against Injection, XSS & SSRF',
            25,
            'Intermediate',
            'Apply structural defenses that eliminate common web vulnerabilities by design.',
            'Treat every user input as data, never as code. Parameterized queries keep SQL safe, and modern templates escape HTML automatically.',
            'Block command/SQL injection via prepared statements, prevent XSS by avoiding unsafe HTML sinks, and mitigate SSRF with strict HTTPS scheme validation and host allowlists.',
            'Pair input validation with least-privilege database roles, Content Security Policy headers, and tamper-evident audit logging for high-value administrative mutations.',
            'Security failures leak user data, destroy trust, and halt production launches.',
            'Defense-in-Depth Layers',
            [
              { label: 'Boundary', detail: 'Validate types, lengths & URL allowlists' },
              { label: 'Data Layer', detail: 'Parameterized queries & least privilege' },
              { label: 'Render', detail: 'Auto-escaped framework bindings' },
              { label: 'Audit', detail: 'Immutable logs of privileged changes' }
            ],
            'Payment webhooks verify HMAC signatures and reject unsigned replays before touching order state.',
            [
              'Replace concatenated SQL strings with bound parameters.',
              'Validate user-submitted URLs against an allowlist of HTTPS hosts.',
              'Hash passwords with scrypt or Argon2 using unique salts.'
            ],
            'typescript',
            `const ALLOWED_HOSTS = new Set(['freecodecamp.org', 'www.kaggle.com']);\nexport function isAllowedCertUrl(raw: string): boolean {\n  try {\n    const u = new URL(raw);\n    return u.protocol === 'https:' && ALLOWED_HOSTS.has(u.hostname.toLowerCase());\n  } catch {\n    return false;\n  }\n}`,
            'Audit one of your existing API endpoints against auth checks, query parameterization, and URL validation.',
            [
              'Always validate security invariants on the server, never solely in frontend UI.',
              'Hash passwords — never encrypt or store them in plaintext.'
            ],
            [
              { question: 'Why do parameterized queries stop SQL injection?', keyAnswer: 'They separate SQL syntax parsing from user-supplied literal data so input can never alter query structure.' }
            ],
            ['Online Examination System', 'Scalable URL Shortener'],
            [
              {
                id: 'q-sec-1',
                question: 'Which approach prevents SSRF when a backend fetches a user-supplied URL?',
                options: ['Regex for "http"', 'Allowlist verified hostnames & block private IP ranges', 'Client-side validation only', 'Base64 encoding'],
                correctIndex: 1,
                explanation: 'Strict HTTPS scheme checks plus an explicit hostname allowlist block internal metadata/loopback access.'
              }
            ]
          ),
        ],
      },
    ],
  },
  {
    id: 'mobile-dev',
    number: '08',
    title: 'Mobile App Development',
    shortTitle: 'Mobile',
    tagline: 'Native Android (Kotlin, Jetpack Compose), Flutter & Dart, Swift iOS, offline sync, and mobile security.',
    accent: 'cyan',
    courseCountLabel: '12 modules',
    topics: [
      'Android Fundamentals', 'Kotlin', 'Java Android', 'Jetpack Compose',
      'Flutter', 'Dart', 'Swift', 'iOS', 'Mobile UI/UX', 'API Integration',
      'Mobile Security', 'Play Store Deployment'
    ],
    courses: [
      {
        id: 'mob-compose-sync',
        academyId: 'mobile-dev',
        title: 'Android Kotlin, Jetpack Compose & PWA Sync',
        subtitle: 'Share one backend identity across responsive web PWA and native mobile apps.',
        difficulty: 'Intermediate',
        duration: '32 hours',
        trackType: 'Core',
        topics: ['State Hoisting', 'Compose Layouts', 'Coroutines & Flow', 'Shared Auth Identity', 'Offline Caching'],
        lessons: [
          buildStandardLesson(
            'mob-unified-arch',
            'Unified Web & Android Architecture with Shared Auth',
            22,
            'Intermediate',
            'Keep student progress synchronized across Android, iOS, and desktop web using one source of truth.',
            'Log in once on your phone or laptop and pick up the exact same lesson, streak, and coding history without creating two separate accounts.',
            'Use a single backend identity provider (Firebase Auth) and shared database schema across Web PWA and Kotlin/Compose clients, implementing offline persistence caches for resilient mobile study.',
            'Adopt unidirectional data flow (UDF) in Jetpack Compose with immutable StateFlow snapshots mirroring React context patterns on web.',
            'Fragmented student accounts break engagement and double maintenance costs.',
            'Cross-Device Sync Flow',
            [
              { label: 'Identity', detail: 'Unified Firebase Auth UID across platforms' },
              { label: 'Local Cache', detail: 'IndexedDB (PWA) / Room (Android)' },
              { label: 'Cloud DB', detail: 'Single Firestore schema & security rules' },
              { label: 'Sync', detail: 'Optimistic UI with server timestamp reconciliation' }
            ],
            'Students bookmark a lesson on desktop and revise it offline on the bus via mobile cache.',
            [
              'Model LessonProgress identically in TypeScript and Kotlin data classes.',
              'Handle offline states gracefully without clearing progress.'
            ],
            'kotlin',
            `data class LessonProgress(\n  val userId: String,\n  val courseId: String,\n  val lessonId: String,\n  val completed: Boolean,\n  val note: String = ""\n)`,
            'Test installing CSE MASTER as a standalone PWA on Android Chrome or iOS Safari.',
            [
              'One user UID, one course catalog, one security ruleset.',
              'Always provide touch targets >= 44px on mobile.'
            ],
            [
              { question: 'Why should Android and Web share one backend schema?', keyAnswer: 'It prevents duplicate accounts, sync drift, and inconsistent security rules.' }
            ],
            ['Expense Tracker', 'Learning Management System'],
            [
              {
                id: 'q-mob-1',
                question: 'Which architecture pattern keeps Jetpack Compose UI predictable?',
                options: ['Global mutable singletons', 'Unidirectional data flow (UDF)', 'Direct SQL inside composables', 'Hardcoded threads'],
                correctIndex: 1,
                explanation: 'UDF sends events up and immutable state down, minimizing synchronization bugs.'
              }
            ]
          ),
        ],
      },
    ],
  },
  {
    id: 'data-science',
    number: '09',
    title: 'Data Science & Engineering',
    shortTitle: 'Data Science',
    tagline: 'SQL mastery, statistics, analytics dashboards, Power BI, Tableau, Apache Spark, Kafka, Airflow, and ETL pipelines.',
    accent: 'emerald',
    courseCountLabel: '14 modules',
    topics: [
      'Python', 'R', 'SQL', 'Statistics', 'Data Cleaning', 'EDA',
      'Power BI', 'Tableau', 'Apache Spark', 'Apache Kafka',
      'Apache Airflow', 'Data Warehouses', 'ETL/ELT', 'Big Data'
    ],
    courses: [
      {
        id: 'ds-sql-analytics',
        academyId: 'data-science',
        title: 'Analytical SQL & Modern ETL Pipelines',
        subtitle: 'Window functions, CTEs, star schemas, and reliable data warehouse modeling.',
        difficulty: 'Intermediate',
        duration: '24 hours',
        trackType: 'Core',
        topics: ['Window Functions', 'CTEs', 'Partitioning', 'Dimensional Modeling', 'Incremental ETL'],
        lessons: [
          buildStandardLesson(
            'ds-sql-windows',
            'SQL Window Functions for Ranking & Retention',
            26,
            'Intermediate',
            'Compute running totals, rankings, and cohort retention without collapsing rows.',
            'Unlike GROUP BY which squashes rows into one summary, window functions look across neighboring rows while keeping every individual record visible.',
            'Use ROW_NUMBER(), DENSE_RANK(), LAG(), and SUM() OVER (PARTITION BY ... ORDER BY ...) to answer complex analytics and interview SQL problems cleanly.',
            'Partition keys align directly with physical clustering in BigQuery, Snowflake, and Redshift to cut scanned bytes drastically.',
            'Analytical SQL appears in nearly every data, backend, and product-engineering interview.',
            'Window Function Mechanics',
            [
              { label: 'PARTITION BY', detail: 'Split rows into logical cohorts' },
              { label: 'ORDER BY', detail: 'Sequence rows chronologically or by score' },
              { label: 'FRAME', detail: 'Compute rolling average or cumulative sum' }
            ],
            'Find the top 3 highest-scoring students inside every graduating department.',
            [
              'Write a CTE computing DENSE_RANK() partitioned by department.',
              'Filter WHERE rnk <= 3 in the outer query.'
            ],
            'sql',
            `WITH ranked AS (\n  SELECT user_id, track, score,\n         DENSE_RANK() OVER (PARTITION BY track ORDER BY score DESC) AS rnk\n  FROM assessment_results\n)\nSELECT user_id, track, score\nFROM ranked\nWHERE rnk <= 3;`,
            'Compute a 7-day moving average of daily coding submissions using ROWS BETWEEN 6 PRECEDING AND CURRENT ROW.',
            [
              'RANK leaves gaps after ties; DENSE_RANK does not.',
              'Filter window outputs via a CTE or subquery.'
            ],
            [
              { question: 'What is the difference between RANK() and DENSE_RANK()?', keyAnswer: 'After a tie for 1st, RANK() jumps to 3 while DENSE_RANK() assigns 2.' }
            ],
            ['Real-time Analytics Platform', 'Expense Tracker'],
            [
              {
                id: 'q-ds-1',
                question: 'Which clause divides the result set into independent buckets before applying a window function?',
                options: ['GROUP BY', 'PARTITION BY', 'HAVING', 'UNION'],
                correctIndex: 1,
                explanation: 'PARTITION BY groups rows for the window computation without collapsing individual rows.'
              }
            ]
          ),
        ],
      },
    ],
  },
  {
    id: 'systems-emerging',
    number: '10',
    title: 'Systems & Emerging Tech',
    shortTitle: 'Systems & Tech',
    tagline: 'Computer architecture, embedded systems, IoT, blockchain fundamentals, quantum computing, HPC, and edge computing.',
    accent: 'violet',
    courseCountLabel: '9 modules',
    topics: [
      'Computer Architecture', 'Embedded Systems', 'IoT', 'Blockchain',
      'Quantum Computing', 'Distributed Computing', 'Parallel Programming',
      'High-Performance Computing', 'Edge Computing'
    ],
    courses: [
      {
        id: 'sys-distributed-basics',
        academyId: 'systems-emerging',
        title: 'Parallel & Distributed Systems Fundamentals',
        subtitle: 'Latency, consensus, fault tolerance, replication, and hardware-aware performance.',
        difficulty: 'Advanced',
        duration: '22 hours',
        trackType: 'Specialized',
        topics: ['CAP Theorem', 'Logical Clocks', 'Consensus (Raft)', 'Edge vs Cloud', 'SIMD & Cache Lines'],
        lessons: [
          buildStandardLesson(
            'sys-cap-raft',
            'Network Partitions, Consistency & CAP Trade-offs',
            28,
            'Advanced',
            'Reason rigorously about availability vs consistency when networks drop packets.',
            'When two servers cannot talk to each other, you must choose whether to pause and stay strictly accurate, or keep answering with possibly stale data.',
            'During a partition (P), systems trade off Linearizability/Consistency (CP, e.g. etcd/Raft) against Availability (AP, e.g. Cassandra/Dynamo-style eventual consistency).',
            'Under normal operation, PACELC extends the model to latency vs consistency trade-offs across geo-replicated datacenters.',
            'Every large-scale backend engineer makes explicit consistency choices for payments vs feeds.',
            'CAP Decision Matrix',
            [
              { label: 'Healthy Network', detail: 'Optimize latency & replication quorum' },
              { label: 'Partition Occurs', detail: 'Nodes lose heartbeat connectivity' },
              { label: 'CP Choice', detail: 'Reject stale writes (ledgers, locks)' },
              { label: 'AP Choice', detail: 'Serve locally & reconcile later (feeds, caches)' }
            ],
            'Social likes tolerate eventual consistency; bank withdrawals demand strict linearizability.',
            [
              'Identify quorum formula: R + W > N for strong read overlap.',
              'Trace split-brain prevention using Raft leader election terms.'
            ],
            'text',
            `Quorum Overlap Rule (N replicas):\n  W + R > N  ==>  Every read observes at least one latest write.\nExample: N = 3, W = 2, R = 2  (2 + 2 > 3)`,
            'Classify 5 real apps (banking, DNS, cart, chat, metrics) into CP vs AP with rationale.',
            [
              'Partitions are inevitable in real networks — you never "skip P".',
              'Use idempotent retries to handle at-least-once delivery.'
            ],
            [
              { question: 'Why is a quorum write W=2, R=2 with N=3 fault-tolerant?', keyAnswer: 'One node can fail while reads and writes still succeed and overlap on at least one up-to-date replica.' }
            ],
            ['Distributed E-commerce Backend', 'Real-time Chat Application'],
            [
              {
                id: 'q-sys-1',
                question: 'With N = 5 replicas, which (W, R) quorum ensures reads overlap writes?',
                options: ['W=1, R=2', 'W=2, R=2', 'W=3, R=3', 'W=1, R=4'],
                correctIndex: 2,
                explanation: 'W + R = 6 > 5 guarantees intersection on at least one replica.'
              }
            ]
          ),
        ],
      },
    ],
  },
  {
    id: 'system-design',
    number: '11',
    title: 'Software Architecture & System Design',
    shortTitle: 'System Design',
    tagline: 'SOLID principles, design patterns, LLD, HLD, caching, message queues, load balancing, and reliability.',
    accent: 'cyan',
    courseCountLabel: '14 modules',
    topics: [
      'SOLID Principles', 'Design Patterns', 'Low-Level Design (LLD)',
      'High-Level Design (HLD)', 'OOD', 'API Architecture', 'DB Sharding',
      'Caching', 'Message Queues', 'Load Balancing', 'Scalability', 'Reliability'
    ],
    courses: [
      {
        id: 'sd-hld-mastery',
        academyId: 'system-design',
        title: 'High-Level Design & Scalability Blueprints',
        subtitle: 'Estimate traffic, eliminate bottlenecks, and design durable distributed architectures.',
        difficulty: 'Advanced',
        duration: '30 hours',
        trackType: 'Primary',
        topics: ['Back-of-the-Envelope Math', 'CDN & Caching', 'Consistent Hashing', 'Rate Limiters', 'Async Queues', 'Observability'],
        lessons: [
          buildStandardLesson(
            'sd-url-shortener',
            'Designing a Scalable URL Shortener',
            32,
            'Advanced',
            'Walk through a complete HLD interview blueprint from requirements to failure recovery.',
            'Turning a long link into a tiny code sounds simple until millions of users click links every minute. You need fast lookups, unique short codes, and smart caching.',
            'Separate read-heavy redirect traffic (100:1 read/write ratio) behind Redis cache + CDN. Generate unique IDs via Snowflake/counter + Base62 encoding to avoid collisions.',
            'Partition storage by short-code hash, emit click analytics asynchronously via Kafka to avoid slowing 302 redirects, and monitor P99 latency across edge POPs.',
            'This canonical design tests capacity math, caching, ID generation, sharding, and async decoupling together.',
            'URL Shortener Architecture',
            [
              { label: 'Client / Edge', detail: 'DNS -> CDN -> L7 Load Balancer' },
              { label: 'API Service', detail: 'Stateless redirect & create nodes' },
              { label: 'Cache / DB', detail: 'Redis hot links + sharded KV/Postgres' },
              { label: 'Analytics', detail: 'Async queue -> click aggregation store' }
            ],
            'Link shorteners choose 302 temporary redirects when real-time click analytics matter over browser caching.',
            [
              'Calculate QPS: 10M writes/month ≈ 4 writes/s, 400 reads/s (peaks 5x).',
              'Choose 7-character Base62 keyspace (62^7 ≈ 3.5 trillion unique links).',
              'Cache hot 20% links with LRU eviction.'
            ],
            'javascript',
            `const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';\nfunction encodeBase62(id) {\n  if (id === 0) return '0';\n  let out = '';\n  let n = id;\n  while (n > 0) {\n    out = ALPHABET[n % 62] + out;\n    n = Math.floor(n / 62);\n  }\n  return out;\n}`,
            'Build the full specification in Project Lab under "Scalable URL Shortener".',
            [
              '301 caches permanently on browser (lower server load); 302 routes through backend (accurate analytics).',
              'Always quantify read/write ratio first.'
            ],
            [
              { question: 'Why choose Base62 instead of Base64 for short URLs?', keyAnswer: 'Base62 contains only alphanumeric characters, avoiding URL-unsafe + and / symbols.' }
            ],
            ['Scalable URL Shortener'],
            [
              {
                id: 'q-sd-1',
                question: 'Which HTTP redirect enables accurate click analytics on every user visit?',
                options: ['301 Moved Permanently', '302 Found (Temporary)', '204 No Content', '404 Not Found'],
                correctIndex: 1,
                explanation: '302 prevents browsers from caching the redirect permanently, so requests hit your analytics pipeline.'
              }
            ]
          ),
        ],
      },
    ],
  },
  {
    id: 'career-placement',
    number: '12',
    title: 'Career & Placement Preparation',
    shortTitle: 'Career Prep',
    tagline: 'Aptitude, logical reasoning, verbal ability, resume engineering, GitHub portfolios, and mock interviews.',
    accent: 'emerald',
    courseCountLabel: '13 tracks',
    topics: [
      'Quantitative Aptitude', 'Logical Reasoning', 'Verbal Ability',
      'Coding Assessments', 'Technical Interviews', 'HR Interviews',
      'Resume Engineering', 'LinkedIn Optimization', 'GitHub Portfolio',
      'Mock Interviews', 'Group Discussion', 'Internships', 'Placement Strategy'
    ],
    courses: [
      {
        id: 'cp-resume-interview',
        academyId: 'career-placement',
        title: 'Engineering Resume, Portfolio & Behavioral Mastery',
        subtitle: 'Turn real shipped projects into interview callbacks and clear communication.',
        difficulty: 'Beginner',
        duration: '18 hours',
        trackType: 'Primary',
        topics: ['Impact Bullets (XYZ)', 'ATS Clarity', 'GitHub READMEs', 'STAR Behavioral Method', 'Internship Strategy'],
        lessons: [
          buildStandardLesson(
            'cp-xyz-bullets',
            'Writing High-Signal Engineering Resume Bullets',
            20,
            'Beginner',
            'Communicate engineering impact clearly using verifiable technical outcomes.',
            'Saying "worked on a website" tells recruiters nothing. State what you built, how you built it, and the real measurable result.',
            'Apply the XYZ formula: Accomplished [X] as measured by [Y] by doing [Z]. Link live demos and clean GitHub repositories with architecture diagrams and setup instructions.',
            'Tailor project ordering to the role (backend APIs, ML pipelines, or systems tools) and never fabricate metrics, users, or experience.',
            'Recruiters spend under 10 seconds scanning a resume before deciding whether to advance to an assessment.',
            'Resume Signal Structure',
            [
              { label: 'Header', detail: 'Name, email, GitHub, LinkedIn, Portfolio' },
              { label: 'Skills', detail: 'Grouped by depth (Languages, Frameworks, Cloud)' },
              { label: 'Projects', detail: '2–3 deployed projects with architecture & tests' },
              { label: 'Coursework', detail: 'DSA, DBMS, OS, CN, System Design' }
            ],
            'Replacing "Built an expense app" with "Engineered a React/Firebase expense tracker supporting offline PWA caching and automated CSV export".',
            [
              'Keep fresher resumes to one crisp single-column PDF.',
              'Write honest, reproducible benchmarks only.',
              'Include architecture diagram + tests in every pinned repo.'
            ],
            'markdown',
            `## Project Bullet Template\n- Built a [system] using [stack] to solve [problem], reducing [real measured bottleneck] by [verified measurement] and adding [automated tests / CI].`,
            'Rewrite 2 project bullets honestly and validate them using the AI Personal Learning Assistant in Interview mode.',
            [
              'One page, crisp typography, zero skill progress bars.',
              'Be ready to defend every line you write in a technical deep dive.'
            ],
            [
              { question: 'What is the STAR method for behavioral rounds?', keyAnswer: 'Situation, Task, Action, and Result — focusing 60% of the answer on your concrete Action.' }
            ],
            ['Personal Portfolio'],
            [
              {
                id: 'q-cp-1',
                question: 'Which section of a fresher software engineering resume carries the strongest signal when internships are limited?',
                options: ['Hobbies', 'Deployed technical projects with clean GitHub repos', 'Self-rated star bars', 'Objective paragraph'],
                correctIndex: 1,
                explanation: 'Deployed, tested projects demonstrate real engineering execution better than self-ratings.'
              }
            ]
          ),
        ],
      },
    ],
  },
];

export const ALL_COURSES: Course[] = ACADEMIES.flatMap((a) => a.courses);
