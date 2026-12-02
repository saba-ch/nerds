import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { BaseBuilder } from "@workflow/builders";

class Builder extends BaseBuilder {
  override async build() {
    const outputDir = join(this.config.workingDir, ".workflow");
    await mkdir(outputDir, { recursive: true });
    await this.createCombinedBundle({
      inputFiles: await this.getInputFiles(),
      stepsOutfile: join(outputDir, "__step_registrations.mjs"),
      flowOutfile: join(outputDir, "flow.mjs"),
      tsconfigPath: await this.findTsConfigPath(),
      format: "esm",
      // Without these two, every package and lib file a step imports is copied into the output.
      bundleFinalOutput: false,
      externalizeNonSteps: true,
    });
  }
}

await new Builder({
  buildTarget: "standalone",
  dirs: ["src/workflows"],
  workingDir: process.cwd(),
  discoverWorkflowsInNodeModules: false,
  stepsBundlePath: "",
  workflowsBundlePath: "",
  webhookBundlePath: "",
}).build();
