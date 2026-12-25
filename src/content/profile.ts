export const profile = {
  name: 'Rayan Ahsan',
  /** Transliteration of the name, set vertically on the title slip and the seal. */
  kana: 'ラヤン・アフサン',
  line: 'I build software that reasons, sees and finds its way.',
  role: 'Software and AI engineer',
  now: 'Software Engineering Intern, AMD ROCm',
  school: 'Computer Engineering, University of Toronto',
  email: 'rayan.ahsan28@gmail.com',
  github: 'https://github.com/RayanAhsan',
  linkedin: 'https://www.linkedin.com/in/rayan-ahsan-60023928b/',
  resumes: [
    { label: 'Software engineering', file: 'resume/Rayan_Ahsan_Software_Engineering_Resume.pdf' },
    { label: 'AI and machine learning', file: 'resume/Rayan_Ahsan_AI_ML_Resume.pdf' },
  ],
} as const

export const sections = [
  { id: 'work', label: 'Work' },
  { id: 'experience', label: 'Experience' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
] as const
