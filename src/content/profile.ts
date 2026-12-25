export const profile = {
  name: 'Rayan Ahsan',
  /** Transliteration of the name, set vertically on the title slip and the seal. */
  kana: 'ラヤン・アフサン',
  line: 'Software Engineer obsessed with ML and where it’s heading in the future',
  role: 'Software and AI engineer',
  now: 'Software Engineering Intern, AMD (Advanced Micro Devices), ROCm',
  school: 'Computer Engineering, University of Toronto',
  email: 'rayan.ahsan28@gmail.com',
  github: 'https://github.com/RayanAhsan',
  linkedin: 'https://www.linkedin.com/in/rayan-ahsan-60023928b/',
  /** Counted to Godzilla Minus Zero, November 2026: 31 live-action films from Toho, 3 animated and 5 American. */
  godzillaFilms: 39,
  resumes: [
    { label: 'Software engineering', file: 'resume/Rayan_Ahsan_Software_Engineering_Resume.pdf' },
    { label: 'AI and machine learning', file: 'resume/Rayan_Ahsan_AI_ML_Resume.pdf' },
  ],
} as const

export const sections = [
  { id: 'work', label: 'Work' },
  { id: 'experience', label: 'Experience' },
  { id: 'contact', label: 'Contact' },
] as const
