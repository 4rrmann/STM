// Validate contracts/examples/*.json against contracts/schemas/*.schema.json
// Requires ajv + ajv-formats:  npm i -D ajv ajv-formats
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv from "ajv";
import addFormats from "ajv-formats";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

let errors = 0;
for (const file of readdirSync(join(root, "schemas")).filter((f) => f.endsWith(".schema.json"))) {
  const name = file.replace(".schema.json", "");
  const schema = JSON.parse(readFileSync(join(root, "schemas", file)));
  const validate = ajv.compile(schema);
  let example;
  try {
    example = JSON.parse(readFileSync(join(root, "examples", `${name}.json`)));
  } catch {
    console.log(`[MISS] ${name}: no example payload`);
    errors++;
    continue;
  }
  if (validate(example)) console.log(`[ OK ] ${name}`);
  else {
    errors++;
    for (const e of validate.errors) console.log(`[FAIL] ${name} ${e.instancePath} ${e.message}`);
  }
}
if (errors) { console.log(`\n${errors} contract error(s).`); process.exit(1); }
console.log("\nAll contracts valid.");
