import { compile, validate, getAvailableGenerators } from "./src/compiler";

const args = process.argv.slice(2);
const command = args[0];

switch (command) {
  case "compile":
    runCompile(args.slice(1));
    break;
  case "validate":
    runValidate(args.slice(1));
    break;
  case "init":
    runInit();
    break;
  case "watch":
    runWatch(args.slice(1));
    break;
  default:
    printHelp();
}

function printHelp(): void {
  console.log(`painter — design system compiler

Usage:
  painter compile <file.pntr> [--out <dir>] [--gen <generators>]
  painter validate <file.pntr>
  painter init
  painter watch <file.pntr> [--out <dir>] [--gen <generators>]

Generators: ${getAvailableGenerators().join(", ")}
`);
}

async function runCompile(args: string[]): Promise<void> {
  const { file, outDir, generators } = parseCompileArgs(args);
  if (!file) {
    console.error("error: no input file specified");
    process.exit(1);
  }

  const source = await Bun.file(file).text();
  const result = compile(source, { generators });

  await Bun.write(`${outDir}/.painter-manifest.json`, JSON.stringify(
    result.files.map((f) => f.path),
    null,
    2,
  ));

  for (const f of result.files) {
    const outPath = `${outDir}/${f.path}`;
    await Bun.write(outPath, f.content);
    console.log(`  wrote ${outPath}`);
  }

  console.log(`\n✓ compiled ${file} → ${result.files.length} files`);
}

async function runValidate(args: string[]): Promise<void> {
  const file = args[0];
  if (!file) {
    console.error("error: no input file specified");
    process.exit(1);
  }

  const source = await Bun.file(file).text();
  const result = validate(source);

  if (result.ok) {
    console.log(`✓ ${file} is valid`);
  } else {
    for (const err of result.errors) {
      console.error(err);
    }
    process.exit(1);
  }
}

async function runInit(): Promise<void> {
  const starter = `palette brand
  50    oklch(0.970 0.014 254.60)
  500   oklch(0.623 0.214 259.13)
  900   oklch(0.282 0.091 267.94)

tokens
  spacing
    base  4px
    sm    8px
    md    16px
    lg    24px
    xl    32px
  radius
    base  0.5rem
    md    0.75rem
    lg    1rem

theme light
  bg        @brand.50
  fg        @brand.900
  primary   @brand.500

theme dark from light
  bg        @brand.900
  fg        @brand.50
`;

  await Bun.write("design-system.pntr", starter);
  console.log("✓ created design-system.pntr");
}

async function runWatch(args: string[]): Promise<void> {
  const { file, outDir, generators } = parseCompileArgs(args);
  if (!file) {
    console.error("error: no input file specified");
    process.exit(1);
  }

  console.log(`watching ${file}…`);

  const compileOnce = async () => {
    try {
      const source = await Bun.file(file).text();
      const result = compile(source, { generators });
      for (const f of result.files) {
        await Bun.write(`${outDir}/${f.path}`, f.content);
      }
      console.log(`✓ recompiled → ${result.files.length} files`);
    } catch (e) {
      console.error(e instanceof Error ? e.message : String(e));
    }
  };

  await compileOnce();

  const watcher = Bun.FileSystemRouter
    ? null
    : null;

  const { watch } = await import("fs");
  watch(file, { persistent: true }, async (event) => {
    if (event === "change") {
      await compileOnce();
    }
  });
}

function parseCompileArgs(args: string[]): {
  file: string | undefined;
  outDir: string;
  generators: string[] | undefined;
} {
  let file: string | undefined;
  let outDir = ".";
  let generators: string[] | undefined;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === "--out" && args[i + 1]) {
      outDir = args[++i]!;
    } else if (arg === "--gen" && args[i + 1]) {
      generators = args[++i]!.split(",");
    } else if (!arg.startsWith("--")) {
      file = arg;
    }
  }

  return { file, outDir, generators };
}
