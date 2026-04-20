#!/usr/bin/env node

import { Command } from "commander";
import chalk from "chalk";
import { generateProject } from "./generator";

const program = new Command();

program
  .name("quick-api-scaffolder")
  .description("Scaffold a minimal Express + TypeScript REST API")
  .version(require("../package.json").version)
  .argument("<project-name>", "folder name for the new project")
  .option("--no-install", "skip npm install")
  .option("--git", "initialize a git repository")
  .action(async (projectName: string, options: { install?: boolean; git?: boolean }) => {
    try {
      await generateProject({
        projectName,
        install: options.install !== false,
        initGit: Boolean(options.git),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(chalk.red("Error:"), message);
      process.exitCode = 1;
    }
  });

program.parse();
