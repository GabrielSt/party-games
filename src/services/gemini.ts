import { GoogleGenerativeAI } from '@google/generative-ai';
import type { Question } from '../types/game';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY as string;

const genAI = new GoogleGenerativeAI(API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

const PROMPT_TEMPLATE = (category: string) => `
Você é um criador de perguntas para um jogo de grupo chamado "Palpite".
O jogo funciona assim: os jogadores devem adivinhar um número. Quem chegar mais perto ganha.

Gere UMA pergunta de palpite numérico.
Categoria: ${category === 'Geral' ? 'livre (qualquer tema interessante e variado)' : category}

Regras obrigatórias:
- Escreva 2 a 3 frases de contexto/história curiosa e interessante sobre o tema
- A pergunta deve ter UMA resposta numérica exata, verificável e factual
- A resposta deve ser um número real (pode ser inteiro ou decimal simples)
- Prefira perguntas com respostas surpreendentes ou curiosas
- Varie bastante os temas (não repita o mesmo assunto)
- Idioma: Português brasileiro

Responda SOMENTE com JSON válido, sem markdown, sem explicações extras:
{
  "contexto": "texto do contexto aqui",
  "pergunta": "texto da pergunta aqui?",
  "resposta": 42,
  "unidade": "unidade da resposta (ex: metros, anos, toneladas, cachorros, etc)"
}
`;

export async function generateQuestion(category: string): Promise<Question> {
  if (!API_KEY) {
    throw new Error('VITE_GEMINI_API_KEY não configurada no .env.local');
  }

  const prompt = PROMPT_TEMPLATE(category);
  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();

  // Strip markdown code blocks if present
  const clean = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

  const parsed = JSON.parse(clean) as Question;

  if (
    typeof parsed.contexto !== 'string' ||
    typeof parsed.pergunta !== 'string' ||
    typeof parsed.resposta !== 'number' ||
    typeof parsed.unidade !== 'string'
  ) {
    throw new Error('Resposta da IA em formato inválido');
  }

  return parsed;
}
