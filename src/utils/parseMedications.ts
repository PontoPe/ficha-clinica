export function parseMedicationNames(text: string): string[] {
  return text
    .split(/[,;\n]+/)
    .map(raw =>
      raw
        // Remove dosagem: "50mg", "75mcg", "500UI", etc.
        .replace(/\b\d+[\.,]?\d*\s*(mg|mcg|ml|g|ui|u\.i|µg|cp|cápsulas?|comprimidos?|gotas?|%)\b.*/gi, '')
        // Remove posologia
        .replace(/\b(1x|2x|3x|uma\s+vez|duas\s+vezes|\d+\s*\/\s*dia|ao\s+dia|diário|manhã|noite|em\s+jejum)\b.*/gi, '')
        // Remove parênteses e conteúdo
        .replace(/\(.*?\)/g, '')
        .trim()
    )
    .filter(s => s.length > 2);
}
