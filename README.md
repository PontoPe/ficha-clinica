# Ficha Clínica Inteligente

Pré-consulta odontológica digital: o paciente preenche a anamnese antes da consulta e o dentista recebe um resumo clínico estruturado — classificação ASA, alertas de interação medicamentosa e avaliação anestésica.

## Princípios

**Local-first / privacidade por padrão (LGPD art. 11).** Dados de saúde não saem do dispositivo sem consentimento explícito:

- Sem servidor: app 100% estático; dados ficam no navegador.
- Rascunho em `localStorage` com expiração automática de 12 h.
- Exportação em arquivo `.json` criptografado (AES-256-GCM + PIN via PBKDF2, 210 k iterações) — `src/utils/fichaCrypto.ts`.
- Consultas online (RxNav, Claude) atrás de toggle de consentimento, **desligado por padrão** — `src/contexts/PrivacyContext.tsx`.
- Leitura de bula em PDF feita **no dispositivo** (pdfjs + parser de seções ANVISA) — `src/utils/bulaParser.ts`. IA só como escalação opcional.

## Arquitetura da análise de medicamentos (cascata)

```
nome digitado
  → catálogo local (medicationDatabase.ts, ~90 fármacos)     sem rede
  → interações locais (localInteractions.ts)                 sem rede
  → PDF da bula: parser ANVISA (bulaParser.ts)               sem rede
  → RxNav/RxNorm (rxnav.ts)                                  opt-in, grátis
  → Claude API (claudeAnalysis.ts)                           opt-in, última instância
```

## Desenvolvimento

```bash
npm install
npm run dev        # http://localhost:5174
npm test           # Vitest (cripto, parser, interações)
npm run build      # tsc + vite build → dist/
```

Stack: React 18 · TypeScript · Vite 7 · Tailwind 3 · Vitest.

## Avisos

- O app não substitui exame clínico nem constitui diagnóstico.
- A análise por IA exige chave própria da Anthropic (por sessão) e envia o PDF da bula + nomes de medicamentos à API. Tudo isso é informado ao usuário antes do envio.
