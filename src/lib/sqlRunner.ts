// Isolated in-browser SQLite WebAssembly sandbox using sql.js
// Never executes queries on the backend server or modifies any real database.

import initSqlJs, { type Database, type QueryExecResult } from 'sql.js';

export interface SqlExecutionOutput {
  ok: boolean;
  tables: Array<{ columns: string[]; values: unknown[][] }>;
  message: string;
  error?: string;
  executionTimeMs: number;
}

const SAMPLE_SCHEMA_SQL = `
CREATE TABLE departments (
  dept_id INTEGER PRIMARY KEY,
  dept_name TEXT NOT NULL,
  location TEXT NOT NULL
);

CREATE TABLE employees (
  emp_id INTEGER PRIMARY KEY,
  emp_name TEXT NOT NULL,
  role TEXT NOT NULL,
  dept_id INTEGER NOT NULL,
  salary INTEGER NOT NULL,
  hire_year INTEGER NOT NULL,
  FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);

CREATE TABLE students (
  student_id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  branch TEXT NOT NULL,
  cgpa REAL NOT NULL
);

CREATE TABLE courses (
  course_id INTEGER PRIMARY KEY,
  course_code TEXT NOT NULL,
  title TEXT NOT NULL,
  credits INTEGER NOT NULL
);

CREATE TABLE enrollments (
  student_id INTEGER NOT NULL,
  course_id INTEGER NOT NULL,
  grade TEXT NOT NULL,
  PRIMARY KEY (student_id, course_id),
  FOREIGN KEY (student_id) REFERENCES students(student_id),
  FOREIGN KEY (course_id) REFERENCES courses(course_id)
);

INSERT INTO departments VALUES
  (1, 'Platform Engineering', 'Bengaluru'),
  (2, 'AI Systems', 'Hyderabad'),
  (3, 'Cloud Infrastructure', 'Pune'),
  (4, 'Security Engineering', 'Chennai');

INSERT INTO employees VALUES
  (101, 'Aarav Rao', 'Senior SDE', 1, 2800000, 2021),
  (102, 'Diya Nair', 'Staff Engineer', 1, 4200000, 2019),
  (103, 'Kabir Verma', 'ML Engineer', 2, 3200000, 2022),
  (104, 'Ananya Das', 'Applied Scientist', 2, 3900000, 2020),
  (105, 'Rohan Kulkarni', 'SRE', 3, 2400000, 2023),
  (106, 'Meera Iyer', 'Cloud Architect', 3, 3600000, 2020),
  (107, 'Vikram Joshi', 'Security Engineer', 4, 2900000, 2021);

INSERT INTO students VALUES
  (1, 'Priya Sharma', 'CSE', 9.1),
  (2, 'Siddharth Menon', 'CSE', 8.4),
  (3, 'Neha Reddy', 'ECE', 8.8),
  (4, 'Arjun Patel', 'CSE', 7.9),
  (5, 'Kavya Krishnan', 'IT', 9.3);

INSERT INTO courses VALUES
  (10, 'CS201', 'Data Structures', 4),
  (11, 'CS301', 'DBMS', 4),
  (12, 'CS302', 'Operating Systems', 4),
  (13, 'CS305', 'Computer Networks', 3);

INSERT INTO enrollments VALUES
  (1, 10, 'A+'), (1, 11, 'A'), (1, 12, 'A+'),
  (2, 10, 'B+'), (2, 11, 'A'),
  (3, 10, 'A'), (3, 13, 'A+'),
  (4, 11, 'B'), (4, 12, 'B+'),
  (5, 10, 'A+'), (5, 11, 'A+'), (5, 12, 'A'), (5, 13, 'A+');
`;

let sqlPromise: ReturnType<typeof initSqlJs> | null = null;
let dbInstance: Database | null = null;

async function getDb(reset = false): Promise<Database> {
  if (!sqlPromise) {
    sqlPromise = initSqlJs({
      locateFile: () => '/sql-wasm.wasm',
    });
  }
  const SQL = await sqlPromise;
  if (!dbInstance || reset) {
    if (dbInstance) {
      try {
        dbInstance.close();
      } catch {
        // ignore close errors
      }
    }
    dbInstance = new SQL.Database();
    dbInstance.run(SAMPLE_SCHEMA_SQL);
  }
  return dbInstance;
}

export async function executeSqlQuery(query: string, resetDb = false): Promise<SqlExecutionOutput> {
  const start = performance.now();
  if (!query.trim()) {
    return {
      ok: false,
      tables: [],
      message: '',
      error: 'Please enter a SQL statement to execute.',
      executionTimeMs: 0,
    };
  }
  try {
    const db = await getDb(resetDb);
    const results: QueryExecResult[] = db.exec(query);
    const elapsed = Math.round(performance.now() - start);
    const tables = results.map((r) => ({
      columns: r.columns,
      values: r.values.slice(0, 200),
    }));
    const rowCount = tables.reduce((acc, t) => acc + t.values.length, 0);
    return {
      ok: true,
      tables,
      message:
        tables.length > 0
          ? `Executed cleanly in isolated SQLite WASM sandbox (${rowCount} row${rowCount === 1 ? '' : 's'} returned).`
          : 'Statement executed cleanly (no result rows returned).',
      executionTimeMs: elapsed,
    };
  } catch (err) {
    return {
      ok: false,
      tables: [],
      message: '',
      error: err instanceof Error ? err.message : 'SQL execution error.',
      executionTimeMs: Math.round(performance.now() - start),
    };
  }
}

export async function resetSqlSandbox(): Promise<SqlExecutionOutput> {
  return executeSqlQuery("SELECT name AS table_name FROM sqlite_master WHERE type='table' ORDER BY name;", true);
}

export const SQL_SAMPLE_SCHEMA_SUMMARY = [
  'departments (dept_id, dept_name, location)',
  'employees (emp_id, emp_name, role, dept_id, salary, hire_year)',
  'students (student_id, full_name, branch, cgpa)',
  'courses (course_id, course_code, title, credits)',
  'enrollments (student_id, course_id, grade)',
];
