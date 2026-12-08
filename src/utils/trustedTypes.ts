export const SCHEMA_TRUSTED_TYPES_POLICY = 'schema-ld-json';

interface TrustedScriptHandle {
  toString(): string;
}

interface TrustedTypePolicyHandle {
  createScript(input: string): TrustedScriptHandle;
}

interface TrustedTypePolicyFactoryLike {
  createPolicy(
    policyName: string,
    policyOptions: { createScript?: (input: string) => string }
  ): TrustedTypePolicyHandle;
}

let cachedSchemaPolicy: TrustedTypePolicyHandle | null | undefined;

export function getTrustedTypesFactory(
  globalObj: unknown = typeof window !== 'undefined' ? window : undefined
): TrustedTypePolicyFactoryLike | undefined {
  if (!globalObj || typeof globalObj !== 'object') return undefined;
  const candidate = (globalObj as { trustedTypes?: unknown }).trustedTypes;
  if (
    candidate &&
    typeof candidate === 'object' &&
    typeof (candidate as { createPolicy?: unknown }).createPolicy === 'function'
  ) {
    return candidate as TrustedTypePolicyFactoryLike;
  }
  return undefined;
}

export function createJsonLdTrustedPolicy(
  factory?: TrustedTypePolicyFactoryLike
): TrustedTypePolicyHandle | null {
  const tt = factory || getTrustedTypesFactory();
  if (!tt) return null;

  if (!factory && cachedSchemaPolicy !== undefined) {
    return cachedSchemaPolicy;
  }

  try {
    const policy = tt.createPolicy(SCHEMA_TRUSTED_TYPES_POLICY, {
      createScript: (rawJson: string) => {
        // Strictly validate JSON payload before creating TrustedScript
        JSON.parse(rawJson);
        return rawJson;
      },
    });
    if (!factory) {
      cachedSchemaPolicy = policy;
    }
    return policy;
  } catch {
    if (!factory) {
      cachedSchemaPolicy = null;
    }
    return null;
  }
}

export function resetCachedSchemaTrustedPolicyForTests(): void {
  cachedSchemaPolicy = undefined;
}

export function toTrustedJsonLdScript(
  jsonText: string,
  factory?: TrustedTypePolicyFactoryLike
): string | TrustedScriptHandle {
  JSON.parse(jsonText);
  const policy = createJsonLdTrustedPolicy(factory);
  if (policy) {
    return policy.createScript(jsonText);
  }
  return jsonText;
}

export function assignJsonLdScriptText(
  scriptEl: HTMLScriptElement,
  jsonText: string,
  factory?: TrustedTypePolicyFactoryLike
): void {
  const value = toTrustedJsonLdScript(jsonText, factory);
  (scriptEl as unknown as { textContent: string | TrustedScriptHandle }).textContent = value;
}
