import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const C = require('../../js/dev-text/devtext-core.js');
const { tools } = require('../../scripts/batch-f-tools-data.js');

describe('batch F core logic', () => {
  it('SHA-224 matches the known vector for "abc"', () => {
    expect(C.sha224('abc')).toBe('23097d223405d8228642a477bda255b32aadbce4bda0b3f7e36c9da7');
    expect(C.sha224('')).toBe('d14a028c2a3a2bc9476102bb288234c415a2b01f828ea62ac5b3e42f');
  });
  it('AP case keeps small words lowercase', () => {
    expect(C.convertCase('the lord of the rings', 'ap')).toBe('The Lord of the Rings');
    expect(C.convertCase('a tale of two cities', 'ap')).toBe('A Tale of Two Cities');
  });
  it('JWT signing input is base64url header.payload and round-trips', () => {
    const input = C.jwtSigningInput('{"sub":"123","name":"Test"}');
    expect(input).toMatch(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
    const decoded = C.jwtDecode(input + '.signature');
    expect(decoded.header).toEqual({ alg: 'HS256', typ: 'JWT' });
    expect(decoded.payload.sub).toBe('123');
  });
  it('JWT signing input rejects non-object payloads and other algorithms', () => {
    expect(() => C.jwtSigningInput('[1,2]')).toThrow();
    expect(() => C.jwtSigningInput({}, { alg: 'RS256' })).toThrow();
  });
  it('base64url has no padding or unsafe characters', () => {
    expect(C.base64UrlEncode(new Uint8Array([251, 255, 254]))).toBe('-__-');
  });
  it('formatter aliases beautify graphql/scss/plsql/markdown', () => {
    expect(C.formatCode('query {\nuser {\nname\n}\n}', 'graphql', 'beautify')).toContain('  user {');
    expect(C.formatCode('.a{color:red;.b{margin:0}}', 'scss', 'beautify')).toContain('color:red;');
    expect(C.formatCode('select id from users where id = 1', 'plsql', 'beautify')).toContain('FROM');
    expect(C.formatCode('# T\n\n\n\ntext   \n', 'markdown', 'beautify')).toBe('# T\n\ntext\n');
  });
  it('batch F data has 27 unique exact-source pages', () => {
    expect(tools).toHaveLength(27);
    expect(new Set(tools.map((t) => t.slug)).size).toBe(27);
    expect(tools.some((t) => t.slug === 'handwriting-to-font-converter')).toBe(true);
  });
});
