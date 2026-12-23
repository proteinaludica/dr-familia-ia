import { test } from "node:test";
import assert from "node:assert/strict";
import {
  getEligibleModulesForTier,
  loadSystemPromptWithCache,
  validatePromptFiles,
  TierType,
} from "../lib/claude/prompt-loader";

const TIERS: TierType[] = ["free", "paid"];
const REQUIRED_CORE = ["02_", "03_", "04_", "05_", "06_", "08_", "09_", "10_", "11_"];

for (const tier of TIERS) {
  test(`${tier}: o núcleo inclui todos os blocos CORE`, () => {
    const { fixed } = getEligibleModulesForTier(tier);
    for (const prefix of REQUIRED_CORE) {
      assert.ok(fixed.some((f) => f.startsWith(prefix)), `falta ${prefix}`);
    }
    assert.equal(new Set(fixed).size, fixed.length);
    assert.deepEqual(validatePromptFiles(tier).missing, []);
  });

  test(`${tier}: os alertas do Bloco 7 chegam ao modelo em qualquer mensagem`, async () => {
    for (const msg of ["bom dia", "dói-me o peito", "quero desaparecer, não aguento mais"]) {
      const { coreBlock } = await loadSystemPromptWithCache(tier, msg);
      assert.match(coreBlock.text, /### 7\.1 Alertas automáticos/);
      assert.match(coreBlock.text, /Dor torácica.*\*\*112\*\*/);
      assert.match(coreBlock.text, /Ideação suicida em qualquer idade.*808 24 24 24.*112/);
      assert.match(coreBlock.text, /### 7\.5 Incerteza/);
    }
  });

  test(`${tier}: o Anexo L tem conteúdo de saúde mental`, async () => {
    const { modulesBlock } = await loadSystemPromptWithCache(tier, "tive um ataque de pânico");
    assert.ok(modulesBlock);
    assert.match(modulesBlock.text, /L\.1\.4 Red lines de saúde mental/);
    assert.doesNotMatch(modulesBlock.text, /^TODO$/m);
  });
}
