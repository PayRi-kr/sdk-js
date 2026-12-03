import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as ts from 'typescript';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const virtualRoot = resolve(packageRoot, 'test/__virtual__');
let previousProgram: ts.Program | undefined;

/** TypeScript 가상 파일 진단입니다. */
export interface TypecheckDiagnostic {
  fileName: string;
  line: number;
  column: number;
  message: string;
}

/** 가상 TypeScript 파일을 검사하고 가상 파일에서 발생한 진단만 반환합니다. */
export function typecheckVirtualFiles(
  files: Record<string, string>,
  overrides: ts.CompilerOptions = {},
): TypecheckDiagnostic[] {
  const virtualFiles = new Map(
    Object.entries(files).map(([name, content]) => [resolve(virtualRoot, name), { fileName: name, content }]),
  );
  const compilerOptions: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'],
    types: ['node'],
    strict: true,
    exactOptionalPropertyTypes: false,
    noEmit: true,
    skipLibCheck: true,
    paths: { '@payri/sdk': [resolve(packageRoot, 'src/index.ts')] },
    ...overrides,
  };
  const host = ts.createCompilerHost(compilerOptions);
  const fileExists = host.fileExists.bind(host);
  const readFile = host.readFile.bind(host);
  const getSourceFile = host.getSourceFile.bind(host);

  host.fileExists = (fileName) => virtualFiles.has(resolve(fileName)) || fileExists(fileName);
  host.readFile = (fileName) => virtualFiles.get(resolve(fileName))?.content ?? readFile(fileName);
  host.getSourceFile = (fileName, languageVersion, onError, shouldCreateNewSourceFile) => {
    const virtualFile = virtualFiles.get(resolve(fileName));
    if (virtualFile !== undefined) return ts.createSourceFile(fileName, virtualFile.content, languageVersion, true);
    return getSourceFile(fileName, languageVersion, onError, shouldCreateNewSourceFile);
  };

  const program = ts.createProgram({
    rootNames: [...virtualFiles.keys()],
    options: compilerOptions,
    host,
    oldProgram: previousProgram,
  });
  previousProgram = program;
  return [...virtualFiles.keys()]
    .flatMap((fileName) => {
      const sourceFile = program.getSourceFile(fileName);
      return sourceFile === undefined ? [] : ts.getPreEmitDiagnostics(program, sourceFile);
    })
    .filter((diagnostic) => diagnostic.file !== undefined && virtualFiles.has(resolve(diagnostic.file.fileName)))
    .map((diagnostic) => {
      const file = diagnostic.file!;
      const { line, character } = file.getLineAndCharacterOfPosition(diagnostic.start ?? 0);
      const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n');
      const virtualFile = virtualFiles.get(resolve(file.fileName))!;
      return {
        fileName: virtualFile.fileName,
        line: line + 1,
        column: character + 1,
        message,
      };
    });
}
