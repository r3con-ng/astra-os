import { SEEDED_ARTWORKS } from './artwork';
import { makeNode } from './vfsUtils';
import type { VfsNode } from '../types';

const WELCOME_MD = `# Welcome to Astra OS

Astra is a proposed **India-first Linux distribution for students**, built on Debian Stable and KDE Plasma. What you are using now is an interactive *concept* of its desktop.

## A quiet place to study

- **Files** keeps your notes, projects and pictures in a private virtual workspace.
- **Education** holds short, offline-friendly lessons with quizzes.
- **Notes** autosaves Markdown files straight into Files.
- **Planner** helps you see deadlines without turning study into a competition.
- **Terminal** is a restricted learning sandbox. It never starts a real shell.

## Honest status

Astra OS is at **Phase 1A infrastructure alpha**. There is no bootable ISO yet. Everything in this demo runs inside your browser — no Linux kernel, real packages or device settings are involved.

> Read the project roadmap from the desktop or the About Astra app.
`;

const STUDY_PLAN_MD = `# This week’s study plan

## Mon – Wed
- Revise Python conditionals and loops (30 min each evening)
- Finish the physics numericals worksheet

## Thu – Sat
- Practice Linux commands in the Astra Terminal: \`ls\`, \`cd\`, \`cat\`
- Draft the digital literacy presentation

## Sunday
- Rest. Review quiz mistakes in Education Hub.
`;

const PROJECT_IDEAS_MD = `# Project ideas for the term

1. **Attendance tracker** — a small Python CLI that stores a class register in CSV.
2. **Local news digest** — collect five positive stories from your panchayat and write summaries in Markdown.
3. **Quiz maker** — turn your own notes into practice questions for friends.
4. **Library search** — sort and search a list of books using Python dictionaries.
5. **Cyber-safety poster** — design a one-page guide in your regional language.
`;

const CSV_RESULTS = `roll,name,maths,science,english,computer
101,Aarav,88,91,84,95
102,Diya,94,87,90,92
103,Ishaan,76,82,79,88
104,Meera,91,96,93,97
105,Rohan,69,74,71,80
`;

const DEMO_NOTES_TXT = `Notes from the Astra OS community call (demo content)

- Keep the default desktop calm and readable.
- Every downloadable study pack should work without internet.
- Accessibility and Hindi localization are part of the milestone, not an afterthought.
- Never imply that this web demo is the real operating system.
`;

const SAMPLE_DATA_JSON = JSON.stringify(
  {
    project: 'astra-os',
    status: 'Phase 1A infrastructure alpha',
    isoAvailable: false,
    languages: ['en', 'hi'],
    goals: ['calm desktop', 'offline-first study tools', 'accessible by default'],
  },
  null,
  2,
);

const HELLO_PY = `# hello-astra.py — a tiny Python sample (not executed by this demo)
def greet(name: str = "student") -> str:
    """Return a warm Astra greeting."""
    return f"Namaste, {name}! Welcome to Astra OS."


if __name__ == "__main__":
    for who in ("student", "teacher", "friend"):
        print(greet(who))
`;

const LINUX_CHEATSHEET = `# Linux command cheat sheet

- \`pwd\` — show where you are
- \`ls\` — list files in this folder
- \`cd Documents\` — move into a folder
- \`cd ..\` — go up one folder
- \`cat welcome.md\` — print a file
- \`mkdir practice\` — make a new folder
- \`echo hello\` — print text

In this demo, open the **Terminal** app and try \`help\`, \`ls\` and \`astrafetch\`.
`;

const PYTHON_NOTES = `# Python basics — quick revision

## Variables
A variable is a name that points to a value.

    marks = 87
    subject = "Computer Science"

## Conditionals
    if marks >= 90:
        grade = "A+"
    elif marks >= 75:
        grade = "A"
    else:
        grade = "Keep practising"

## Loops
Use \`for\` when you know how many times to repeat, and \`while\` when you repeat until a condition changes.

**Practice:** write a loop that prints the squares of numbers 1 to 10.
`;

const LINUX_BASICS = `# Linux basics for students

Linux is an operating system family. A **distribution** combines the kernel with tools, a desktop and a community.

- **Kernel** — talks to the hardware.
- **Shell** — a text interface to the system.
- **Desktop environment** — the windows, panels and settings you see.

Astra OS plans to use **Debian Stable** as its base and **KDE Plasma** for the desktop, adding a small, reviewable layer for student needs.
`;

const CYBER_SAFETY = `# Cyber safety essentials

1. Use a unique passphrase for each important account.
2. Turn on two-factor authentication wherever it is offered.
3. Check the address bar before typing a password.
4. Never share OTP codes — not even with someone claiming to be from a bank.
5. Keep offline backups of school projects.
6. If a link feels urgent or too good to be true, pause and verify it.
`;

const LECTURE_NOTES = `# Lecture notes — 16 December

## What we covered
- Input, processing and output
- Writing clean pseudocode before Python
- Reading error messages slowly

## To do
- Finish exercise 3 on page 41
- Add a note about *why* indentation matters in Python
`;

const IDEAS_MD = `# Little ideas worth keeping

- A **focus mode** that quietly hides the dock and dims unused windows.
- A **revision timer** that never shames you for taking breaks.
- Printable one-page summaries generated from notes.
- A local “share with classmate” export that uses a file, not a server.
`;

const OLD_TIMETABLE = `# School timetable (old)

Period 1  — Mathematics
Period 2  — Science
Period 3  — English
Period 4  — Computer Science
`;

export function buildSeedNodes(): VfsNode[] {
  const now = Date.now();
  let offset = 0;
  const stamp = (daysAgo: number) => now - daysAgo * 86400000 - offset++ * 60000;

  const nodes: VfsNode[] = [];
  const folder = (id: string, parentId: string | null, name: string, daysAgo: number) => {
    const time = stamp(daysAgo);
    nodes.push(makeNode({ id, parentId, name, kind: 'folder', createdAt: time, updatedAt: time }));
  };
  const file = (
    id: string,
    parentId: string,
    name: string,
    content: string,
    daysAgo: number,
    extra: Partial<VfsNode> = {},
  ) => {
    const time = stamp(daysAgo);
    nodes.push(
      makeNode({
        id,
        parentId,
        name,
        kind: 'file',
        content,
        mime: extra.mime,
        createdAt: time,
        updatedAt: time,
        trashedAt: extra.trashedAt ?? null,
      }),
    );
  };

  folder('root', null, '', 120);
  folder('home', 'root', 'home', 120);
  folder('student', 'home', 'student', 120);
  folder('dir-documents', 'student', 'Documents', 40);
  folder('dir-downloads', 'student', 'Downloads', 38);
  folder('dir-pictures', 'student', 'Pictures', 30);
  folder('dir-projects', 'student', 'Projects', 28);
  folder('dir-education', 'student', 'Education', 24);
  folder('dir-notes', 'student', 'Notes', 20);

  file('f-welcome', 'dir-documents', 'welcome.md', WELCOME_MD, 12);
  file('f-study-plan', 'dir-documents', 'study-plan.md', STUDY_PLAN_MD, 3);
  file('f-project-ideas', 'dir-documents', 'project-ideas.md', PROJECT_IDEAS_MD, 5);
  file('f-results', 'dir-documents', 'class-10-results.csv', CSV_RESULTS, 8);
  file('f-demo-notes', 'dir-downloads', 'astra-demo-notes.txt', DEMO_NOTES_TXT, 6);
  file('f-sample-data', 'dir-downloads', 'sample-data.json', SAMPLE_DATA_JSON, 4);
  file('f-old-timetable', 'dir-downloads', 'old-timetable.md', OLD_TIMETABLE, 16, {
    trashedAt: now - 2 * 3600000,
  });
  file('f-hello-py', 'dir-projects', 'hello-astra.py', HELLO_PY, 9);
  file('f-cheatsheet', 'dir-projects', 'linux-cheatsheet.md', LINUX_CHEATSHEET, 7);
  file('f-python-notes', 'dir-education', 'python-notes.md', PYTHON_NOTES, 11);
  file('f-linux-basics', 'dir-education', 'linux-basics.md', LINUX_BASICS, 10);
  file('f-cyber-safety', 'dir-education', 'cyber-safety.md', CYBER_SAFETY, 10);
  file('f-lecture-notes', 'dir-notes', 'lecture-notes.md', LECTURE_NOTES, 2);
  file('f-ideas', 'dir-notes', 'ideas.md', IDEAS_MD, 1);

  SEEDED_ARTWORKS.forEach((art, index) => {
    file(`f-art-${index + 1}`, 'dir-pictures', art.name, art.svg, 14 - index, { mime: 'image/svg+xml' });
  });

  return nodes;
}
