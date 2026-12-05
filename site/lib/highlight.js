// A small highlighter for code listings. It only knows four things, which is
// all the listing style colours: comments (.c), keywords (.k), numbers (.n)
// and strings (.s). Each line becomes <span class="ln">, which draws the
// line number.

const KEYWORDS = {
  python: "and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield",
  js: "async await break case catch class const continue default delete do else export extends false finally for from function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while yield",
  c: "auto break case char const continue default do double else enum extern float for goto if int long register return short signed sizeof static struct switch typedef union unsigned void volatile while",
  sh: "case do done elif else esac fi for function if in then until while",
};
KEYWORDS.javascript = KEYWORDS.ts = KEYWORDS.typescript = KEYWORDS.js;
KEYWORDS.cpp = KEYWORDS.arduino = KEYWORDS.c;
KEYWORDS.bash = KEYWORDS.shell = KEYWORDS.sh;
KEYWORDS.py = KEYWORDS.python;

const HASH_COMMENT = new Set(["python", "py", "sh", "bash", "shell", "yaml", "toml", "gcode"]);

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function highlight(code, lang = "") {
  lang = lang.toLowerCase();
  const kw = new Set((KEYWORDS[lang] || "").split(" ").filter(Boolean));
  const comment = HASH_COMMENT.has(lang) ? "#" : lang in KEYWORDS ? "//" : null;
  const lines = code.replace(/\n$/, "").split("\n");
  return lines.map((line) => `<span class="ln">${line ? colour(line, kw, comment) : ""}</span>`).join("");
}

function colour(line, kw, comment) {
  if (!kw.size && !comment) return esc(line);
  let out = "", i = 0;
  while (i < line.length) {
    const rest = line.slice(i);
    if (comment && rest.startsWith(comment)) { out += `<span class="c">${esc(rest)}</span>`; break; }
    let m;
    if ((m = rest.match(/^[fbrFBR]?("(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?)/)) && (m[0][0] === '"' || m[0][0] === "'" || /["']/.test(m[0][1]))) {
      out += `<span class="s">${esc(m[0])}</span>`; i += m[0].length; continue;
    }
    if ((m = rest.match(/^[A-Za-z_][\w]*/))) {
      out += kw.has(m[0]) ? `<span class="k">${m[0]}</span>` : m[0]; i += m[0].length; continue;
    }
    if ((m = rest.match(/^(?:0x[\da-fA-F]+|\d+(?:\.\d+)?(?:e-?\d+)?)/))) {
      out += `<span class="n">${m[0]}</span>`; i += m[0].length; continue;
    }
    out += esc(line[i]); i++;
  }
  return out;
}
