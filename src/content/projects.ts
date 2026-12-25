import type { PrintName } from '@/prints'

export interface Project {
  id: string
  print: PrintName
  /** Number in the series, as printed series count: sono ichi, "number one". */
  no: string
  title: string
  kind: string
  date: string
  /** The figures that matter, straight from the résumé. */
  figures: { value: string; label: string }[]
  problem: string
  build: string
  decision: string
  path: string[]
  stack: string[]
  links: { label: string; href: string }[]
  note?: string
  /** What the picture shows and what the visitor can do with it. */
  caption: string
  hint?: string
  tone: 'washi' | 'indigo' | 'terracotta' | 'forest' | 'sand' | 'ivory'
}

const gh = (repo: string) => `https://github.com/RayanAhsan/${repo}`

export const projects: Project[] = [
  {
    id: 'intellicane',
    print: 'cane',
    no: '其の一',
    title: 'IntelliCane',
    kind: 'Accessibility, computer vision on a Raspberry Pi',
    date: 'February 2024',
    figures: [
      { value: 'Winner', label: 'Best Accessibility Hack, MakeUofT' },
      { value: '81%', label: 'real-time detection accuracy' },
    ],
    problem: 'A white cane finds what it touches. It cannot say what is two metres ahead, or that the obstacle is a person.',
    build: 'I built the vision pipeline for our team’s cane: a Raspberry Pi camera feed through YOLOv8 and a custom CNN, with a voice that reads out what is ahead. An Arduino watches an ultrasonic sensor and sounds a buzzer when something gets close.',
    decision: 'Inference had to stay on the cane, so I used the nano model and skipped every second frame. The voice only announces the objects seen most often, which keeps it from talking over the street.',
    path: ['Camera', 'YOLOv8n + CNN', 'Frequency filter', 'Speech'],
    stack: ['Python', 'YOLOv8', 'OpenCV', 'Raspberry Pi', 'Arduino'],
    links: [
      { label: 'Code', href: gh('IntelliCane-MakeUoft2024-Winner') },
      { label: 'Devpost', href: 'https://devpost.com/software/intellicane-gjqo0a' },
    ],
    caption: 'The cane in evening rain. Each sweep names what it passes over.',
    hint: 'Move to aim the cane',
    tone: 'washi',
  },
  {
    id: 'cardiology-llm',
    print: 'ridge',
    no: '其の二',
    title: 'Cardiology LLM',
    kind: 'Fine-tuning and serving a medical language model',
    date: 'August 2025',
    figures: [
      { value: '0.83', label: 'mean answer relevancy, 100 prompts scored with DeepEval' },
      { value: '49%', label: 'lower response latency with the answer cache' },
    ],
    problem: 'A general 7B model is vague about hearts. How far can it go in one narrow field, on limited hardware?',
    build: 'I formatted 4,700+ cardiology question and answer pairs as LLaMA-2 chats, fine-tuned LLaMA-2-7B with 4-bit QLoRA, and served it from a Flask API with health and usage endpoints and a chat page.',
    decision: 'The server runs the model on a CPU, so waiting is the real problem. It keeps the last 100 answers in memory, keyed by a hash of the question, and tells a second caller it is busy instead of leaving them hanging.',
    path: ['Q&A pairs', 'QLoRA on LLaMA-2-7B', 'DeepEval', 'Flask + cache'],
    stack: ['Python', 'PyTorch', 'Hugging Face', 'PEFT', 'Flask', 'DeepEval'],
    links: [{ label: 'Code', href: gh('cardiology-ai-assistant') }],
    note: 'A research project, not medical advice.',
    caption: 'A heartbeat, repeated until it becomes a mountain range.',
    hint: 'Move to change the pulse',
    tone: 'sand',
  },
  {
    id: 'transformer',
    print: 'cloth',
    no: '其の三',
    title: 'Transformer from Scratch',
    kind: 'Reproducing “Attention Is All You Need”',
    date: 'June 2025',
    figures: [{ value: '25.7', label: 'BLEU, WMT English to German' }],
    problem: 'I could call a Transformer in one line and still not explain what happened inside it.',
    build: 'So I wrote the whole encoder and decoder in PyTorch with no prebuilt Transformer modules: scaled dot-product attention, multiple heads, sinusoidal positions, feed-forward layers, and both kinds of mask. Then I trained it to translate.',
    decision: 'All the heads share one projection that is reshaped and split, so they run as a single matrix product rather than a loop. One lower-triangular mask, combined with the padding mask, keeps the decoder from reading ahead.',
    path: ['Embed + position', 'Encoder stack', 'Masked decoder', 'Projection'],
    stack: ['Python', 'PyTorch'],
    links: [
      { label: 'Notebook', href: gh('Building-a-Transformer-from-Scratch') },
      { label: 'Paper', href: 'https://arxiv.org/abs/1706.03762' },
    ],
    caption: 'The kimono’s cloth is the real positional encoding matrix. Rows are positions, threads are dimensions.',
    hint: 'Move to slide along the sequence',
    tone: 'indigo',
  },
  {
    id: 'tripsync',
    print: 'town',
    no: '其の四',
    title: 'TripSync',
    kind: 'City navigation and courier routing in C++',
    date: 'January to April 2025',
    figures: [
      { value: '0.64 s', label: 'average route on large city maps' },
      { value: 'Under 5 s', label: 'to preload every courier stop' },
    ],
    problem: 'Load a real city, draw it, and find a good route while someone waits for it.',
    build: 'In a team of three, I worked on a navigator over OpenStreetMap data: A*, Dijkstra and breadth-first search on min-heap priority queues, with an EZGL and GTK interface that filters points of interest and subway lines.',
    decision: 'The courier problem has many pickups and one van. Travel times between stops are preloaded by Dijkstra on parallel threads. A first route is then improved with 2-opt and simulated annealing, which sometimes accepts a worse route to escape a dead end.',
    path: ['OpenStreetMap', 'Road graph', 'A* / Dijkstra', '2-opt + annealing'],
    stack: ['C++', 'EZGL', 'GTK', 'OpenStreetMap'],
    links: [{ label: 'Design notes', href: gh('TripSync') }],
    note: 'The code is coursework, so university rules keep it private.',
    caption: 'A* searching a town drawn for this page. Ink marks every crossing it had to look at.',
    hint: 'Click anywhere to send it there',
    tone: 'ivory',
  },
  {
    id: 'f1-rag',
    print: 'circuit',
    no: '其の五',
    title: 'Formula 1 RAG',
    kind: 'Retrieval-augmented generation, from the paper',
    date: 'August 2025',
    figures: [{ value: 'RAG-Sequence', label: 'BART generator over a FAISS index of dense passages' }],
    problem: 'Ask a language model about a race and it answers with the same confidence whether it knows or not. Retrieval gives it something to read first.',
    build: 'I implemented the original RAG paper on a small Formula 1 corpus: Wikipedia text cut into passages, embedded and indexed in FAISS, and a RAG-Sequence model fine-tuned on question and answer pairs.',
    decision: 'RAG returns one loss per example, which the stock Hugging Face trainer does not expect, so I subclassed it to reduce the loss itself. An evaluation script scores exact match, token F1 and ROUGE.',
    path: ['Wikipedia', 'Dense passages', 'FAISS top-k', 'BART answer'],
    stack: ['Python', 'Hugging Face', 'FAISS', 'BART'],
    links: [
      { label: 'Code', href: gh('F1-Chatbot--An-Implementation-of-Retrieval-Augmented-Generation-for-Knowledge-Intensive-NLP-Tasks-') },
      { label: 'Paper', href: 'https://arxiv.org/abs/2005.11401' },
    ],
    caption: 'The corpus as 33 paper slips around a lap. Each question pulls three: by shared words in this picture, by dense embeddings in the project.',
    hint: 'Click for the next question',
    tone: 'terracotta',
  },
  {
    id: 'raystock',
    print: 'kura',
    no: '其の六',
    title: 'RayStock',
    kind: 'Full-stack inventory management',
    date: 'December 2024 to January 2025',
    figures: [{ value: 'End to end', label: 'typed from the Prisma schema to the charts' }],
    problem: 'Stock, sales, purchases and expenses belong to the same business. They should be on the same screen.',
    build: 'I built the dashboard in Next.js and TypeScript, the REST API in Node and Express, and a PostgreSQL database modelled in Prisma, with separate routes for products, users, expenses and dashboard metrics.',
    decision: 'Server state lives in Redux Toolkit Query rather than in each page. Adding a product invalidates one cache tag, and every view that lists products refreshes without knowing about the others.',
    path: ['PostgreSQL', 'Prisma', 'Express API', 'RTK Query', 'Next.js'],
    stack: ['TypeScript', 'Next.js', 'Node.js', 'Express', 'PostgreSQL', 'Prisma'],
    links: [{ label: 'Code', href: gh('RayStock--Full-Stack-Inventory-Management-Website') }],
    caption: 'A kura, the storehouse a merchant kept beside the shop. The barrels are the bar chart.',
    hint: 'Move to restock',
    tone: 'forest',
  },
]

export const alsoBuilt = [
  { title: 'Skin Lesion Classification', what: 'ResNet18 fine-tuned in two phases on 10,000+ dermoscopic images, with Grad-CAM heatmaps. 75.6% validation accuracy, 70.5% on a held-out test split.', tools: 'PyTorch, OpenCV, Streamlit', year: '2025', href: gh('Skin-Classification-with-Deep-Learning') },
  { title: 'Speech Bot', what: 'Whisper transcription and NLLB-200 translation running entirely in the browser, on Web Workers so the page never freezes.', tools: 'React, Transformers.js', year: '2025', href: gh('Speech-Bot') },
  { title: 'Volatility Forecasting', what: 'A GARCH baseline and an LSTM compared on the same series, with a retraining script and tests.', tools: 'Python, Docker', year: '2025', href: gh('volatility-forecasting-ml') },
  { title: 'Movie Recommender', what: 'Collaborative filtering with SVD, data versioned in DVC, runs tracked in MLflow, served by FastAPI.', tools: 'Python, FastAPI, React', year: '2025', href: gh('movie-recommendation-system') },
  { title: 'Racing Game', what: 'A two-player racer in C drawn straight to VGA. I wrote the drawing routines, game state and PS/2 keyboard handling.', tools: 'C', year: '2025', href: gh('C-Racing-Game') },
  { title: 'SOS on an FPGA', what: 'A two-player board game built from state machines and shift registers, with keyboard input and VGA output.', tools: 'Verilog', year: '2025', href: gh('SOS') },
]
