import Groq from 'groq-sdk';
import type { Question } from '../types/game';
import type { DuvidoTheme } from '../types/duvido';

const API_KEY = import.meta.env.VITE_GROQ_API_KEY as string;

const groq = new Groq({ apiKey: API_KEY, dangerouslyAllowBrowser: true });

// ─────────────────────────────────────────────────────────
//  PALPITE
// ─────────────────────────────────────────────────────────

function buildPalpitePrompt(categories: string[], totalRounds: number): string {
  const isGeral = categories.includes('Geral') || categories.length === 0;
  const categoryLine = isGeral
    ? 'Varie livremente entre temas: animais, esportes, gastronomia, história, ciência, geografia, música, cinema, tecnologia, natureza, etc.'
    : `Distribua as perguntas entre estas categorias (sem repetir a mesma): ${categories.join(', ')}.`;

  return `
Você é um criador de perguntas para um jogo de grupo chamado "Palpite".
Os jogadores devem adivinhar um número. Quem chegar mais perto ganha o ponto.

Gere exatamente ${totalRounds} perguntas únicas e variadas.
${categoryLine}

Regras obrigatórias:
- Cada pergunta deve ter um tema completamente diferente das outras
- Escreva 2 a 3 frases de contexto curioso e interessante
- A pergunta deve ter UMA resposta numérica exata, factual e verificável
- Prefira respostas surpreendentes ou contra-intuitivas
- Não repita temas, animais, países ou assuntos entre as perguntas
- Idioma: Português brasileiro

Responda SOMENTE com este JSON válido (sem markdown):
{
  "perguntas": [
    {
      "contexto": "texto do contexto",
      "pergunta": "texto da pergunta?",
      "resposta": 42,
      "unidade": "unidade (ex: metros, anos, kg, etc)"
    }
  ]
}
`.trim();
}

export async function generateAllQuestions(
  categories: string[],
  totalRounds: number
): Promise<Question[]> {
  if (!API_KEY) throw new Error('VITE_GROQ_API_KEY não configurada no .env.local');

  const completion = await groq.chat.completions.create({
    model: 'meta-llama/llama-4-scout-17b-16e-instruct',
    messages: [{ role: 'user', content: buildPalpitePrompt(categories, totalRounds) }],
    temperature: 1.1,
    max_tokens: 2048,
    response_format: { type: 'json_object' },
  });

  const text = completion.choices[0]?.message?.content ?? '';
  const parsed = JSON.parse(text) as { perguntas: Question[] };

  if (!Array.isArray(parsed.perguntas) || parsed.perguntas.length === 0) {
    throw new Error('Resposta da IA em formato inválido');
  }

  return parsed.perguntas.slice(0, totalRounds).map((q) => ({
    contexto: String(q.contexto),
    pergunta: String(q.pergunta),
    resposta: Number(q.resposta),
    unidade: String(q.unidade),
  }));
}

// ─────────────────────────────────────────────────────────
//  DUVIDO
// ─────────────────────────────────────────────────────────

function buildDuvidoPrompt(categories: string[], totalRounds: number): string {
  const isGeral = categories.includes('Geral') || categories.length === 0;
  const categoryLine = isGeral
    ? 'Varie livremente: países, frutas, animais, esportes, jogadores, personagens, capitais, comidas, filmes, bandas, marcas, cores, profissões, etc.'
    : `Use estas categorias: ${categories.join(', ')}.`;

  return `
Você é um criador de temas para o jogo de grupo "Duvido".

Regras do jogo: uma dupla faz um leilão ("meu parceiro fala X itens em 1 minuto"). Se for desafiada, ao final mostramos uma lista de respostas válidas para os jogadores validarem.

Gere exatamente ${totalRounds} temas únicos, cada um com respostas válidas.
${categoryLine}

Regras obrigatórias:
- Cada tema deve ser uma categoria completamente diferente das outras (não repita assuntos)
- O tema deve ter entre 15 e 50 respostas possíveis conhecidas pelo público geral
- Forneça exatamente 25 respostas válidas por tema (as mais conhecidas, em português)
- A dica deve ser um lembrete de como pensar para achar as respostas, sem revelar nenhuma
- Não repita temas ou categorias similares entre as rodadas
- Idioma: Português brasileiro

Responda SOMENTE com este JSON válido (sem markdown, sem texto extra):
{
  "temas": [
    {
      "categoria": "nome da categoria",
      "dica": "dica breve para quem vai falar",
      "respostas": ["Resposta1", "Resposta2", "Resposta3", ...]
    }
  ]
}
`.trim();
}

export async function generateDuvidoThemes(
  categories: string[],
  totalRounds: number
): Promise<DuvidoTheme[]> {
  if (!API_KEY) throw new Error('VITE_GROQ_API_KEY não configurada no .env.local');

  const completion = await groq.chat.completions.create({
    model: 'meta-llama/llama-4-scout-17b-16e-instruct',
    messages: [{ role: 'user', content: buildDuvidoPrompt(categories, totalRounds) }],
    temperature: 1.0,
    max_tokens: 4096,
    response_format: { type: 'json_object' },
  });

  const text = completion.choices[0]?.message?.content ?? '';
  const parsed = JSON.parse(text) as { temas: DuvidoTheme[] };

  if (!Array.isArray(parsed.temas) || parsed.temas.length === 0) {
    throw new Error('Resposta da IA em formato inválido');
  }

  return parsed.temas.slice(0, totalRounds).map((t) => ({
    categoria: String(t.categoria),
    dica: String(t.dica),
    respostas: Array.isArray(t.respostas)
      ? t.respostas.slice(0, 25).map(String)
      : [],
  }));
}

