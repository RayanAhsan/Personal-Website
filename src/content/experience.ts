export interface Post {
  id: string
  org: string
  unit: string
  role: string
  from: string
  to: string
  place: string
  lead?: string
  figures?: { value: string; label: string }[]
  points: string[]
  stack: string[]
}

export const posts: Post[] = [
  {
    id: 'amd',
    org: 'AMD',
    unit: 'ROCm, the open software stack for AMD GPUs',
    role: 'Software Engineering Intern',
    from: 'May 2026',
    to: 'now',
    place: 'Markham, Ontario',
    lead: 'When a GPU test fails, someone has to find out why. I build the tools that do the first pass.',
    figures: [
      { value: '5 h → 2 h', label: 'to triage a coverage cycle, a 60% cut' },
      { value: '130', label: 'Jira tickets drafted, 86% confirmed correct' },
      { value: '70+', label: 'ROCm components mapped by the dependency graph' },
    ],
    points: [
      'Built root-cause analysis for test failures with LangGraph and Claude Opus 5.6, running up to five specialist subagents in parallel. It drafts the ticket, clusters related failures and matches them to known issues.',
      'Wrote a diagnostic agent on four Model Context Protocol tools. It has to cite its evidence, and it needs approval before any high-risk action.',
      'Developed a dependency-graph tool that traces a code change to the ML frameworks and benchmarks it affects, so GPU tests run where they matter.',
      'Engineered an Ansible engine that returns GPU servers to an ML-ready state, with dry runs, risk tiers and checks after each fix. Tested end to end on three Linux distributions and used on 15 hosts.',
      'Built an AI chat assistant that handles internal tool tasks for a team of 14 engineers.',
    ],
    stack: ['LangGraph', 'MCP', 'Python', 'Ansible', 'Linux', 'ROCm'],
  },
  {
    id: 'neural-lab',
    org: 'Neural Engineering Lab',
    unit: 'University of Toronto',
    role: 'ML Research Intern',
    from: 'Nov 2025',
    to: 'Jan 2026',
    place: 'Toronto, Ontario',
    figures: [
      { value: '22%', label: 'lower inference latency' },
      { value: '14%', label: 'better classification consistency' },
    ],
    points: [
      'Applied k-nearest neighbours to spectrogram features to find physiological patterns and anomalies.',
      'Reworked the preprocessing and feature-normalization pipelines, which is where the latency was.',
    ],
    stack: ['Python', 'KNN', 'Spectrograms'],
  },
  {
    id: 'aircraft',
    org: 'Aircraft Anomaly Detection',
    unit: 'UofT Machine Intelligence Student Team',
    role: 'ML Developer Lead',
    from: 'Sep 2024',
    to: 'Apr 2025',
    place: 'Toronto, Ontario',
    figures: [
      { value: '27%', label: 'better detection accuracy' },
      { value: '35%', label: 'fewer false positives' },
    ],
    points: [
      'Designed the pipeline that turns 50,000+ aircraft sensor signals into short-time Fourier features and flags the odd ones out.',
      'Trained and fine-tuned a convolutional variational autoencoder on real and synthetic data.',
    ],
    stack: ['Python', 'STFT', 'Convolutional VAE'],
  },
]

export const school = {
  org: 'University of Toronto',
  role: 'B.A.Sc. in Computer Engineering, with PEY Co-op',
  detail: 'Minors in Artificial Intelligence and Business Engineering',
  from: 'Sep 2023',
  to: 'Apr 2028',
  courses: ['Machine Learning', 'Neural Networks', 'Natural Language Processing', 'Data Structures and Algorithms', 'Object-Oriented Programming'],
}
