import { readFile, writeFile } from 'node:fs/promises';

const spec = JSON.parse(await readFile(new URL('../openapi/v1.json', import.meta.url), 'utf8'));
const catalog = spec['x-payri-error-catalog'];

if (catalog === null || typeof catalog !== 'object' || Array.isArray(catalog)) {
  throw new TypeError('openapi/v1.json must define an x-payri-error-catalog object.');
}

const errorCodes = Object.keys(catalog).sort();
const errorDetails = [];
const scopes = new Set();

function schemaError(code, path, reason) {
  throw new TypeError(`Unsupported error details schema for ${code} at ${path}: ${reason}`);
}

function descriptionComment(description, indentation) {
  if (typeof description !== 'string' || description.length === 0) return [];
  const safeDescription = description.replace(/\s+/g, ' ').replace(/\*\//g, '*\\/');
  return [`${indentation}/** ${safeDescription} */`];
}

function propertyName(name) {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name) ? name : JSON.stringify(name);
}

function schemaType(schema, code, path, indentation) {
  if (schema === null || typeof schema !== 'object' || Array.isArray(schema)) {
    schemaError(code, path, 'expected a JSON Schema object');
  }

  for (const key of ['$ref', 'anyOf', 'oneOf', 'allOf']) {
    if (Object.hasOwn(schema, key)) schemaError(code, `${path}.${key}`, `${key} is not supported`);
  }

  if (Array.isArray(schema.type)) schemaError(code, `${path}.type`, 'type arrays are not supported');

  if (schema.type === 'string') {
    if (schema.enum === undefined) return 'string';
    if (!Array.isArray(schema.enum) || !schema.enum.every((value) => typeof value === 'string')) {
      schemaError(code, `${path}.enum`, 'string enums must contain only strings');
    }
    return schema.enum.map((value) => JSON.stringify(value)).join(' | ') || 'never';
  }

  if (schema.type === 'integer' || schema.type === 'number') return 'number';
  if (schema.type === 'boolean') return 'boolean';

  if (schema.type !== 'object') {
    schemaError(code, `${path}.type`, `unsupported type ${JSON.stringify(schema.type)}`);
  }

  const properties = schema.properties ?? {};
  if (properties === null || typeof properties !== 'object' || Array.isArray(properties)) {
    schemaError(code, `${path}.properties`, 'properties must be an object');
  }

  const required = schema.required ?? [];
  if (!Array.isArray(required) || !required.every((name) => typeof name === 'string')) {
    schemaError(code, `${path}.required`, 'required must be an array of property names');
  }

  if (schema.additionalProperties !== undefined
    && schema.additionalProperties !== false
    && schema.additionalProperties !== true) {
    schemaError(code, `${path}.additionalProperties`, 'only true or false is supported');
  }

  const members = Object.entries(properties).map(([name, propertySchema]) => {
    const memberIndent = `${indentation}  `;
    const comments = descriptionComment(propertySchema?.description, memberIndent);
    const optional = required.includes(name) ? '' : '?';
    const type = schemaType(propertySchema, code, `${path}.properties.${name}`, memberIndent);
    return [...comments, `${memberIndent}${propertyName(name)}${optional}: ${type};`].join('\n');
  });

  if (schema.additionalProperties === true) {
    members.push(`${indentation}  [key: string]: unknown;`);
  }

  if (members.length === 0) return '{}';
  return `{\n${members.join('\n')}\n${indentation}}`;
}

for (const code of errorCodes) {
  const entry = catalog[code];
  if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
    schemaError(code, `x-payri-error-catalog.${code}`, 'catalog entry must be an object');
  }
  if (!Object.hasOwn(entry, 'details')) continue;
  if (entry.details === null || typeof entry.details !== 'object' || Array.isArray(entry.details)) {
    schemaError(code, `x-payri-error-catalog.${code}.details`, 'details must be an object schema');
  }
  if (entry.details.type !== 'object') {
    schemaError(code, `x-payri-error-catalog.${code}.details.type`, 'details type must be object');
  }
  errorDetails.push({
    code,
    description: entry.details.description,
    type: schemaType(entry.details, code, `x-payri-error-catalog.${code}.details`, '  '),
  });
}

for (const operationGroup of [spec.paths, spec.webhooks]) {
  for (const pathItem of Object.values(operationGroup ?? {})) {
    for (const operation of Object.values(pathItem ?? {})) {
      if (operation === null || typeof operation !== 'object' || !('operationId' in operation)) continue;
      for (const scope of operation['x-payri-scope'] ?? []) scopes.add(scope);
    }
  }
}

function typeDeclaration(name, values, description) {
  const comment = description === undefined ? '' : `/** ${description} */\n`;
  return `${comment}export type ${name} =\n${values.map((value) => `  | ${JSON.stringify(value)}`).join('\n')};`;
}

const output = [
  '// 이 파일은 openapi/v1.json 에서 생성됩니다. 직접 수정하지 마세요.',
  '',
  typeDeclaration('PayriKnownErrorCode', errorCodes, '현재 명세에 정의된 오류 코드입니다.'),
  '',
  typeDeclaration('ApiKeyScope', [...scopes].sort(), 'API 키에 부여할 수 있는 권한 scope입니다.'),
  '',
  '/** 오류 코드별 details 형태입니다. */',
  'export interface PayriErrorDetailsByCode {',
  ...errorDetails.flatMap(({ code, description, type }) => [
    ...descriptionComment(description, '  '),
    `  ${JSON.stringify(code)}: ${type};`,
  ]),
  '}',
  '',
].join('\n');

await writeFile(new URL('../src/generated/spec-extensions.ts', import.meta.url), output, 'utf8');
