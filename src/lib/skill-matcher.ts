const skillAliases: Record<string, string[]> = {
  javascript: ["javascript", "java script", "js"],
  js: ["js", "javascript", "java script"],
  typescript: ["typescript", "type script", "ts"],
  ts: ["ts", "typescript", "type script"],
  "node.js": ["node.js", "nodejs", "node js"],
  nodejs: ["nodejs", "node.js", "node js"],
  "next.js": ["next.js", "nextjs", "next js"],
  nextjs: ["nextjs", "next.js", "next js"],
  "machine learning": ["machine learning", "machine-learning", "ml"],
  ml: ["ml", "machine learning", "machine-learning"],
  postgresql: ["postgresql", "postgres"],
  postgres: ["postgres", "postgresql"],
  "scikit-learn": ["scikit-learn", "scikit learn", "sklearn"],
  sklearn: ["sklearn", "scikit-learn", "scikit learn"],
  "rest apis": ["rest api", "rest apis", "restful api", "restful apis"],
  "rest api": ["rest api", "rest apis", "restful api", "restful apis"],
  go: ["go", "golang"],
  golang: ["golang", "go"],
  react: ["react", "react.js", "reactjs"],
};

function findSkillMatch(text: string, skill: string) {
  const aliases = skillAliases[skill.trim().toLowerCase()] ?? [skill.trim()];
  for (const alias of aliases) {
    if (!alias) continue;
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = new RegExp(`(^|[^a-zA-Z0-9])(${escaped})($|[^a-zA-Z0-9])`, "i").exec(text);
    if (match) {
      return {
        start: match.index + match[1].length,
        end: match.index + match[1].length + match[2].length,
      };
    }
  }
  return undefined;
}

export function matchesSkill(text: string, skill: string) {
  return Boolean(findSkillMatch(text, skill));
}

export function isPreferredSkillMention(text: string, skill: string) {
  const match = findSkillMatch(text, skill);
  if (!match) return false;
  const context = text.slice(Math.max(0, match.start - 60), match.end + 60);
  return /(preferred|nice to have|bonus|desirable|preferably)/i.test(context);
}
