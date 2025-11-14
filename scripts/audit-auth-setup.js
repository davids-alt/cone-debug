/**
 * 🔍 Auth Setup Audit Script
 * Run with:  node scripts/audit-auth-setup.js
 *
 * This scans your project for any Supabase authentication usage
 * and prints out a summary of login, signup, and role-based logic.
 */

import fs from "fs";
import path from "path";

const projectRoot = process.cwd();
const targetFolders = ["app", "utils", "hooks", "services", "components"];
const outputFile = path.join(projectRoot, "auth_audit_report.md");

const patterns = [
  /supabase\.auth\.[a-zA-Z_]+/g,        // auth actions
  /signIn/gi,
  /signUp/gi,
  /role/gi,
  /vendor_id/gi,
  /courier_id/gi,
  /user_profiles/gi
];

let report = `# 🔐 Supabase Auth Setup Report\n\nScanned on ${new Date().toLocaleString()}\n\n`;

function scanDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      scanDir(fullPath);
    } else if (/\.(ts|tsx|js|jsx)$/.test(file)) {
      const content = fs.readFileSync(fullPath, "utf-8");
      const matches = patterns.flatMap((regex) => content.match(regex) || []);
      if (matches.length > 0) {
        report += `## 📄 ${path.relative(projectRoot, fullPath)}\n`;
        report += `Matches found: ${matches.length}\n\n`;
        report += "```\n" + matches.join("\n") + "\n```\n\n";
      }
    }
  }
}

console.log("🔎 Scanning project for Supabase Auth usage...");
for (const folder of targetFolders) {
  const dir = path.join(projectRoot, folder);
  if (fs.existsSync(dir)) scanDir(dir);
}

fs.writeFileSync(outputFile, report);
console.log(`✅ Auth audit complete. Report saved to: ${outputFile}`);
