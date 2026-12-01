import { sleep } from "workflow";

export async function proof(label: string) {
  "use workflow";
  await before(label);
  await sleep("25s");
  await after(label);
  return label;
}

async function before(label: string) {
  "use step";
  console.info(`proof step before ${label}`);
}

async function after(label: string) {
  "use step";
  console.info(`proof step after ${label}`);
}
