/** Everything here is on the current résumés. `at` points to where it was used, when that is documented. */
export interface Tool {
  name: string
  at?: string[]
}
export interface ToolGroup {
  title: string
  tools: Tool[]
}

const t = (name: string, ...at: string[]): Tool => ({ name, at: at.length ? at : undefined })

export const toolGroups: ToolGroup[] = [
  {
    title: 'Languages',
    tools: [
      t('Python', 'AMD', 'Cardiology LLM', 'Transformer', 'IntelliCane'),
      t('C++', 'TripSync'),
      t('TypeScript', 'RayStock', 'Pokedex', 'this site'),
      t('C', 'Racing Game'),
      t('JavaScript', 'Speech Bot', 'Cardiology LLM'),
      t('SQL', 'RayStock'),
      t('Java'),
      t('Bash'),
    ],
  },
  {
    title: 'Language models and agents',
    tools: [
      t('LangGraph', 'AMD'),
      t('Model Context Protocol', 'AMD'),
      t('RAG', 'Formula 1 RAG'),
      t('FAISS', 'Formula 1 RAG'),
      t('QLoRA', 'Cardiology LLM'),
      t('PEFT', 'Cardiology LLM'),
      t('DeepEval', 'Cardiology LLM'),
      t('Guardrails', 'AMD'),
    ],
  },
  {
    title: 'Machine learning and vision',
    tools: [
      t('PyTorch', 'Transformer', 'Cardiology LLM', 'Skin Lesion Classification'),
      t('Hugging Face', 'Cardiology LLM', 'Formula 1 RAG'),
      t('YOLOv8', 'IntelliCane'),
      t('OpenCV', 'IntelliCane', 'Skin Lesion Classification'),
      t('TensorFlow'),
      t('scikit-learn'),
      t('MLflow', 'Movie Recommender', 'Cardiology LLM'),
      t('ONNX'),
      t('NumPy'),
      t('pandas', 'Movie Recommender'),
    ],
  },
  {
    title: 'Web and backend',
    tools: [
      t('React', 'Speech Bot', 'this site'),
      t('Next.js', 'RayStock'),
      t('Node.js', 'RayStock'),
      t('Express', 'RayStock'),
      t('Flask', 'Cardiology LLM'),
      t('PostgreSQL', 'RayStock'),
      t('Prisma', 'RayStock'),
      t('Redux Toolkit', 'RayStock'),
      t('Streamlit', 'Skin Lesion Classification'),
    ],
  },
  {
    title: 'Systems and infrastructure',
    tools: [
      t('AMD ROCm', 'AMD'),
      t('Linux', 'AMD'),
      t('Ansible', 'AMD'),
      t('Docker', 'Movie Recommender', 'Volatility Forecasting'),
      t('Git'),
      t('AWS'),
      t('Google Cloud'),
      t('Azure'),
      t('Raspberry Pi', 'IntelliCane'),
      t('Arduino', 'IntelliCane'),
    ],
  },
]
