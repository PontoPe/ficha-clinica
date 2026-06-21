// ── Análise de Bula PDF via Claude API ────────────────────────────────────────

// Em desenvolvimento usa proxy do Vite (evita CORS); em produção chama diretamente
// com o header anthropic-dangerous-direct-browser-access que já está incluído abaixo
const ANTHROPIC_API = import.meta.env.PROD
  ? 'https://api.anthropic.com/v1/messages'
  : '/api/anthropic/v1/messages';
const MODEL = 'claude-haiku-4-5';
const MAX_TOKENS = 2048;               // Aumentado para evitar truncamento do JSON
const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB
export const RATE_LIMIT_RETRY_MS = 35_000;  // espera 35s após erro 429

/** Erro especial para rate-limit — permite retry automático no componente */
export class RateLimitError extends Error {
  constructor() {
    super('rate_limit');
    this.name = 'RateLimitError';
  }
}

export interface BulaInteraction {
  medicamento: string;
  descricao: string;
  gravidade: 'alta' | 'moderada' | 'baixa';
}

export interface BulaAnalysis {
  principioAtivo: string;
  classeTerapeutica: string;
  cuidadosOdontologicos: string;
  interacoesDetectadas: BulaInteraction[];
  contraindicacoes: string;
}

/** Valida o arquivo antes do upload — retorna mensagem de erro ou null se OK */
export function validatePdfFile(file: File): string | null {
  if (!file.type.includes('pdf') && !file.name.toLowerCase().endsWith('.pdf')) {
    return 'Selecione um arquivo PDF.';
  }
  if (file.size > MAX_PDF_BYTES) {
    return `Arquivo muito grande (${(file.size / 1024 / 1024).toFixed(1)} MB). Máximo: 10 MB.`;
  }
  return null;
}

/** Converte File → base64 string (sem prefixo data:) */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]); // remove "data:application/pdf;base64,"
    };
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo.'));
    reader.readAsDataURL(file);
  });
}

/** Envia a bula como PDF para o Claude e retorna análise estruturada */
export async function analyzeBulaPDF(
  pdfBase64: string,
  drugName: string,
  otherMedications: string[],
  apiKey: string,
): Promise<BulaAnalysis> {
  const otherMedsText =
    otherMedications.length > 0
      ? `O paciente também usa os seguintes medicamentos: ${otherMedications.join(', ')}.`
      : 'Este é o único medicamento listado do paciente.';

  const dentalDrugs = [
    'lidocaína', 'mepivacaína', 'bupivacaína', 'articaína',
    'epinefrina (vasoconstritor)', 'felipressina', 'norepinefrina',
    'ibuprofeno', 'diclofenaco', 'nimesulida',
    'paracetamol', 'dipirona',
    'amoxicilina', 'amoxicilina + clavulanato', 'clindamicina', 'metronidazol', 'azitromicina',
    'dexametasona', 'betametasona',
  ].join(', ');

  const prompt = `Você é farmacêutico clínico especializado em odontologia. Analise a bula de "${drugName}".
${otherMedsText}

Retorne SOMENTE o objeto JSON abaixo, sem texto antes ou depois, sem markdown, sem \`\`\`:
{"principioAtivo":"nome do princípio ativo","classeTerapeutica":"classe terapêutica resumida","cuidadosOdontologicos":"cuidados relevantes para o dentista: vasoconstritores, anestésicos locais, risco de sangramento, xerostomia, cicatrização, hiperplasia gengival, imunossupressão, hipotensão postural — máx 3 frases","interacoesDetectadas":[{"medicamento":"nome","descricao":"descrição breve da interação e conduta","gravidade":"alta|moderada|baixa"}],"contraindicacoes":"contraindicações relevantes ou string vazia"}

Regras obrigatórias:
- Se não houver interações, use array vazio []
- Todas as strings em português
- JSON deve ser válido e completo
- Verificar interações com: ${dentalDrugs}`;

  const response = await fetch(ANTHROPIC_API, {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
      'anthropic-beta': 'pdfs-2024-09-25',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'document',
              source: {
                type: 'base64',
                media_type: 'application/pdf',
                data: pdfBase64,
              },
            },
            { type: 'text', text: prompt },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    // Rate limit → erro especial para retry automático no componente
    if (response.status === 429) throw new RateLimitError();

    let msg = `Erro da API (HTTP ${response.status})`;
    try {
      const err = await response.json();
      msg = err?.error?.message ?? err?.message ?? JSON.stringify(err);
    } catch { /* ignore */ }
    throw new Error(msg);
  }

  const data = await response.json();
  const text: string = data?.content?.[0]?.text ?? '';

  if (import.meta.env.DEV) {
    console.debug('[BulaAnalysis] raw response:', text.slice(0, 500));
    console.debug('[BulaAnalysis] stop_reason:', data?.stop_reason);
    console.debug('[BulaAnalysis] tokens:', data?.usage);
  }

  // Extrai o bloco JSON da resposta — o modelo pode incluir texto antes/depois
  // Estratégia 1: bloco JSON em markdown ```json ... ```
  const mdMatch = text.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
  // Estratégia 2: primeiro objeto JSON completo (balanceado)
  const rawJson = mdMatch ? mdMatch[1] : extractBalancedJson(text);

  if (!rawJson) {
    throw new Error(
      `Resposta inesperada da IA${import.meta.env.DEV ? ': ' + text.slice(0, 200) : '. Tente novamente.'}`,
    );
  }

  try {
    return JSON.parse(rawJson) as BulaAnalysis;
  } catch (e) {
    if (import.meta.env.DEV) console.error('[BulaAnalysis] parse error:', e, '\njson:', rawJson.slice(0, 300));
    // Tenta limpar JSON comum: trailing commas, aspas simples
    const cleaned = rawJson
      .replace(/,\s*([}\]])/g, '$1')   // trailing commas
      .replace(/'/g, '"');             // aspas simples
    try {
      return JSON.parse(cleaned) as BulaAnalysis;
    } catch {
      throw new Error('Não foi possível interpretar a resposta da IA. Tente novamente.');
    }
  }
}

/**
 * Extrai o primeiro objeto JSON balanceado de uma string arbitrária.
 * Mais robusto que /\{[\s\S]*\}/ (que é guloso e pega até o último `}`).
 */
function extractBalancedJson(text: string): string | null {
  const start = text.indexOf('{');
  if (start === -1) return null;
  let depth = 0;
  let inStr = false;
  let escape = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (escape) { escape = false; continue; }
    if (c === '\\' && inStr) { escape = true; continue; }
    if (c === '"') { inStr = !inStr; continue; }
    if (inStr) continue;
    if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return null; // JSON incompleto (truncado)
}
