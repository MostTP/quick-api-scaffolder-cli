import path from "path";
import fs from "fs-extra";
import chalk from "chalk";
import { spawnSync } from "child_process";

export interface GenerateOptions {
  projectName: string;
  install: boolean;
  initGit: boolean;
}

function getTemplateDir(): string {
  return path.join(__dirname, "..", "templates", "base-api");
}

function runGit(cwd: string, args: string[]): void {
  const result = spawnSync("git", args, {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed.`);
  }
}

/** Stage and commit after a scaffold step (--git only). */
function gitStageStep(cwd: string, message: string): void {
  runGit(cwd, ["add", "-A"]);
  runGit(cwd, ["commit", "-m", message]);
}

function validateProjectName(name: string): void {
  if (!name || !name.trim()) {
    throw new Error("Project name is required.");
  }
  if (/[/\\]/.test(name)) {
    throw new Error('Project name cannot contain path separators.');
  }
  // npm package name-ish rules (simplified)
  if (!/^[a-z0-9._-]+$/i.test(name)) {
    throw new Error(
      "Project name may only contain letters, numbers, dots, underscores, and hyphens."
    );
  }
}

export async function generateProject(options: GenerateOptions): Promise<void> {
  const { projectName, install, initGit } = options;
  validateProjectName(projectName);

  const cwd = process.cwd();
  const targetDir = path.resolve(cwd, projectName);

  if (await fs.pathExists(targetDir)) {
    throw new Error(`Directory already exists: ${targetDir}`);
  }

  const templateDir = getTemplateDir();
  if (!(await fs.pathExists(templateDir))) {
    throw new Error(`Template not found at ${templateDir}`);
  }

  console.log(chalk.cyan("Creating project"), chalk.bold(projectName));
  await fs.copy(templateDir, targetDir, {
    filter: (src) => !src.includes(`${path.sep}node_modules${path.sep}`),
  });

  if (initGit) {
    console.log(chalk.cyan("Initializing git…"));
    runGit(targetDir, ["init"]);
    console.log(chalk.green("✓"), "Git repository initialized");
    console.log(chalk.cyan("Staging step:"), chalk.dim("copy base template"));
    gitStageStep(targetDir, "scaffold base template");
    console.log(chalk.green("✓"), "Committed:", chalk.dim("scaffold base template"));
  }

  const pkgPath = path.join(targetDir, "package.json");
  const pkg = await fs.readJson(pkgPath);
  pkg.name = projectName.toLowerCase().replace(/_/g, "-");
  await fs.writeJson(pkgPath, pkg, { spaces: 2 });

  console.log(chalk.green("✓"), "Template copied to", chalk.dim(targetDir));

  if (initGit) {
    console.log(chalk.cyan("Staging step:"), chalk.dim("set package name"));
    gitStageStep(targetDir, "set package name");
    console.log(chalk.green("✓"), "Committed:", chalk.dim("set package name"));
  }

  if (install) {
    console.log(chalk.cyan("Installing dependencies…"));
    const npm = spawnSync(
      "npm",
      ["install"],
      {
        cwd: targetDir,
        stdio: "inherit",
        shell: process.platform === "win32",
      }
    );
    if (npm.error) {
      throw npm.error;
    }
    if (npm.status !== 0) {
      throw new Error("npm install failed.");
    }
    console.log(chalk.green("✓"), "Dependencies installed");
    const lockPath = path.join(targetDir, "package-lock.json");
    if (initGit && (await fs.pathExists(lockPath))) {
      console.log(chalk.cyan("Staging step:"), chalk.dim("record lockfile"));
      gitStageStep(targetDir, "install dependencies");
      console.log(chalk.green("✓"), "Committed:", chalk.dim("install dependencies"));
    }
  } else {
    console.log(chalk.yellow("Skipped"), "npm install (--no-install)");
  }

  console.log();
  console.log(chalk.bold.green("Done!"));
  console.log();
  console.log("Next steps:");
  console.log(
    " ",
    chalk.cyan(`cd ${projectName}`)
  );
  if (!install) {
    console.log(" ", chalk.cyan("npm install"));
  }
  console.log(" ", chalk.cyan("cp .env.example .env"));
  console.log(" ", chalk.cyan("npm run dev"));
  console.log();
}
