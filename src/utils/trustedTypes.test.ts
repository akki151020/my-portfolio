import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCHEMA_TRUSTED_TYPES_POLICY,
  createJsonLdTrustedPolicy,
  resetCachedSchemaTrustedPolicyForTests,
  toTrustedJsonLdScript,
  assignJsonLdScriptText,
} from './trustedTypes.ts';

test('toTrustedJsonLdScript returns validated string when trustedTypes API is absent', () => {
  resetCachedSchemaTrustedPolicyForTests();
  const payload = JSON.stringify({ '@context': 'https://schema.org', name: 'Abhishek Morkhade' });
  const result = toTrustedJsonLdScript(payload);
  assert.equal(result, payload);
});

test('toTrustedJsonLdScript rejects invalid JSON before assigning script text', () => {
  resetCachedSchemaTrustedPolicyForTests();
  assert.throws(() => {
    toTrustedJsonLdScript('alert(1)//not-json');
  });
});

test('createJsonLdTrustedPolicy creates named schema-ld-json TrustedScript output when trustedTypes API exists', () => {
  resetCachedSchemaTrustedPolicyForTests();
  let createdPolicyName = '';
  const fakeScriptToken = {
    toString: () => '{"ok":true}',
    __isTrustedScript: true,
  };
  const fakeFactory = {
    createPolicy(name: string, opts: { createScript?: (input: string) => string }) {
      createdPolicyName = name;
      return {
        createScript(input: string) {
          const validated = opts.createScript ? opts.createScript(input) : input;
          return {
            toString: () => validated,
            __isTrustedScript: true,
            __validated: validated,
          };
        },
      };
    },
  };

  const policy = createJsonLdTrustedPolicy(fakeFactory);
  assert.ok(policy);
  assert.equal(createdPolicyName, SCHEMA_TRUSTED_TYPES_POLICY);

  const scriptEl = { textContent: '' } as unknown as HTMLScriptElement;
  const jsonText = JSON.stringify({ '@type': 'WebSite', name: 'Official' });
  assignJsonLdScriptText(scriptEl, jsonText, fakeFactory);

  const assigned = (scriptEl as unknown as { textContent: typeof fakeScriptToken }).textContent;
  assert.equal(assigned.__isTrustedScript, true);
  assert.equal(assigned.toString(), jsonText);

  assert.throws(() => {
    assignJsonLdScriptText(scriptEl, '<script>xss()</script>', fakeFactory);
  });
});
