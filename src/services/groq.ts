import Groq from 'groq-sdk';
import type { Question } from '../types/game';
import type { DuvidoTheme } from '../types/duvido';

const API_KEY = import.meta.env.VITE_GROQ_API_KEY as string;

const groq = new Groq({ apiKey: API_KEY, dangerouslyAllowBrowser: true });

// ─────────────────────────────────────────────────────────────────────────────
//  Shared helpers
// ─────────────────────────────────────────────────────────────────────────────

function avoidLine(used: string[]): string {
  if (used.length === 0) return '';
  const sample = used.slice(-30).join(' / ');
  return `\nTemas/perguntas a EVITAR (já foram jogados): ${sample}\n`;
}

// ─────────────────────────────────────────────────────────────────────────────
//  PALPITE
// ─────────────────────────────────────────────────────────────────────────────

function palpiteCategories(categories: string[]): string {
  const isGeral = categories.includes('Geral') || categories.length === 0;
  if (isGeral) {
    return `Varie entre temas do cotidiano que a maioria das pessoas conhece:
    esportes populares (futebol, natação, vôlei, F1), animais conhecidos, recordes geográficos
    (maior, menor, mais alto, mais longo), comidas e bebidas, curiosidades do corpo humano,
    história geral acessível, cultura pop (filmes, músicas, séries conhecidas), tecnologia do dia a dia.
    O público é brasileiro jogando em português — inclua temas internacionais conhecidos, mas
    também temas nacionais. EVITE: termos médicos obscuros, física quântica, personagens
    históricos desconhecidos, espécies animais raríssimas, ou qualquer assunto de nicho acadêmico.`;
  }
  return `Distribua entre estas categorias (sem repetir): ${categories.join(', ')}.`;
}

function buildPalpitePrompt(categories: string[], count: number, used: string[]): string {
  return `
Você é um criador de perguntas para o jogo de grupo "Palpite".
Os jogadores devem adivinhar um número. Quem chegar mais perto ganha.
${avoidLine(used)}
Gere exatamente ${count} pergunta${count > 1 ? 's' : ''} numérica${count > 1 ? 's' : ''} única${count > 1 ? 's' : ''}.
${palpiteCategories(categories)}

Regras obrigatórias:
- Cada pergunta deve ter um tema completamente diferente das outras
- Escreva 2–3 frases de contexto curioso e acessível (sem jargão técnico)
- A resposta deve ser um número real, factual e verificável
- Prefira respostas que sejam surpreendentes ("nossa, não sabia!") mas plausíveis
- Não repita temas, animais, países ou assuntos entre as perguntas

Responda SOMENTE com JSON válido (sem markdown):
{
  "perguntas": [
    {
      "contexto": "texto do contexto",
      "pergunta": "texto da pergunta?",
      "resposta": 42,
      "unidade": "unidade (ex: metros, anos, kg, países, etc)"
    }
  ]
}
`.trim();
}

export async function generateAllQuestions(
  categories: string[],
  totalRounds: number,
  usedQuestions: string[] = []
): Promise<Question[]> {
  if (!API_KEY) throw new Error('VITE_GROQ_API_KEY não configurada no .env.local');

  const completion = await groq.chat.completions.create({
    model: 'meta-llama/llama-4-scout-17b-16e-instruct',
    messages: [{ role: 'user', content: buildPalpitePrompt(categories, totalRounds, usedQuestions) }],
    temperature: 1.0,
    max_tokens: 2048,
    response_format: { type: 'json_object' },
  });

  const parsed = JSON.parse(completion.choices[0]?.message?.content ?? '') as { perguntas: Question[] };
  if (!Array.isArray(parsed.perguntas) || parsed.perguntas.length === 0)
    throw new Error('Resposta da IA em formato inválido');

  return parsed.perguntas.slice(0, totalRounds).map((q) => ({
    contexto: String(q.contexto),
    pergunta: String(q.pergunta),
    resposta: Number(q.resposta),
    unidade: String(q.unidade),
  }));
}

/** Generate a single replacement question (used by the "Regenerar" button). */
export async function generateSingleQuestion(
  categories: string[],
  usedQuestions: string[] = []
): Promise<Question> {
  if (!API_KEY) throw new Error('VITE_GROQ_API_KEY não configurada no .env.local');

  const completion = await groq.chat.completions.create({
    model: 'meta-llama/llama-4-scout-17b-16e-instruct',
    messages: [{ role: 'user', content: buildPalpitePrompt(categories, 1, usedQuestions) }],
    temperature: 1.1,
    max_tokens: 512,
    response_format: { type: 'json_object' },
  });

  const parsed = JSON.parse(completion.choices[0]?.message?.content ?? '') as { perguntas: Question[] };
  if (!Array.isArray(parsed.perguntas) || parsed.perguntas.length === 0)
    throw new Error('Resposta da IA em formato inválido');

  const q = parsed.perguntas[0];
  return {
    contexto: String(q.contexto),
    pergunta: String(q.pergunta),
    resposta: Number(q.resposta),
    unidade: String(q.unidade),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
//  DUVIDO
// ─────────────────────────────────────────────────────────────────────────────

function duvidoCategories(categories: string[]): string {
  const isGeral = categories.includes('Geral') || categories.length === 0;
  if (isGeral) {
    return `Varie livremente: países, frutas, animais, esportes, jogadores,
    personagens de filmes/séries/games conhecidos, capitais, comidas, tipos de algo
    (tipos de queijo, de macarrão, de dança, etc.), profissões, cores, marcas famosas, etc.`;
  }
  return `Use estas categorias: ${categories.join(', ')}.`;
}

function buildDuvidoPrompt(categories: string[], count: number, used: string[]): string {
  return `
Você é um criador de temas para o jogo de grupo "Duvido".
Uma dupla lança um leilão ("meu parceiro fala X itens em 1 minuto"). Os temas precisam ter muitas respostas.
${avoidLine(used)}
Gere exatamente ${count} tema${count > 1 ? 's' : ''} único${count > 1 ? 's' : ''} com respostas válidas.
${duvidoCategories(categories)}

Regras obrigatórias:
- Cada tema deve ser uma categoria completamente diferente das outras
- O tema deve ter entre 15 e 50 respostas conhecidas pelo público geral
- Forneça exatamente 25 respostas válidas (as mais conhecidas, em português)
- A dica deve ajudar a pensar sem revelar respostas
- Não repita temas ou categorias similares

Responda SOMENTE com JSON válido (sem markdown):
{
  "temas": [
    {
      "categoria": "nome da categoria",
      "dica": "dica breve para quem vai falar",
      "respostas": ["Resposta1", "Resposta2", ...]
    }
  ]
}
`.trim();
}

export async function generateDuvidoThemes(
  categories: string[],
  totalRounds: number,
  usedThemes: string[] = []
): Promise<DuvidoTheme[]> {
  if (!API_KEY) throw new Error('VITE_GROQ_API_KEY não configurada no .env.local');

  const completion = await groq.chat.completions.create({
    model: 'meta-llama/llama-4-scout-17b-16e-instruct',
    messages: [{ role: 'user', content: buildDuvidoPrompt(categories, totalRounds, usedThemes) }],
    temperature: 1.0,
    max_tokens: 4096,
    response_format: { type: 'json_object' },
  });

  const parsed = JSON.parse(completion.choices[0]?.message?.content ?? '') as { temas: DuvidoTheme[] };
  if (!Array.isArray(parsed.temas) || parsed.temas.length === 0)
    throw new Error('Resposta da IA em formato inválido');

  return parsed.temas.slice(0, totalRounds).map((t) => ({
    categoria: String(t.categoria),
    dica: String(t.dica),
    respostas: Array.isArray(t.respostas) ? t.respostas.slice(0, 25).map(String) : [],
  }));
}

/** Generate a single replacement theme (used by the "Regenerar" button). */
export async function generateSingleTheme(
  categories: string[],
  usedThemes: string[] = []
): Promise<DuvidoTheme> {
  if (!API_KEY) throw new Error('VITE_GROQ_API_KEY não configurada no .env.local');

  const completion = await groq.chat.completions.create({
    model: 'meta-llama/llama-4-scout-17b-16e-instruct',
    messages: [{ role: 'user', content: buildDuvidoPrompt(categories, 1, usedThemes) }],
    temperature: 1.1,
    max_tokens: 1024,
    response_format: { type: 'json_object' },
  });

  const parsed = JSON.parse(completion.choices[0]?.message?.content ?? '') as { temas: DuvidoTheme[] };
  if (!Array.isArray(parsed.temas) || parsed.temas.length === 0)
    throw new Error('Resposta da IA em formato inválido');

  const t = parsed.temas[0];
  return {
    categoria: String(t.categoria),
    dica: String(t.dica),
    respostas: Array.isArray(t.respostas) ? t.respostas.slice(0, 25).map(String) : [],
  };
}
