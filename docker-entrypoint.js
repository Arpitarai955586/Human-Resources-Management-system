const { execSync, spawn } = require("node:child_process");

function run(command) {
  execSync(command, { stdio: "inherit", env: process.env });
}

try {
  console.log("Applying Prisma migrations...");
  run("npx prisma migrate deploy");
  console.log("Database is ready.");
} catch (error) {
  console.error("Migration failed:", error.message || error);
  process.exit(1);
}

const args = process.argv.slice(2);
if (args.length === 0) {
  process.exit(0);
}

const child = spawn(args[0], args.slice(1), {
  stdio: "inherit",
  env: process.env,
});

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
