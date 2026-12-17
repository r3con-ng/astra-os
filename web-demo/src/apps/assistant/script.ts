export interface ScriptedReply {
  id: string;
  keywords: string[];
  source: string;
  text: string;
}

export const STARTER_PROMPTS: string[] = [
  'Plan my revision for this week',
  'Help me understand Python loops',
  'How do I practise Linux safely?',
  'Tips to avoid online scams',
  'I feel distracted while studying',
];

/**
 * Every reply is written by hand and matched by keywords. There is no model,
 * no network request and no access to the user's files or messages.
 */
export const SCRIPTED_REPLIES: ScriptedReply[] = [
  {
    id: 'revision',
    keywords: ['plan', 'revision', 'revise', 'study plan', 'schedule', 'week', 'exam', 'timetable', 'routine'],
    source: 'Scripted tip · Planning',
    text: "Here's a calm way to plan revision:\n\n1. Pick three subjects that need attention this week.\n2. For each, choose one small outcome — e.g. “solve 5 numericals”, not “do physics”.\n3. Give each a 25-minute focus block, then a 5-minute break.\n4. End each day by writing tomorrow's three tasks in the Planner app.\n5. Keep one evening free as a buffer for anything that slips.\n\nA short plan you follow beats a long one you abandon.",
  },
  {
    id: 'python',
    keywords: ['python', 'loop', 'for loop', 'while', 'code', 'coding', 'program', 'indent', 'function', 'variable', 'list'],
    source: 'Scripted tip · Python',
    text: "A simple way to think about Python loops:\n\n• Use `for` when you know how many times to repeat:\n  `for n in range(1, 6): print(n)`\n• Use `while` when you repeat until something changes — and make sure the condition changes inside the loop.\n• Indentation (four spaces) is what tells Python which lines belong inside the loop.\n\nOpen Education → Python Foundations for short lessons and a quiz. You can also read the sample `hello-astra.py` in Files → Projects.",
  },
  {
    id: 'linux',
    keywords: ['linux', 'terminal', 'command', 'shell', 'bash', 'ls', 'cd', 'debian', 'kernel', 'file system'],
    source: 'Scripted tip · Linux',
    text: "Linux practice works best by typing a few commands yourself:\n\n• `pwd` — where am I?\n• `ls` — what is in this folder?\n• `cd Documents` — move into a folder; `cd ..` goes up one.\n• `cat welcome.md` — read a file.\n\nOpen the Terminal app to try these in a safe sandbox. It only understands an allowlisted set of commands and never starts a real shell. For the big picture, read Education → “What is Linux, really?”.",
  },
  {
    id: 'safety',
    keywords: ['scam', 'safe', 'safety', 'otp', 'password', 'phishing', 'fraud', 'hack', 'cyber', 'online', 'privacy'],
    source: 'Scripted tip · Digital safety',
    text: "Three habits stop most online fraud:\n\n1. Never share an OTP, PIN or CVV — banks and delivery agents never ask for it.\n2. Use a different passphrase for every important account; a password manager makes this easy.\n3. When a message creates urgency (“act in 10 minutes!”), stop and check through an official app or phone number.\n\nRead the full lesson in Education → Digital Life → “Cyber safety essentials”. The summary note is also in Files → Education → cyber-safety.md.",
  },
  {
    id: 'focus',
    keywords: ['distract', 'focus', 'concentrate', 'phone', 'procrastinate', 'motivat', 'tired', 'stress', 'burnout', 'break'],
    source: 'Scripted tip · Focus',
    text: "Feeling distracted is normal — change the surroundings, not your willpower:\n\n• Put your phone in another room for one 25-minute block.\n• Write the single next action on paper or in Notes before you start.\n• When you notice your mind drifting, note it and return to the task without judging yourself.\n• Take a real break every 25–30 minutes: stand, stretch and look at something far away.\n\nRest is part of studying. If you feel constantly overwhelmed, talk to a teacher, parent or counsellor you trust.",
  },
  {
    id: 'notes',
    keywords: ['note', 'notes', 'memorise', 'memorize', 'remember', 'revise notes', 'recall', 'flashcard', 'summary'],
    source: 'Scripted tip · Remembering',
    text: "To remember more in less time, switch from rereading to recalling:\n\n1. Read a short section once.\n2. Close the book or hide the note.\n3. Write or say the three main ideas from memory.\n4. Check what you missed and repeat the next day.\n\nThe Notes app here can hold your Markdown summaries, and Education quizzes give you quick recall practice. The lesson “Calm study systems” goes deeper.",
  },
  {
    id: 'maths',
    keywords: ['math', 'maths', 'physics', 'numerical', 'problem', 'solve', 'formula', 'equation'],
    source: 'Scripted tip · Problem solving',
    text: "For numericals, slow down at the start:\n\n1. Write down what is given, with units.\n2. Write what you are asked to find.\n3. Choose the formula that connects them before putting numbers in.\n4. Estimate the answer roughly — if your result is far off, check the units.\n5. Redo wrong problems the next day without looking at the solution first.\n\nI'm a scripted helper, so I can't solve new problems for you — your teacher or textbook is the best guide for those.",
  },
  {
    id: 'astra',
    keywords: ['astra', 'iso', 'download', 'install', 'release', 'when', 'debian', 'roadmap', 'real'],
    source: 'Scripted fact · About Astra',
    text: "Honest answer: Astra OS is at Phase 1A infrastructure alpha. There is no bootable ISO, installer or real package archive yet.\n\nWhat exists now is the public research, build infrastructure foundations and this browser simulation of the intended desktop. The planned base is Debian Stable with KDE Plasma, designed around students in India.\n\nOpen the About Astra app or the public Roadmap page from the desktop for details. This demo never touches your real computer.",
  },
  {
    id: 'greeting',
    keywords: ['hello', 'hi', 'namaste', 'hey', 'good morning', 'good evening'],
    source: 'Offline scripted helper',
    text: "Namaste! I can share short, prepared tips on revision planning, Python, Linux practice, online safety and staying focused. Pick a suggested prompt below, or ask in your own words.",
  },
  {
    id: 'thanks',
    keywords: ['thank', 'thanks', 'great', 'helpful'],
    source: 'Offline scripted helper',
    text: "You're welcome! Remember: small, regular sessions beat long cramming. I'm here whenever you want another tip.",
  },
  {
    id: 'fallback',
    keywords: [],
    source: 'Offline scripted helper',
    text: "I'm a scripted helper, so I only know a few topics: revision planning, Python basics, Linux practice, cyber safety, focus and remembering what you study. Try one of the suggested prompts below — for anything else, your notes, teacher or library are better guides than me.",
  },
];
