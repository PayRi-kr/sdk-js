import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as ts from 'typescript';
import { describe, expect, it } from 'vitest';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function publicDocumentationGaps(): string[] {
  const configPath = resolve(packageRoot, 'tsconfig.json');
  const configFile = ts.readConfigFile(configPath, (fileName) => readFileSync(fileName, 'utf8'));
  if (configFile.error) {
    return [ts.flattenDiagnosticMessageText(configFile.error.messageText, '\n')];
  }
  const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, packageRoot);
  const program = ts.createProgram([resolve(packageRoot, 'src/index.ts')], parsed.options);
  const checker = program.getTypeChecker();
  const indexFile = program.getSourceFile(resolve(packageRoot, 'src/index.ts'));
  if (indexFile === undefined) return ['src/index.ts could not be loaded'];
  const moduleSymbol = checker.getSymbolAtLocation(indexFile);
  if (moduleSymbol === undefined) return ['src/index.ts has no module symbol'];

  const missing: string[] = [];
  const hasDocumentation = (symbol: ts.Symbol): boolean =>
    ts.displayPartsToString(symbol.getDocumentationComment(checker)).trim().length > 0;
  const exportedSymbols = checker.getExportsOfModule(moduleSymbol);

  for (const exported of exportedSymbols) {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    if (!hasDocumentation(symbol)) missing.push(exported.getName());

    for (const declaration of symbol.getDeclarations() ?? []) {
      if (!ts.isClassDeclaration(declaration) && !ts.isInterfaceDeclaration(declaration)) continue;
      for (const member of declaration.members) {
        if (ts.isConstructorDeclaration(member)) continue;
        const memberName = 'name' in member ? member.name : undefined;
        if (memberName === undefined || ts.isPrivateIdentifier(memberName)) continue;
        const modifiers = ts.canHaveModifiers(member) ? ts.getModifiers(member) : undefined;
        if (modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.PrivateKeyword
          || modifier.kind === ts.SyntaxKind.ProtectedKeyword)) continue;
        const memberSymbol = checker.getSymbolAtLocation(memberName);
        if (memberSymbol !== undefined && !hasDocumentation(memberSymbol)) {
          missing.push(`${exported.getName()}.${memberSymbol.getName()}`);
        }
      }
    }
  }

  return [...new Set(missing)].sort();
}

describe('public API documentation', () => {
  it('documents every index export and each public class or interface member', () => {
    const missing = publicDocumentationGaps();
    expect(missing, `TSDoc이 없는 export 또는 멤버: ${missing.join(', ')}`).toEqual([]);
  });
});
