/**
 * Predefined beginner-friendly technical MCQ question bank.
 * Rules:
 * - Simple and beginner-friendly, technical without overly complex coding puzzles.
 * - Four options (A, B, C, D) with exactly one correct answer.
 * - Exactly ONE question generated per required skill.
 * - 100 marks distributed as evenly as possible across all questions.
 */

const QUESTION_BANK = {
  python: [
    {
      question_text: 'Which built-in Python data type is ordered, mutable (changeable), and allows duplicate elements?',
      option_a: 'Tuple',
      option_b: 'List',
      option_c: 'Set',
      option_d: 'Dictionary key',
      correct_option: 'B',
      explanation: 'A Python list is ordered, mutable, and permits duplicate values.',
    },
    {
      question_text: 'What keyword is used in Python to define a reusable function?',
      option_a: 'func',
      option_b: 'define',
      option_c: 'def',
      option_d: 'function',
      correct_option: 'C',
      explanation: 'Python functions are declared using the def keyword.',
    },
  ],
  sql: [
    {
      question_text: 'Which SQL clause is used to filter rows returned by a SELECT query based on a condition?',
      option_a: 'ORDER BY',
      option_b: 'GROUP BY',
      option_c: 'WHERE',
      option_d: 'JOIN',
      correct_option: 'C',
      explanation: 'The WHERE clause filters individual rows before grouping or sorting.',
    },
    {
      question_text: 'Which SQL keyword removes duplicate rows from the result set of a query?',
      option_a: 'UNIQUE',
      option_b: 'DISTINCT',
      option_c: 'SINGLE',
      option_d: 'FILTER',
      correct_option: 'B',
      explanation: 'SELECT DISTINCT returns only unique combinations of selected columns.',
    },
  ],
  'machine learning': [
    {
      question_text: 'In supervised machine learning, what is the primary purpose of splitting data into training and testing sets?',
      option_a: 'To increase the file size of the dataset',
      option_b: 'To evaluate how well the model generalizes to unseen data',
      option_c: 'To remove all missing values automatically',
      option_d: 'To convert numerical columns into text',
      correct_option: 'B',
      explanation: 'Testing data measures generalization on previously unseen examples.',
    },
    {
      question_text: 'Which type of machine learning task predicts a continuous numerical value such as house price?',
      option_a: 'Regression',
      option_b: 'Clustering',
      option_c: 'Dimensionality reduction',
      option_d: 'Association rule mining',
      correct_option: 'A',
      explanation: 'Regression predicts continuous numerical outputs, whereas classification predicts categories.',
    },
  ],
  'artificial intelligence': [
    {
      question_text: 'Which field of Artificial Intelligence focuses on enabling computers to understand and generate human language?',
      option_a: 'Computer Vision',
      option_b: 'Natural Language Processing (NLP)',
      option_c: 'Robotic Kinematics',
      option_d: 'Relational Algebra',
      correct_option: 'B',
      explanation: 'Natural Language Processing (NLP) handles understanding and generating human text and speech.',
    },
    {
      question_text: 'What is the main difference between Narrow AI and Artificial General Intelligence (AGI)?',
      option_a: 'Narrow AI is designed for a specific task, while AGI aims to perform any intellectual task a human can',
      option_b: 'Narrow AI only runs without electricity',
      option_c: 'AGI can only sort database tables',
      option_d: 'There is no difference between them',
      correct_option: 'A',
      explanation: 'Narrow AI excels at specialized tasks, whereas AGI refers to broad human-level adaptability.',
    },
  ],
  javascript: [
    {
      question_text: 'Which keyword declares a block-scoped variable in JavaScript whose value cannot be reassigned?',
      option_a: 'var',
      option_b: 'let',
      option_c: 'const',
      option_d: 'static',
      correct_option: 'C',
      explanation: 'const creates a block-scoped binding that cannot be reassigned.',
    },
  ],
  typescript: [
    {
      question_text: 'What is the primary benefit of using TypeScript over plain JavaScript?',
      option_a: 'It replaces HTML and CSS completely',
      option_b: 'It adds static type checking to catch type errors before runtime',
      option_c: 'It prevents browsers from executing asynchronous code',
      option_d: 'It removes the need for package managers',
      correct_option: 'B',
      explanation: 'TypeScript adds static types that help catch bugs during development and compilation.',
    },
  ],
  react: [
    {
      question_text: 'Which React hook is commonly used to manage local state inside a functional component?',
      option_a: 'useState',
      option_b: 'useRouter',
      option_c: 'useDatabase',
      option_d: 'useClass',
      correct_option: 'A',
      explanation: 'useState lets functional components store and update local state.',
    },
  ],
  'node.js': [
    {
      question_text: 'Which command initializes a new Node.js project and creates a package.json file?',
      option_a: 'node start',
      option_b: 'npm init',
      option_c: 'npm compile',
      option_d: 'node build',
      correct_option: 'B',
      explanation: 'npm init creates a package.json manifest for a Node.js project.',
    },
  ],
  nodejs: [
    {
      question_text: 'Which command initializes a new Node.js project and creates a package.json file?',
      option_a: 'node start',
      option_b: 'npm init',
      option_c: 'npm compile',
      option_d: 'node build',
      correct_option: 'B',
      explanation: 'npm init creates a package.json manifest for a Node.js project.',
    },
  ],
  'rest apis': [
    {
      question_text: 'Which HTTP method is typically used in a REST API to retrieve a resource without modifying it?',
      option_a: 'POST',
      option_b: 'DELETE',
      option_c: 'GET',
      option_d: 'PATCH',
      correct_option: 'C',
      explanation: 'GET requests retrieve representations of resources safely and idempotently.',
    },
  ],
  docker: [
    {
      question_text: 'What file defines the instructions used to build a Docker container image?',
      option_a: 'ContainerConfig.xml',
      option_b: 'Dockerfile',
      option_c: 'DockerCompose.sql',
      option_d: 'ImageMap.json',
      correct_option: 'B',
      explanation: 'A Dockerfile contains step-by-step instructions to build a Docker image.',
    },
  ],
  kubernetes: [
    {
      question_text: 'What is the smallest deployable computing unit that you can create and manage in Kubernetes?',
      option_a: 'Cluster',
      option_b: 'Pod',
      option_c: 'Registry',
      option_d: 'Firewall',
      correct_option: 'B',
      explanation: 'A Pod is the smallest deployable unit in Kubernetes, wrapping one or more containers.',
    },
  ],
  aws: [
    {
      question_text: 'Which Amazon Web Services (AWS) service is primarily used for scalable object storage?',
      option_a: 'Amazon EC2',
      option_b: 'Amazon S3',
      option_c: 'Amazon RDS',
      option_d: 'AWS Lambda',
      correct_option: 'B',
      explanation: 'Amazon Simple Storage Service (S3) provides scalable object storage.',
    },
  ],
  'ci/cd': [
    {
      question_text: 'What does CI stand for in CI/CD software engineering workflows?',
      option_a: 'Continuous Integration',
      option_b: 'Container Inspection',
      option_c: 'Centralized Indexing',
      option_d: 'Code Isolation',
      correct_option: 'A',
      explanation: 'CI stands for Continuous Integration, where code changes are frequently built and tested.',
    },
  ],
  linux: [
    {
      question_text: 'Which Linux command displays the current working directory path?',
      option_a: 'cd',
      option_b: 'ls',
      option_c: 'pwd',
      option_d: 'mkdir',
      correct_option: 'C',
      explanation: 'pwd prints the full path of the current working directory.',
    },
  ],
  'data analysis': [
    {
      question_text: 'In data analysis, what is the purpose of data cleaning before building charts or reports?',
      option_a: 'To delete the entire database table',
      option_b: 'To handle missing values, duplicates, and formatting errors so insights are accurate',
      option_c: 'To encrypt every column name',
      option_d: 'To reduce screen brightness',
      correct_option: 'B',
      explanation: 'Data cleaning removes inconsistencies and missing values to ensure reliable analysis.',
    },
  ],
  statistics: [
    {
      question_text: 'Which measure of central tendency represents the middle value when a dataset is sorted in order?',
      option_a: 'Mean',
      option_b: 'Median',
      option_c: 'Range',
      option_d: 'Variance',
      correct_option: 'B',
      explanation: 'The median is the middle value of an ordered dataset.',
    },
  ],
  'deep learning': [
    {
      question_text: 'What is the basic computational building block of an artificial neural network?',
      option_a: 'A database trigger',
      option_b: 'A neuron (node/perceptron)',
      option_c: 'A DNS record',
      option_d: 'A CSS selector',
      correct_option: 'B',
      explanation: 'Neural networks are composed of interconnected layers of artificial neurons.',
    },
  ],
  nlp: [
    {
      question_text: 'What is "tokenization" in Natural Language Processing?',
      option_a: 'Encrypting passwords using JWT',
      option_b: 'Breaking text into smaller units such as words or subwords',
      option_c: 'Compressing images into JPEG files',
      option_d: 'Backing up a SQL database',
      correct_option: 'B',
      explanation: 'Tokenization splits raw text into smaller pieces (tokens) for model processing.',
    },
  ],
  java: [
    {
      question_text: 'Which keyword is used in Java to create a subclass that inherits from a parent class?',
      option_a: 'implements',
      option_b: 'extends',
      option_c: 'inherits',
      option_d: 'imports',
      correct_option: 'B',
      explanation: 'In Java, a class inherits from another class using the extends keyword.',
    },
  ],
  git: [
    {
      question_text: 'Which Git command downloads commits and updates from a remote repository into your current branch?',
      option_a: 'git push',
      option_b: 'git commit',
      option_c: 'git pull',
      option_d: 'git status',
      correct_option: 'C',
      explanation: 'git pull fetches changes from the remote repository and merges them into your current branch.',
    },
  ],
  'html/css': [
    {
      question_text: 'Which CSS property controls the space between an element’s content and its border?',
      option_a: 'margin',
      option_b: 'padding',
      option_c: 'display',
      option_d: 'z-index',
      correct_option: 'B',
      explanation: 'Padding creates inner spacing between content and the element border.',
    },
  ],
  'power bi': [
    {
      question_text: 'Which formula language is used in Power BI to create custom calculated columns and measures?',
      option_a: 'DAX',
      option_b: 'JSX',
      option_c: 'YAML',
      option_d: 'Bash',
      correct_option: 'A',
      explanation: 'Data Analysis Expressions (DAX) is the formula language used in Power BI.',
    },
  ],
  excel: [
    {
      question_text: 'Which Excel function calculates the arithmetic average of a range of numbers?',
      option_a: 'SUM()',
      option_b: 'COUNT()',
      option_c: 'AVERAGE()',
      option_d: 'VLOOKUP()',
      correct_option: 'C',
      explanation: 'AVERAGE() returns the arithmetic mean of numeric cells in a range.',
    },
  ],
  'testing/qa': [
    {
      question_text: 'What is the main purpose of regression testing in software quality assurance?',
      option_a: 'To ensure new changes have not broken existing functionality',
      option_b: 'To replace production databases with test files',
      option_c: 'To design UI color schemes',
      option_d: 'To disable user authentication',
      correct_option: 'A',
      explanation: 'Regression testing verifies that previously working features continue to work after updates.',
    },
  ],
};

function normalizeSkillKey(skill) {
  return String(skill || '').trim().toLowerCase();
}

/**
 * Distribute 100 marks as evenly as possible across N questions.
 * Total marks always equals 100.
 * Example: 3 -> [34, 33, 33], 4 -> [25, 25, 25, 25], 5 -> [20, 20, 20, 20, 20]
 */
function distributeMarks(questionCount) {
  if (!Number.isInteger(questionCount) || questionCount <= 0) {
    throw new Error('At least 1 required skill is needed to generate an assessment.');
  }
  const base = Math.floor(100 / questionCount);
  const remainder = 100 % questionCount;
  return Array.from({ length: questionCount }, (_, idx) => (idx < remainder ? base + 1 : base));
}

function buildFallbackQuestion(skillName) {
  return {
    question_text: `Which best practice is most important when applying ${skillName} in a production project?`,
    option_a: `Writing clear, maintainable work with proper validation and documentation in ${skillName}`,
    option_b: `Skipping all testing and verification steps for ${skillName}`,
    option_c: `Hardcoding sensitive credentials directly inside ${skillName} files`,
    option_d: `Ignoring error handling whenever ${skillName} tasks run`,
    correct_option: 'A',
    explanation: `Maintainability, validation, and documentation are fundamental best practices for ${skillName}.`,
  };
}

/**
 * Generate exactly one MCQ question per required skill with total marks = 100.
 */
function generateQuestionsForSkills(skills, variantIndex = 0) {
  const cleanedSkills = skills
    .map((s) => String(s || '').trim())
    .filter(Boolean);

  if (cleanedSkills.length === 0) {
    throw new Error('Required skills list cannot be empty.');
  }

  const marksDistribution = distributeMarks(cleanedSkills.length);

  return cleanedSkills.map((skillName, index) => {
    const key = normalizeSkillKey(skillName);
    const bankEntries = QUESTION_BANK[key];
    const template = bankEntries && bankEntries.length > 0
      ? bankEntries[variantIndex % bankEntries.length]
      : buildFallbackQuestion(skillName);

    return {
      skill_name: skillName,
      question_order: index + 1,
      question_text: template.question_text,
      option_a: template.option_a,
      option_b: template.option_b,
      option_c: template.option_c,
      option_d: template.option_d,
      correct_option: template.correct_option,
      marks: marksDistribution[index],
      explanation: template.explanation || '',
    };
  });
}

module.exports = {
  QUESTION_BANK,
  distributeMarks,
  generateQuestionsForSkills,
};
