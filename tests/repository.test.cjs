const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.resolve(root, file), "utf8");

// GitHub and Linux check the spelling of a path even when Windows accepts it.
function checkPath(from, link) {
  const dest = path.resolve(root, path.dirname(from), link);
  const relative = path.relative(root, dest);
  assert.ok(!relative.startsWith("..") && !path.isAbsolute(relative), link);
  let dir = root;
  for (const part of relative.split(path.sep)) {
    assert.ok(fs.readdirSync(dir).includes(part), from + " -> " + link);
    dir = path.join(dir, part);
  }
}

test("all offline scripts, styles and local media resolve from the application entry", () => {
  const links = Array.from(read("index.html").matchAll(/(?:src|href)="([^"]+)"/g), m => m[1]);
  for (const file of links) {
    assert.match(file, /^(src|assets)\//);
    checkPath("index.html", file);
  }
  for (const name of fs.readdirSync(path.join(root, "src"), {recursive:true})) {
    const file = "src/" + name.split(path.sep).join("/");
    if (/\.(js|css)$/.test(file)) assert.equal(links.filter(l => l === file).length, 1, file);
    if (file.endsWith(".css")) {
      for (const [, url] of read(file).matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
        if (!url.startsWith("#")) checkPath(file, url);
      }
    }
  }
});

test("the project page, handbooks and third-party credits use valid local links", () => {
  const files = ["README.md", "docs/guide.md", "docs/development.md", "docs/design-review.md",
    "assets/audio/README.md", "assets/fonts/README.md"];
  for (const file of files) {
    for (const [, href, src] of read(file).matchAll(/\]\(([^)]+)\)|<img\s+src="([^"]+)"/g)) {
      const link = href || src;
      if (link && !/^(https?:|#)/.test(link)) checkPath(file, link.split("#")[0]);
    }
  }
});
