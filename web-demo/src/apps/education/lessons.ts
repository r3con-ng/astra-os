import type { Lesson } from '../../types';

export type TrackId = 'python' | 'linux' | 'digital';

export interface TrackInfo {
  id: TrackId;
  name: string;
  tagline: string;
}

export const TRACKS: TrackInfo[] = [
  { id: 'python', name: 'Python Foundations', tagline: 'Think in steps and write your first programs.' },
  { id: 'linux', name: 'Linux & Your Computer', tagline: 'Understand the system under the desktop.' },
  { id: 'digital', name: 'Digital Life', tagline: 'Study smarter and stay safe online.' },
];

export const LESSONS: Lesson[] = [
  {
    id: 'python-first-steps',
    track: 'python',
    title: 'Your first Python steps',
    summary: 'Print output, store values in variables and recognise the four basic types.',
    minutes: 8,
    level: 'Beginner',
    content: `# Your first Python steps

Python is a language designed to read almost like English. A **program** is simply a list of instructions the computer follows from top to bottom.

## Printing something

Use \`print()\` to show text on the screen. Text goes inside quotes and is called a *string*.

\`\`\`python
print("Namaste, Astra!")
print("2 + 3 =", 2 + 3)
\`\`\`

## Variables

A **variable** is a name that points to a value. You create one with \`=\`.

\`\`\`python
name = "Diya"
marks = 87
percentage = 87.5
passed = True
\`\`\`

The four everyday types are:

- \`str\` — text, like \`"Diya"\`
- \`int\` — whole numbers, like \`87\`
- \`float\` — decimal numbers, like \`87.5\`
- \`bool\` — \`True\` or \`False\`

## Putting values together

You can join variables into a sentence using an **f-string**:

\`\`\`python
print(f"{name} scored {marks} marks.")
\`\`\`

> Try this in your head: what does \`print(3 * 4 + 2)\` show? Multiplication happens before addition, so the answer is \`14\`.

## Key idea

A program is data (values) plus instructions that change it. Give variables clear names and future-you will be grateful.`,
    quiz: [
      {
        question: 'Which line correctly stores the text “Astra” in a variable?',
        options: ['planet = Astra', 'planet = "Astra"', 'planet == "Astra"', '"Astra" = planet'],
        answer: 1,
        explanation: 'Strings need quotes, and a single = assigns a value to a name.',
      },
      {
        question: 'What is the type of the value 87.5?',
        options: ['int', 'str', 'float', 'bool'],
        answer: 2,
        explanation: 'Numbers with a decimal point are floats.',
      },
      {
        question: 'What does `print(f"{name} scored {marks}")` do?',
        options: [
          'Prints the literal words name and marks',
          'Replaces {name} and {marks} with the values stored in those variables',
          'Stores two new variables',
          'Causes an error because of the f',
        ],
        answer: 1,
        explanation: 'An f-string fills the braces with the current values of the variables.',
      },
    ],
  },
  {
    id: 'python-decisions',
    track: 'python',
    title: 'Decisions and loops',
    summary: 'Use if, elif, else and for loops to make programs react and repeat.',
    minutes: 10,
    level: 'Beginner',
    content: `# Decisions and loops

Programs become useful when they can **choose** what to do and **repeat** work.

## Making a decision

\`\`\`python
marks = 82

if marks >= 90:
    grade = "A+"
elif marks >= 75:
    grade = "A"
else:
    grade = "Keep practising"

print(grade)
\`\`\`

Python uses **indentation** (four spaces) to show which lines belong inside the \`if\`. There are no curly braces.

## Comparing values

- \`==\` equal to
- \`!=\` not equal to
- \`>\`, \`<\`, \`>=\`, \`<=\` greater / smaller comparisons
- \`and\`, \`or\`, \`not\` combine conditions

## Repeating with a for loop

\`\`\`python
for number in range(1, 6):
    print(number, "squared is", number ** 2)
\`\`\`

\`range(1, 6)\` gives the numbers 1, 2, 3, 4, 5 — it stops *before* 6.

You can also repeat a block while a condition is true:

\`\`\`python
steps = 0
while steps < 3:
    print("Small step", steps + 1)
    steps = steps + 1
\`\`\`

> **Watch out:** if the value in a \`while\` condition never changes, the loop runs forever. Always update something inside it.

## Key idea

Conditions ask a yes/no question; loops repeat until told to stop. Most early programs are a mix of both.`,
    quiz: [
      {
        question: 'What does `range(1, 4)` produce?',
        options: ['1, 2, 3, 4', '1, 2, 3', '0, 1, 2, 3', '1, 4'],
        answer: 1,
        explanation: 'range(start, stop) includes start but stops just before stop.',
      },
      {
        question: 'How does Python know which lines are inside an if block?',
        options: ['Curly braces { }', 'Semicolons', 'Indentation', 'The word end'],
        answer: 2,
        explanation: 'Python uses indentation to group lines into a block.',
      },
      {
        question: 'In the grade example, what is grade when marks is 75?',
        options: ['A+', 'A', 'Keep practising', 'Nothing is printed'],
        answer: 1,
        explanation: '75 is not >= 90, but it is >= 75, so the elif branch runs and grade becomes "A".',
      },
    ],
  },
  {
    id: 'linux-what-is',
    track: 'linux',
    title: 'What is Linux, really?',
    summary: 'Kernel, distribution and desktop environment — the three pieces explained simply.',
    minutes: 7,
    level: 'Beginner',
    content: `# What is Linux, really?

People often say “Linux” when they mean several different things. Separating them makes the whole topic much clearer.

## Three layers

1. **Kernel** — the core program that talks to the hardware: memory, storage, keyboard, network.
2. **Distribution (distro)** — the kernel bundled with tools, a package manager and default settings. Debian and Ubuntu are distributions.
3. **Desktop environment** — the windows, panels and settings you actually see and click. KDE Plasma and GNOME are desktop environments.

So when we say Astra OS is planned around **Debian Stable + KDE Plasma**, we mean: the Debian distribution as the foundation, with the Plasma desktop on top, plus a small layer designed for students.

## Why Debian Stable?

- It is **well documented** and widely used in education and servers.
- It changes **slowly and predictably**, which is kind and reliable for a first computer.
- It has a large **free and open-source** archive.

## What is a package?

Software on Linux is installed in **packages** managed by a package manager. Instead of downloading installers from random websites, you ask the package manager for what you need, and it keeps track of versions and updates.

> Honest note: the Astra demo you are using is a **browser simulation**. It has no kernel, no packages and no Debian underneath. It exists to explore the idea before real builds exist.

## Key idea

Linux is a family of operating systems built on the same kernel. A distribution makes it usable; a desktop makes it feel like home.`,
    quiz: [
      {
        question: 'Which part of a Linux system talks directly to the hardware?',
        options: ['The desktop environment', 'The kernel', 'The web browser', 'The package manager'],
        answer: 1,
        explanation: 'The kernel is the core layer that manages hardware resources.',
      },
      {
        question: 'What is Debian Stable in the Astra OS concept?',
        options: ['A desktop wallpaper', 'The distribution base', 'A programming language', 'A web browser'],
        answer: 1,
        explanation: 'Astra OS is designed around the Debian Stable distribution as its foundation.',
      },
      {
        question: 'Which statement about this web demo is true?',
        options: [
          'It runs a real Linux kernel in your browser',
          'It installs real Debian packages when you use Software',
          'It is a browser simulation with no real kernel or packages',
          'It replaces your computer’s operating system',
        ],
        answer: 2,
        explanation: 'The demo is a simulation. It cannot touch your real system.',
      },
    ],
  },
  {
    id: 'linux-files-paths',
    track: 'linux',
    title: 'Files, folders and paths',
    summary: 'Navigate the Linux folder tree with ls, cd, pwd and cat.',
    minutes: 9,
    level: 'Beginner',
    content: `# Files, folders and paths

Linux organises everything in one big tree that starts at \`/\`, called the **root**. Folders inside it are written with forward slashes: \`/home/student/Documents\`.

## Your home folder

Every user has a home folder. For the demo student it is \`/home/student\`, and you can shorten it to \`~\`.

- \`~/Documents\` — your documents
- \`~/Pictures\` — photos and artwork
- \`~\` — your home folder
- \`..\` — the folder above the current one
- \`.\` — the current folder

## Four commands to know

| Command | What it does |
| --- | --- |
| \`pwd\` | Print where you are |
| \`ls\` | List items in the current folder |
| \`cd Documents\` | Move into the Documents folder |
| \`cat notes.md\` | Print the contents of a text file |

## Try it

Open the **Terminal** app on this desktop and type:

\`\`\`text
pwd
ls
cd Documents
ls
cat welcome.md
\`\`\`

Everything happens inside the virtual Files workspace. Nothing on your real computer is read or changed.

## Key idea

Paths are just addresses in the folder tree. Once \`~\`, \`..\` and \`/\` make sense, the command line stops feeling mysterious.`,
    quiz: [
      {
        question: 'What does `~` mean in a Linux path?',
        options: ['The root folder', 'The current user’s home folder', 'A temporary folder', 'A hidden file'],
        answer: 1,
        explanation: '~ is shorthand for the current user’s home folder, /home/student in this demo.',
      },
      {
        question: 'You are in ~/Documents and type `cd ..`. Where are you now?',
        options: ['/home/student', '/home/student/Documents', '/', '/home'],
        answer: 0,
        explanation: '.. is the parent folder, so you move up from Documents to the home folder.',
      },
      {
        question: 'Which command prints the contents of a text file?',
        options: ['pwd', 'ls', 'cat', 'cd'],
        answer: 2,
        explanation: 'cat prints a file’s contents to the terminal.',
      },
    ],
  },
  {
    id: 'cyber-safety',
    track: 'digital',
    title: 'Cyber safety essentials',
    summary: 'Passphrases, two-factor authentication, OTP scams and safe backups.',
    minutes: 8,
    level: 'Beginner',
    content: `# Cyber safety essentials

Most online harm is not caused by brilliant hackers. It comes from rushed clicks, reused passwords and messages that pressure you to act fast.

## Build strong, separate passwords

- Use a **passphrase** of three or four unrelated words: easier to remember, harder to guess.
- Never reuse your email password on other sites.
- A password manager can remember the long ones for you.

## Turn on two-factor authentication (2FA)

2FA asks for a second proof — a code from an app, or a security key. Even if someone learns your password, they still cannot sign in.

## OTP and “urgent” message scams

Never share an OTP, PIN or CVV, even with someone claiming to be from a bank, a delivery company or a government office. Real organisations do not ask for it.

Pause when a message says:

- “Your account will be closed in 10 minutes.”
- “You have won a prize — pay a small fee.”
- “Send me the code you just received.”

Verify through an official phone number or app instead.

## Check the address before you type

Phishing sites copy the look of real ones. Look closely at the domain name (the part right before \`.com\`, \`.in\` or \`.org\`). When in doubt, type the address yourself.

## Back up your work

Keep copies in two places — for example your computer and a pen drive or trusted cloud folder. Test that you can open the backup.

> In the demo, open **Files → Downloads** to see a sample cyber safety note you can keep offline.`,
    quiz: [
      {
        question: 'A caller claiming to be from your bank asks for the OTP you just received. What should you do?',
        options: ['Share it — they are from the bank', 'Share only the first three digits', 'Never share it; hang up and contact the bank through an official number', 'Forward the SMS to them'],
        answer: 2,
        explanation: 'OTPs are never meant to be shared, even with someone who sounds official.',
      },
      {
        question: 'Which password is the strongest?',
        options: ['diya2010', 'password123', 'correct-horse-battery-staple', '12345678'],
        answer: 2,
        explanation: 'A long passphrase of unrelated words is far harder to guess than a short name or digits.',
      },
      {
        question: 'What is the main benefit of two-factor authentication?',
        options: ['It makes your password shorter', 'It blocks all spam email', 'It adds a second proof so a stolen password alone is not enough', 'It speeds up your internet'],
        answer: 2,
        explanation: '2FA requires a second factor such as a code or security key, adding a strong extra layer.',
      },
    ],
  },
  {
    id: 'study-systems',
    track: 'digital',
    title: 'Calm study systems',
    summary: 'Turn notes into recall practice and plan your week without stress.',
    minutes: 7,
    level: 'Intermediate',
    content: `# Calm study systems

Studying longer is not the same as studying better. A simple system beats a perfect plan you never follow.

## 1. Capture, then organise

Write rough notes during class, then rewrite the three most important ideas in your own words the same evening. Rewriting forces you to notice what you did not understand.

Use the **Notes** app for Markdown notes. They save automatically into your virtual Files workspace.

## 2. Active recall beats rereading

Instead of reading a page again, close it and ask:

- What were the main ideas?
- Can I explain this to a classmate in two minutes?
- What would a quiz question about this look like?

The **Education** app uses short quizzes for exactly this reason. Getting a question wrong is useful information, not a failure.

## 3. Plan three things a day

A long to-do list invites guilt. Every morning pick **three meaningful tasks** in the **Planner** app — one for each subject or one larger piece of work broken into steps.

## 4. Protect your attention

- Keep your phone in another room for a 25-minute focus block.
- Take real breaks: stand up, drink water, look out of the window.
- Working offline is a feature. Astra OS is designed so lessons and notes stay useful without internet.

> Rest is part of the system. A tired brain learns less in three hours than a rested one learns in one.`,
    quiz: [
      {
        question: 'Which activity is the best example of active recall?',
        options: ['Reading your notes again silently', 'Highlighting a textbook in three colours', 'Closing the book and explaining the topic from memory', 'Copying the textbook word for word'],
        answer: 2,
        explanation: 'Active recall means pulling information from memory, which strengthens it far more than rereading.',
      },
      {
        question: 'Why does the lesson recommend choosing only three main tasks per day?',
        options: ['Three is the maximum the Planner can store', 'Short, realistic lists reduce guilt and help you finish what matters', 'Teachers only set three assignments', 'It saves battery'],
        answer: 1,
        explanation: 'Small, realistic commitments are easier to complete and build momentum.',
      },
      {
        question: 'What should you do with quiz mistakes in Education?',
        options: ['Ignore them', 'Treat them as useful information about what to review', 'Delete the app', 'Only use lessons where you score 100%'],
        answer: 1,
        explanation: 'Mistakes show exactly where to focus your next revision session.',
      },
    ],
  },
];

export const LESSON_MAP: Record<string, Lesson> = Object.fromEntries(LESSONS.map((lesson) => [lesson.id, lesson]));

export function trackInfo(track: string): TrackInfo {
  return TRACKS.find((item) => item.id === track) ?? TRACKS[0];
}

/** A lesson is passed when at least two-thirds of the quiz is correct. */
export function passMark(lesson: Lesson): number {
  return Math.ceil((lesson.quiz.length * 2) / 3);
}
