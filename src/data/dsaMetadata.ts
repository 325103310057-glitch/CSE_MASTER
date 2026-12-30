import type { CodingProblem } from './problems';

export type ImportanceTier =
  | 'Must Solve'
  | 'Highly Important'
  | 'Important Practice'
  | 'Advanced Challenge'
  | 'Additional Practice';

export interface ImportanceMeta {
  id: ImportanceTier;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
}

export const IMPORTANCE_TIERS: ImportanceMeta[] = [
  {
    id: 'Must Solve',
    label: 'Must Solve – Interview Essential',
    shortLabel: 'Must Solve',
    description: 'Core foundational problems representing primary interview patterns across product and service engineering tracks.',
    badgeClass: 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300',
  },
  {
    id: 'Highly Important',
    label: 'Highly Important',
    shortLabel: 'High Priority',
    description: 'Frequently tested algorithmic patterns and data structure invariants that unlock classes of related problems.',
    badgeClass: 'border-cyan-500/40 bg-cyan-950/40 text-cyan-300',
  },
  {
    id: 'Important Practice',
    label: 'Important Practice',
    shortLabel: 'Important',
    description: 'Strengthens fluency in core topics, edge-case handling, and clean implementation.',
    badgeClass: 'border-slate-600/60 bg-slate-800/70 text-slate-200',
  },
  {
    id: 'Advanced Challenge',
    label: 'Advanced Challenge',
    shortLabel: 'Advanced',
    description: 'Complex multi-step reasoning, Hard optimization bounds, and advanced graph/DP formulations.',
    badgeClass: 'border-violet-500/40 bg-violet-950/40 text-violet-300',
  },
  {
    id: 'Additional Practice',
    label: 'Additional Practice',
    shortLabel: 'Additional',
    description: 'Supplementary exercises for breadth, repetition, and comprehensive topic reinforcement.',
    badgeClass: 'border-slate-700 bg-slate-900/70 text-slate-400',
  },
];

export const IMPORTANCE_BY_ID: Record<ImportanceTier, ImportanceMeta> = Object.fromEntries(
  IMPORTANCE_TIERS.map((t) => [t.id, t])
) as Record<ImportanceTier, ImportanceMeta>;

// Documented priority classification based on classic Blind 75 / NeetCode / CS curriculum pattern coverage.
// Note: These classifications do NOT claim proprietary company frequency statistics.
const MUST_SOLVE_IDS = new Set([
  'two-sum',
  'best-time-buy-sell-stock',
  'valid-parentheses',
  'reverse-linked-list',
  'bt-level-order',
  'number-of-islands',
  'course-schedule',
  'coin-change',
  'three-sum',
  'longest-substring',
  'maximum-subarray',
  'contains-duplicate',
  'merge-two-sorted-lists',
  'linked-list-cycle',
  'binary-search',
  'search-rotated-array',
  'climbing-stairs',
  'house-robber',
  'validate-bst',
  'lca-bst',
  'product-except-self',
  'valid-anagram',
  'valid-palindrome',
  'max-depth-binary-tree',
  'invert-binary-tree',
]);

const HIGHLY_IMPORTANT_IDS = new Set([
  'group-anagrams',
  'top-k-frequent',
  'longest-consecutive-sequence',
  'container-most-water',
  'longest-repeating-character-replacement',
  'find-min-rotated-array',
  'min-stack',
  'daily-temperatures',
  'remove-nth-from-end',
  'add-two-numbers',
  'clone-graph',
  'rotting-oranges',
  'pacific-atlantic',
  'longest-increasing-subsequence',
  'longest-common-subsequence',
  'subsets',
  'permutations',
  'combination-sum',
  'word-search',
  'implement-trie',
  'diameter-binary-tree',
  'network-delay-time',
  'merge-intervals',
  'insert-interval',
  'subarray-sum-equals-k',
  'redundant-connection',
  'number-of-provinces',
  'rotate-image',
  'spiral-matrix',
  'sql-second-highest-salary',
  'sql-combine-two-tables',
]);

const ADVANCED_CHALLENGE_IDS = new Set([
  'trapping-rain-water',
  'minimum-window-substring',
  'largest-rectangle-histogram',
  'merge-k-sorted-lists',
  'bt-max-path-sum',
  'word-ladder',
  'n-queens',
  'median-two-sorted-arrays',
  'alien-dictionary',
  'cheapest-flights-k-stops',
]);

export type ExtendedCodingProblem = CodingProblem & {
  importance?: ImportanceTier;
  extraTopics?: string[];
  verifiedCompanyTags?: string[];
  sourceLabel?: string;
  sourceVerified?: boolean;
};

export function getProblemImportance(problem: ExtendedCodingProblem): ImportanceTier {
  if (problem.importance && IMPORTANCE_BY_ID[problem.importance]) return problem.importance;
  if (MUST_SOLVE_IDS.has(problem.id)) return 'Must Solve';
  if (ADVANCED_CHALLENGE_IDS.has(problem.id) || problem.difficulty === 'Hard') return 'Advanced Challenge';
  if (HIGHLY_IMPORTANT_IDS.has(problem.id)) return 'Highly Important';
  if (problem.difficulty === 'Medium') return 'Important Practice';
  return 'Additional Practice';
}

export const ALL_34_DSA_TOPICS = [
  'Arrays',
  'Strings',
  'Hashing',
  'Two Pointers',
  'Sliding Window',
  'Prefix Sum',
  'Binary Search',
  'Sorting',
  'Recursion',
  'Backtracking',
  'Linked Lists',
  'Stacks',
  'Queues',
  'Trees',
  'Binary Search Trees',
  'Heaps',
  'Priority Queues',
  'Graphs',
  'BFS',
  'DFS',
  'Dynamic Programming',
  'Greedy Algorithms',
  'Tries',
  'Bit Manipulation',
  'Intervals',
  'Monotonic Stack',
  'Disjoint Set Union',
  'Topological Sorting',
  'Shortest Path Algorithms',
  'Advanced Graph Algorithms',
  'Mathematical Algorithms',
  'Number Theory',
  'Matrix Problems',
  'Database & SQL Problems',
] as const;

export function getProblemTopics(problem: ExtendedCodingProblem): string[] {
  const tags = new Set<string>([problem.topic, ...(problem.extraTopics || [])]);
  const t = problem.topic;
  const hay = `${problem.title} ${problem.pattern} ${problem.description}`.toLowerCase();

  if (t === 'Hash Maps & Hash Sets') tags.add('Hashing');
  if (t === 'Prefix Sums') tags.add('Prefix Sum');
  if (t === 'Heaps & Priority Queues') {
    tags.add('Heaps');
    tags.add('Priority Queues');
  }
  if (t === 'BFS & DFS') {
    tags.add('BFS');
    tags.add('DFS');
  }
  if (hay.includes('topological') || hay.includes("kahn's") || problem.id === 'course-schedule') {
    tags.add('Topological Sorting');
    tags.add('Graphs');
  }
  if (hay.includes('dijkstra') || hay.includes('shortest path') || problem.id === 'network-delay-time') {
    tags.add('Shortest Path Algorithms');
    tags.add('Graphs');
  }
  if (hay.includes('union-find') || hay.includes('disjoint set')) {
    tags.add('Disjoint Set Union');
    tags.add('Graphs');
  }
  if (hay.includes('matrix') || hay.includes('grid') || hay.includes('m × n') || problem.id === 'number-of-islands') {
    tags.add('Matrix Problems');
  }
  if (hay.includes('bfs') || hay.includes('level order') || hay.includes('rotting')) tags.add('BFS');
  if (hay.includes('dfs') || hay.includes('flood-fill')) tags.add('DFS');
  if (hay.includes('monotonic stack') || problem.id === 'daily-temperatures' || problem.id === 'largest-rectangle-histogram') {
    tags.add('Monotonic Stack');
    tags.add('Stacks');
  }
  if (hay.includes('sql') || t === 'Database & SQL Problems') tags.add('Database & SQL Problems');
  return Array.from(tags);
}

// Additional canonical problems covering DSU, Topological Sort, Shortest Path, Matrix, Math/Number Theory, and SQL
const lc = (slug: string) => `https://leetcode.com/problems/${slug}/`;
const stubJs = (fn: string, args: string, note: string) => `function ${fn}(${args}) {\n  // ${note}\n  \n}\n`;
const stubPy = (fn: string, args: string) => `def ${fn}(${args}):\n    # Write your solution here\n    pass\n`;

export const EXTRA_TOPIC_PROBLEMS: ExtendedCodingProblem[] = [
  {
    id: 'redundant-connection',
    leetcodeNumber: 684,
    leetcodeUrl: lc('redundant-connection'),
    title: 'Redundant Connection',
    difficulty: 'Medium',
    topic: 'Disjoint Set Union',
    extraTopics: ['Graphs'],
    pattern: 'Union-Find Cycle Detection',
    importance: 'Highly Important',
    sourceLabel: 'Official LeetCode',
    sourceVerified: true,
    description: 'Given an undirected graph formed by adding one redundant edge to a tree of n nodes, return the edge that can be removed so the result is a tree. Return the last occurring edge if multiple answers exist.',
    inputFormat: 'edges: number[][]',
    outputFormat: 'number[]',
    examples: [{ input: 'edges = [[1,2],[1,3],[2,3]]', output: '[2,3]' }],
    constraints: ['n == edges.length', '3 <= n <= 1000'],
    hints: ['Process edges one by one with Disjoint Set Union (Union-Find).', 'The first edge connecting two already-connected nodes forms the cycle.'],
    editorial: {
      approach: 'Use Union-Find with path compression and union by rank; return the first edge where find(u) === find(v).',
      complexity: 'Time: O(n · α(n)) · Space: O(n)',
      keyInsight: 'A tree has no cycles; the extra edge joins two nodes already in the same component.',
    },
    functionName: 'solve',
    starterCode: { javascript: stubJs('solve', 'edges', 'Return the redundant edge using Union-Find'), python: stubPy('find_redundant_connection', 'edges') },
    testCases: [{ id: 't1', inputLabel: '[[1,2],[1,3],[2,3]]', args: [[[1, 2], [1, 3], [2, 3]]], expected: [2, 3] }],
  },
  {
    id: 'number-of-provinces',
    leetcodeNumber: 547,
    leetcodeUrl: lc('number-of-provinces'),
    title: 'Number of Provinces',
    difficulty: 'Medium',
    topic: 'Disjoint Set Union',
    extraTopics: ['DFS', 'Graphs', 'Matrix Problems'],
    pattern: 'Connected Components',
    importance: 'Highly Important',
    sourceLabel: 'Official LeetCode',
    sourceVerified: true,
    description: 'Given an n × n adjacency matrix isConnected where isConnected[i][j] = 1 indicates cities i and j are directly connected, return the total number of provinces (connected components).',
    inputFormat: 'isConnected: number[][]',
    outputFormat: 'integer',
    examples: [{ input: '[[1,1,0],[1,1,0],[0,0,1]]', output: '2' }],
    constraints: ['1 <= n <= 200', 'Symmetric adjacency matrix'],
    hints: ['Count distinct parents using Disjoint Set Union or run DFS from each unvisited city.'],
    editorial: {
      approach: 'Initialize n components and union every (i, j) pair where isConnected[i][j] === 1.',
      complexity: 'Time: O(n^2) · Space: O(n)',
      keyInsight: 'Each union between distinct components reduces province count by 1.',
    },
    functionName: 'solve',
    starterCode: { javascript: stubJs('solve', 'isConnected', 'Count connected components'), python: stubPy('find_circle_num', 'is_connected') },
    testCases: [{ id: 't1', inputLabel: '[[1,1,0],[1,1,0],[0,0,1]]', args: [[[1, 1, 0], [1, 1, 0], [0, 0, 1]]], expected: 2 }],
  },
  {
    id: 'course-schedule-ii',
    leetcodeNumber: 210,
    leetcodeUrl: lc('course-schedule-ii'),
    title: 'Course Schedule II',
    difficulty: 'Medium',
    topic: 'Topological Sorting',
    extraTopics: ['Graphs', 'BFS', 'Queues'],
    pattern: "Kahn's Algorithm",
    importance: 'Highly Important',
    sourceLabel: 'Official LeetCode',
    sourceVerified: true,
    description: 'Return any valid ordering of courses to finish all numCourses given prerequisite pairs [a, b] (take b before a), or return an empty array if impossible.',
    inputFormat: 'numCourses: integer, prerequisites: number[][]',
    outputFormat: 'number[]',
    examples: [{ input: 'numCourses = 2, prerequisites = [[1,0]]', output: '[0,1]' }],
    constraints: ['1 <= numCourses <= 2000'],
    hints: ['Maintain an in-degree array and enqueue all courses with in-degree 0.'],
    editorial: {
      approach: "Standard Kahn's BFS topological ordering; if result length !== numCourses, return [].",
      complexity: 'Time: O(V + E) · Space: O(V + E)',
      keyInsight: 'Cycle exists iff fewer than V nodes reach in-degree zero.',
    },
    functionName: 'solve',
    starterCode: { javascript: stubJs('solve', 'numCourses, prerequisites', 'Return topological order or []'), python: stubPy('find_order', 'num_courses, prerequisites') },
    testCases: [{ id: 't1', inputLabel: '2, [[1,0]]', args: [2, [[1, 0]]], expected: [0, 1] }],
  },
  {
    id: 'cheapest-flights-k-stops',
    leetcodeNumber: 787,
    leetcodeUrl: lc('cheapest-flights-within-k-stops'),
    title: 'Cheapest Flights Within K Stops',
    difficulty: 'Medium',
    topic: 'Shortest Path Algorithms',
    extraTopics: ['Graphs', 'BFS', 'Dynamic Programming'],
    pattern: 'Bounded Bellman-Ford',
    importance: 'Advanced Challenge',
    sourceLabel: 'Official LeetCode',
    sourceVerified: true,
    description: 'Given n cities, directed weighted flights [from, to, price], source src, destination dst, and integer k, return the cheapest price with at most k intermediate stops, or -1 if unreachable.',
    inputFormat: 'n, flights, src, dst, k',
    outputFormat: 'integer',
    examples: [{ input: 'n=3, flights=[[0,1,100],[1,2,100],[0,2,500]], src=0, dst=2, k=1', output: '200' }],
    constraints: ['0 <= k < n'],
    hints: ['Run k + 1 relaxations of Bellman-Ford copying distances from the previous round.'],
    editorial: {
      approach: 'Layered Bellman-Ford relaxes each edge using a snapshot array so paths never exceed k + 1 edges in one iteration.',
      complexity: 'Time: O(k · E) · Space: O(V)',
      keyInsight: 'Using the prior iteration snapshot enforces the exact stop limit.',
    },
    functionName: 'solve',
    starterCode: { javascript: stubJs('solve', 'n, flights, src, dst, k', 'Compute min price with at most k stops'), python: stubPy('find_cheapest_price', 'n, flights, src, dst, k') },
    testCases: [{ id: 't1', inputLabel: '3, flights, 0, 2, 1', args: [3, [[0, 1, 100], [1, 2, 100], [0, 2, 500]], 0, 2, 1], expected: 200 }],
  },
  {
    id: 'rotate-image',
    leetcodeNumber: 48,
    leetcodeUrl: lc('rotate-image'),
    title: 'Rotate Image',
    difficulty: 'Medium',
    topic: 'Matrix Problems',
    extraTopics: ['Arrays'],
    pattern: 'Transpose + Row Reverse',
    importance: 'Highly Important',
    sourceLabel: 'Official LeetCode',
    sourceVerified: true,
    description: 'Rotate an n × n 2D matrix by 90 degrees clockwise in-place (return the rotated matrix).',
    inputFormat: 'matrix: number[][]',
    outputFormat: 'number[][]',
    examples: [{ input: '[[1,2,3],[4,5,6],[7,8,9]]', output: '[[7,4,1],[8,5,2],[9,6,3]]' }],
    constraints: ['n == matrix.length == matrix[i].length', '1 <= n <= 20'],
    hints: ['Transpose across the main diagonal, then reverse every row.'],
    editorial: {
      approach: 'Swap (i, j) with (j, i) for j > i, then reverse each row in-place.',
      complexity: 'Time: O(n^2) · Space: O(1)',
      keyInsight: 'Transpose + horizontal flip equals a 90° clockwise rotation.',
    },
    functionName: 'solve',
    starterCode: { javascript: stubJs('solve', 'matrix', 'Rotate n x n matrix 90 degrees clockwise'), python: stubPy('rotate', 'matrix') },
    testCases: [{ id: 't1', inputLabel: '3x3 matrix', args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], expected: [[7, 4, 1], [8, 5, 2], [9, 6, 3]] }],
  },
  {
    id: 'spiral-matrix',
    leetcodeNumber: 54,
    leetcodeUrl: lc('spiral-matrix'),
    title: 'Spiral Matrix',
    difficulty: 'Medium',
    topic: 'Matrix Problems',
    extraTopics: ['Arrays'],
    pattern: 'Boundary Shrinking',
    importance: 'Highly Important',
    sourceLabel: 'Official LeetCode',
    sourceVerified: true,
    description: 'Given an m × n matrix, return all elements in clockwise spiral order.',
    inputFormat: 'matrix: number[][]',
    outputFormat: 'number[]',
    examples: [{ input: '[[1,2,3],[4,5,6],[7,8,9]]', output: '[1,2,3,6,9,8,7,4,5]' }],
    constraints: ['1 <= m, n <= 10'],
    hints: ['Track top, bottom, left, right boundaries and shrink after traversing each edge.'],
    editorial: {
      approach: 'Peel outer ring edge by edge while checking boundary overlap before bottom/left passes.',
      complexity: 'Time: O(m · n) · Space: O(1) extra',
      keyInsight: 'Re-check top <= bottom and left <= right to avoid duplicate single-row/column scans.',
    },
    functionName: 'solve',
    starterCode: { javascript: stubJs('solve', 'matrix', 'Return elements in spiral order'), python: stubPy('spiral_order', 'matrix') },
    testCases: [{ id: 't1', inputLabel: '3x3 matrix', args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], expected: [1, 2, 3, 6, 9, 8, 7, 4, 5] }],
  },
  {
    id: 'count-primes',
    leetcodeNumber: 204,
    leetcodeUrl: lc('count-primes'),
    title: 'Count Primes (Sieve of Eratosthenes)',
    difficulty: 'Medium',
    topic: 'Number Theory',
    extraTopics: ['Mathematical Algorithms'],
    pattern: 'Sieve of Eratosthenes',
    importance: 'Important Practice',
    sourceLabel: 'Official LeetCode',
    sourceVerified: true,
    description: 'Return the number of prime numbers that are strictly less than a non-negative integer n.',
    inputFormat: 'n: integer',
    outputFormat: 'integer',
    examples: [{ input: 'n = 10', output: '4', explanation: 'Primes less than 10 are 2, 3, 5, 7.' }],
    constraints: ['0 <= n <= 5 * 10^6'],
    hints: ['Mark multiples of each prime p starting from p * p up to n.'],
    editorial: {
      approach: 'Sieve of Eratosthenes marks composite integers in O(n log log n) time.',
      complexity: 'Time: O(n log log n) · Space: O(n)',
      keyInsight: 'Any composite < p^2 already has a smaller prime factor.',
    },
    functionName: 'solve',
    starterCode: { javascript: stubJs('solve', 'n', 'Count primes strictly less than n'), python: stubPy('count_primes', 'n') },
    testCases: [{ id: 't1', inputLabel: '10', args: [10], expected: 4 }, { id: 't2', inputLabel: '0', args: [0], expected: 0 }],
  },
  {
    id: 'pow-x-n',
    leetcodeNumber: 50,
    leetcodeUrl: lc('powx-n'),
    title: 'Pow(x, n) – Fast Exponentiation',
    difficulty: 'Medium',
    topic: 'Mathematical Algorithms',
    extraTopics: ['Number Theory', 'Recursion'],
    pattern: 'Binary Exponentiation',
    importance: 'Important Practice',
    sourceLabel: 'Official LeetCode',
    sourceVerified: true,
    description: 'Implement pow(x, n), which calculates x raised to the integer power n in O(log |n|) time.',
    inputFormat: 'x: number, n: integer',
    outputFormat: 'number',
    examples: [{ input: 'x = 2, n = 10', output: '1024' }],
    constraints: ['-100 < x < 100', '-2^31 <= n <= 2^31 - 1'],
    hints: ['If n is negative, invert x and negate n; square x and halve n each step.'],
    editorial: {
      approach: 'Binary exponentiation multiplies result when current bit of exponent is 1.',
      complexity: 'Time: O(log |n|) · Space: O(1) iterative',
      keyInsight: 'x^n = (x^2)^(n/2) reduces linear multiplications to logarithmic steps.',
    },
    functionName: 'solve',
    starterCode: { javascript: stubJs('solve', 'x, n', 'Compute x^n using binary exponentiation'), python: stubPy('my_pow', 'x, n') },
    testCases: [{ id: 't1', inputLabel: '2, 10', args: [2, 10], expected: 1024 }],
  },
  {
    id: 'sql-combine-two-tables',
    leetcodeNumber: 175,
    leetcodeUrl: lc('combine-two-tables'),
    title: 'Combine Two Tables (LEFT JOIN)',
    difficulty: 'Easy',
    topic: 'Database & SQL Problems',
    pattern: 'LEFT OUTER JOIN',
    importance: 'Highly Important',
    sourceLabel: 'Official LeetCode',
    sourceVerified: true,
    description: 'Report firstName, lastName, city, and state for every person in the Person table, keeping rows with NULL address fields if no match exists in Address. Try writing an equivalent LEFT JOIN inside the SQL tab (e.g., departments LEFT JOIN employees).',
    inputFormat: 'SQL Schema (Person, Address)',
    outputFormat: 'Result Table',
    examples: [{ input: 'Person left joined with Address on personId', output: 'Rows preserving unmatched persons with NULL city/state' }],
    constraints: ['Use LEFT JOIN, not INNER JOIN'],
    hints: ['INNER JOIN drops people without addresses — use LEFT JOIN.'],
    editorial: {
      approach: 'SELECT p.firstName, p.lastName, a.city, a.state FROM Person p LEFT JOIN Address a ON p.personId = a.personId;',
      complexity: 'Relational Join (indexed on personId)',
      keyInsight: 'LEFT JOIN preserves all rows from the primary table regardless of foreign matches.',
    },
    functionName: 'solve',
    starterCode: {
      sql: `-- Practice equivalent LEFT JOIN on the built-in SQLite sandbox\nSELECT d.dept_name, e.emp_name, e.salary\nFROM departments d\nLEFT JOIN employees e ON e.dept_id = d.dept_id\nORDER BY d.dept_name, e.salary DESC;\n`,
      javascript: stubJs('solve', 'persons, addresses', 'Practice LEFT JOIN logic in JS'),
    },
    testCases: [],
  },
  {
    id: 'sql-second-highest-salary',
    leetcodeNumber: 176,
    leetcodeUrl: lc('second-highest-salary'),
    title: 'Second Highest Salary',
    difficulty: 'Medium',
    topic: 'Database & SQL Problems',
    pattern: 'Subquery / LIMIT OFFSET',
    importance: 'Highly Important',
    sourceLabel: 'Official LeetCode',
    sourceVerified: true,
    description: 'Find the second highest distinct salary from the Employee table, returning NULL if no second distinct salary exists. Practice directly against the built-in employees table in the SQL workspace!',
    inputFormat: 'SQL Table: employees (emp_id, salary)',
    outputFormat: 'Single row with SecondHighestSalary or NULL',
    examples: [{ input: 'Salaries: [100, 200, 300]', output: '200' }],
    constraints: ['Must handle duplicate top salaries and tables with 1 row'],
    hints: ['Filter with DISTINCT before sorting DESC and using LIMIT 1 OFFSET 1, wrapped in a scalar subquery to yield NULL when empty.'],
    editorial: {
      approach: 'SELECT MAX(salary) AS SecondHighestSalary FROM employees WHERE salary < (SELECT MAX(salary) FROM employees);',
      complexity: 'Single/double scan (indexed salary speeds lookup)',
      keyInsight: 'MAX() over an empty set cleanly returns NULL.',
    },
    functionName: 'solve',
    starterCode: {
      sql: `-- Try finding the second highest salary in the built-in employees table!\nSELECT MAX(salary) AS SecondHighestSalary\nFROM employees\nWHERE salary < (SELECT MAX(salary) FROM employees);\n`,
    },
    testCases: [],
  },
];

export interface CompanyTargetInfo {
  name: string;
  tier: 'Product & Big Tech' | 'High-Growth / FinTech' | 'IT Services & Consulting';
  recommendedTopics: string[];
  prepFocus: string;
}

// Honest curated preparation focus areas — does NOT fabricate proprietary interview logs or frequency stats.
export const TARGET_COMPANIES: CompanyTargetInfo[] = [
  { name: 'Google', tier: 'Product & Big Tech', recommendedTopics: ['Graphs', 'Dynamic Programming', 'Trees', 'Binary Search', 'Sliding Window'], prepFocus: 'Algorithmic depth, edge-case rigor, optimal Big-O bounds' },
  { name: 'Microsoft', tier: 'Product & Big Tech', recommendedTopics: ['Arrays', 'Strings', 'Linked Lists', 'Trees', 'Dynamic Programming'], prepFocus: 'Clean modular code, invariants, and system fundamentals' },
  { name: 'Amazon', tier: 'Product & Big Tech', recommendedTopics: ['Trees', 'Graphs', 'BFS', 'DFS', 'Heaps', 'Greedy Algorithms'], prepFocus: 'Data structures, scalability trade-offs, and concise communication' },
  { name: 'Meta', tier: 'Product & Big Tech', recommendedTopics: ['Arrays', 'Strings', 'Two Pointers', 'Trees', 'BFS', 'DFS'], prepFocus: 'Fast, bug-free implementation and clear walkthroughs' },
  { name: 'Apple', tier: 'Product & Big Tech', recommendedTopics: ['Arrays', 'Strings', 'Trees', 'Bit Manipulation', 'Sorting'], prepFocus: 'Memory efficiency, clean abstractions, and core CS' },
  { name: 'Adobe', tier: 'Product & Big Tech', recommendedTopics: ['Arrays', 'Dynamic Programming', 'Hashing', 'Trees', 'Matrix Problems'], prepFocus: 'Problem decomposition and strong OOP + DSA basics' },
  { name: 'Oracle', tier: 'Product & Big Tech', recommendedTopics: ['Database & SQL Problems', 'Hashing', 'Trees', 'Graphs', 'Strings'], prepFocus: 'SQL joins/indexing paired with solid data structures' },
  { name: 'Salesforce', tier: 'Product & Big Tech', recommendedTopics: ['Hashing', 'Sliding Window', 'Stacks', 'Intervals', 'Trees'], prepFocus: 'Clean API-friendly modeling and medium DSA patterns' },
  { name: 'Uber', tier: 'High-Growth / FinTech', recommendedTopics: ['Graphs', 'Shortest Path Algorithms', 'Priority Queues', 'Sliding Window', 'Intervals'], prepFocus: 'Graph routing, real-time state, and interval scheduling' },
  { name: 'Atlassian', tier: 'High-Growth / FinTech', recommendedTopics: ['Hashing', 'Sorting', 'Intervals', 'Stacks', 'Topological Sorting'], prepFocus: 'Clean code design, maintainability, and testability' },
  { name: 'Flipkart', tier: 'High-Growth / FinTech', recommendedTopics: ['Dynamic Programming', 'Graphs', 'Binary Search', 'Greedy Algorithms', 'Heaps'], prepFocus: 'Strong problem-solving speed and machine coding discipline' },
  { name: 'Walmart', tier: 'High-Growth / FinTech', recommendedTopics: ['Arrays', 'Sliding Window', 'Trees', 'Database & SQL Problems', 'Dynamic Programming'], prepFocus: 'Core DSA patterns plus DBMS and backend fundamentals' },
  { name: 'Infosys', tier: 'IT Services & Consulting', recommendedTopics: ['Arrays', 'Strings', 'Hashing', 'Sorting', 'Database & SQL Problems'], prepFocus: 'Fundamentals, SQL queries, and clean syntax accuracy' },
  { name: 'TCS', tier: 'IT Services & Consulting', recommendedTopics: ['Arrays', 'Strings', 'Mathematical Algorithms', 'Number Theory', 'Sorting'], prepFocus: 'Foundational programming logic, math, and edge cases' },
  { name: 'Wipro', tier: 'IT Services & Consulting', recommendedTopics: ['Arrays', 'Strings', 'Recursion', 'Linked Lists', 'Database & SQL Problems'], prepFocus: 'Core data structures, loops, and SQL fundamentals' },
  { name: 'Accenture', tier: 'IT Services & Consulting', recommendedTopics: ['Arrays', 'Strings', 'Hashing', 'Two Pointers', 'Database & SQL Problems'], prepFocus: 'Practical coding logic and structured test debugging' },
  { name: 'Cognizant', tier: 'IT Services & Consulting', recommendedTopics: ['Arrays', 'Strings', 'Sorting', 'Stacks', 'Database & SQL Problems'], prepFocus: 'Core CS, OOP fundamentals, and SQL querying' },
];

export interface RoadmapStage {
  stage: number;
  title: string;
  concepts: string[];
  topics: string[];
  recommendedIds: string[];
  essentialIds: string[];
  revisionNote: string;
}

export const DSA_ROADMAP_STAGES: RoadmapStage[] = [
  { stage: 1, title: 'Programming Fundamentals', concepts: ['Time & Space Complexity (Big-O)', 'Loops & Conditionals', 'Basic Math & Modulo', 'Functions & Debugging'], topics: ['Mathematical Algorithms', 'Number Theory'], recommendedIds: ['count-primes', 'pow-x-n'], essentialIds: ['contains-duplicate'], revisionNote: 'Practice dry-running loop bounds and overflow edge cases.' },
  { stage: 2, title: 'Arrays and Strings', concepts: ['Contiguous Memory', 'Prefix Sums', 'In-place Manipulation', 'Character Counting'], topics: ['Arrays', 'Strings', 'Prefix Sum', 'Matrix Problems'], recommendedIds: ['product-except-self', 'rotate-image', 'spiral-matrix', 'longest-common-prefix'], essentialIds: ['two-sum', 'maximum-subarray', 'best-time-buy-sell-stock', 'valid-anagram'], revisionNote: 'Always check empty inputs, single elements, and negative numbers.' },
  { stage: 3, title: 'Hashing and Two Pointers', concepts: ['Hash Map Lookup O(1)', 'Frequency Maps', 'Converging Pointers', 'Sliding Window'], topics: ['Hashing', 'Two Pointers', 'Sliding Window'], recommendedIds: ['group-anagrams', 'top-k-frequent', 'longest-repeating-character-replacement', 'container-most-water'], essentialIds: ['three-sum', 'longest-substring', 'valid-palindrome'], revisionNote: 'Distinguish fixed-size vs variable-size sliding windows.' },
  { stage: 4, title: 'Searching and Sorting', concepts: ['Binary Search Invariant', 'Lower/Upper Bound', 'Merge Sort & Quick Sort', 'Rotated Space Search'], topics: ['Binary Search', 'Sorting', 'Intervals'], recommendedIds: ['find-min-rotated-array', 'merge-intervals', 'insert-interval'], essentialIds: ['binary-search', 'search-rotated-array'], revisionNote: 'Verify loop condition (`lo <= hi` vs `lo < hi`) and mid calculation.' },
  { stage: 5, title: 'Linked Lists', concepts: ['Node Pointer Rewiring', 'Dummy Sentinel Head', 'Fast & Slow Pointers', 'In-Place Reversal'], topics: ['Linked Lists'], recommendedIds: ['remove-nth-from-end', 'add-two-numbers'], essentialIds: ['reverse-linked-list', 'merge-two-sorted-lists', 'linked-list-cycle'], revisionNote: 'Save `curr.next` before updating links to avoid losing the tail.' },
  { stage: 6, title: 'Stacks and Queues', concepts: ['LIFO vs FIFO', 'Matching Brackets', 'Monotonic Stack', 'Queue Simulation'], topics: ['Stacks', 'Queues', 'Monotonic Stack'], recommendedIds: ['min-stack', 'daily-temperatures', 'largest-rectangle-histogram'], essentialIds: ['valid-parentheses'], revisionNote: 'Use monotonic stacks when asked for next greater/smaller elements.' },
  { stage: 7, title: 'Recursion and Backtracking', concepts: ['Base Case & Subproblems', 'Decision Trees', 'Choose / Explore / Unchoose', 'Pruning'], topics: ['Recursion', 'Backtracking'], recommendedIds: ['subsets', 'permutations', 'combination-sum', 'word-search'], essentialIds: ['n-queens'], revisionNote: 'Remember to copy mutable path arrays before storing results.' },
  { stage: 8, title: 'Trees and BST', concepts: ['Pre/In/Post-Order DFS', 'Level-Order BFS', 'Subtree Return Values', 'BST Range Bounds'], topics: ['Trees', 'Binary Search Trees'], recommendedIds: ['diameter-binary-tree', 'bt-max-path-sum'], essentialIds: ['max-depth-binary-tree', 'invert-binary-tree', 'bt-level-order', 'validate-bst', 'lca-bst'], revisionNote: 'Pass strict `(min, max)` bounds down recursion for BST validation.' },
  { stage: 9, title: 'Heaps and Priority Queues', concepts: ['Min-Heap / Max-Heap', 'Top-K Pattern', 'k-Way Merge', 'Custom Comparators'], topics: ['Heaps', 'Priority Queues'], recommendedIds: ['top-k-frequent', 'merge-k-sorted-lists'], essentialIds: ['top-k-frequent'], revisionNote: 'Keep heap size bounded to k for O(n log k) efficiency.' },
  { stage: 10, title: 'Graphs', concepts: ['Adjacency Lists', 'BFS Shortest Unweighted Path', 'DFS Components', 'Cycle Detection'], topics: ['Graphs', 'BFS', 'DFS', 'Topological Sorting'], recommendedIds: ['clone-graph', 'rotting-oranges', 'pacific-atlantic', 'course-schedule-ii'], essentialIds: ['number-of-islands', 'course-schedule'], revisionNote: 'Always mark visited nodes before pushing to queue to avoid duplicates.' },
  { stage: 11, title: 'Greedy Algorithms', concepts: ['Local vs Global Choice', 'Sorting by End Time', 'Running Extremes', 'Exchange Arguments'], topics: ['Greedy Algorithms', 'Intervals'], recommendedIds: ['merge-intervals', 'best-time-buy-sell-stock'], essentialIds: ['maximum-subarray'], revisionNote: 'Double-check greedy choices with counterexamples before coding.' },
  { stage: 12, title: 'Dynamic Programming', concepts: ['State Definition', 'Memoization vs Tabulation', '1D & 2D Transitions', 'Space Optimization'], topics: ['Dynamic Programming'], recommendedIds: ['longest-increasing-subsequence', 'longest-common-subsequence'], essentialIds: ['climbing-stairs', 'house-robber', 'coin-change'], revisionNote: 'Start with recursive recurrence + memo table before bottom-up optimization.' },
  { stage: 13, title: 'Advanced Algorithms', concepts: ['Disjoint Set Union', 'Dijkstra Shortest Path', 'Tries & Prefix Trees', 'Bit Manipulation'], topics: ['Disjoint Set Union', 'Shortest Path Algorithms', 'Advanced Graph Algorithms', 'Tries', 'Bit Manipulation'], recommendedIds: ['redundant-connection', 'number-of-provinces', 'cheapest-flights-k-stops', 'word-ladder'], essentialIds: ['implement-trie', 'network-delay-time'], revisionNote: 'Confirm non-negative edge weights before picking Dijkstra over Bellman-Ford.' },
];

export interface DailyChallengeSet {
  dateKey: string;
  easy: ExtendedCodingProblem | null;
  medium: ExtendedCodingProblem | null;
  hard: ExtendedCodingProblem | null;
  source: 'admin_scheduled' | 'deterministic_schedule';
  note?: string;
}

function hashDateString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function getTodayUtcDateKey(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return d.toISOString().slice(0, 10);
}

export function computeDeterministicDailySet(
  dateKey: string,
  catalog: ExtendedCodingProblem[],
  scheduleOverride?: { easyId?: string; mediumId?: string; hardId?: string; note?: string } | null
): DailyChallengeSet {
  const published = catalog.filter((p) => p.published !== false && !p.archived);
  const byId = new Map(published.map((p) => [p.id, p]));
  const easyList = published.filter((p) => p.difficulty === 'Easy');
  const medList = published.filter((p) => p.difficulty === 'Medium');
  const hardList = published.filter((p) => p.difficulty === 'Hard');

  const seed = hashDateString(`cse-master-daily-${dateKey}`);
  const fallbackEasy = easyList.length ? easyList[seed % easyList.length] : null;
  const fallbackMed = medList.length ? medList[(seed + 7) % medList.length] : null;
  const fallbackHard = hardList.length ? hardList[(seed + 13) % hardList.length] : null;

  if (scheduleOverride && (scheduleOverride.easyId || scheduleOverride.mediumId || scheduleOverride.hardId)) {
    return {
      dateKey,
      easy: (scheduleOverride.easyId && byId.get(scheduleOverride.easyId)) || fallbackEasy,
      medium: (scheduleOverride.mediumId && byId.get(scheduleOverride.mediumId)) || fallbackMed,
      hard: (scheduleOverride.hardId && byId.get(scheduleOverride.hardId)) || fallbackHard,
      source: 'admin_scheduled',
      note: scheduleOverride.note,
    };
  }

  return {
    dateKey,
    easy: fallbackEasy,
    medium: fallbackMed,
    hard: fallbackHard,
    source: 'deterministic_schedule',
  };
}

export interface ActivitySummary {
  activeDates: Record<string, number>;
  currentStreak: number;
  longestStreak: number;
  totalSolved: number;
  accuracyPercent: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  calendarDays: Array<{ dateKey: string; count: number }>;
}

export function computeActivityAndStreaks(
  submissions: Array<{ problemId: string; status: string; createdAtLabel?: string; createdAtMs?: number }>,
  progressMap: Record<string, { status: string; difficulty: string; updatedAtMs?: number }>
): ActivitySummary {
  const activeDates: Record<string, number> = {};
  let passedRuns = 0;
  let evaluatedRuns = 0;

  for (const sub of submissions) {
    if (sub.status === 'Passed' || sub.status === 'Partial' || sub.status === 'Failed') {
      evaluatedRuns += 1;
      if (sub.status === 'Passed') passedRuns += 1;
    }
    const ms = sub.createdAtMs;
    if (typeof ms === 'number' && ms > 0) {
      const key = new Date(ms).toISOString().slice(0, 10);
      activeDates[key] = (activeDates[key] || 0) + 1;
    }
  }

  let easySolved = 0;
  let mediumSolved = 0;
  let hardSolved = 0;
  for (const rec of Object.values(progressMap)) {
    if (rec.status === 'Solved') {
      if (rec.difficulty === 'Easy') easySolved += 1;
      else if (rec.difficulty === 'Medium') mediumSolved += 1;
      else hardSolved += 1;
      if (typeof rec.updatedAtMs === 'number' && rec.updatedAtMs > 0) {
        const key = new Date(rec.updatedAtMs).toISOString().slice(0, 10);
        activeDates[key] = (activeDates[key] || 0) + 1;
      }
    }
  }

  // Last 84 days (12 weeks) calendar strip
  const calendarDays: Array<{ dateKey: string; count: number }> = [];
  for (let i = 83; i >= 0; i--) {
    const key = getTodayUtcDateKey(-i);
    calendarDays.push({ dateKey: key, count: activeDates[key] || 0 });
  }

  // Calculate current streak (must include today or yesterday)
  let currentStreak = 0;
  const todayKey = getTodayUtcDateKey(0);
  const startOffset = (activeDates[todayKey] || 0) > 0 ? 0 : 1;
  for (let i = startOffset; i < 365; i++) {
    const key = getTodayUtcDateKey(-i);
    if ((activeDates[key] || 0) > 0) currentStreak += 1;
    else break;
  }

  // Calculate longest streak across active dates
  const sortedKeys = Object.keys(activeDates).sort();
  let longestStreak = 0;
  let running = 0;
  let prevTime = 0;
  for (const key of sortedKeys) {
    const t = Date.parse(`${key}T00:00:00Z`);
    if (prevTime && Math.round((t - prevTime) / 86_400_000) === 1) running += 1;
    else running = 1;
    if (running > longestStreak) longestStreak = running;
    prevTime = t;
  }

  const totalSolved = easySolved + mediumSolved + hardSolved;
  const accuracyPercent = evaluatedRuns > 0 ? Math.round((passedRuns / evaluatedRuns) * 100) : 0;

  return {
    activeDates,
    currentStreak,
    longestStreak,
    totalSolved,
    accuracyPercent,
    easySolved,
    mediumSolved,
    hardSolved,
    calendarDays,
  };
}
