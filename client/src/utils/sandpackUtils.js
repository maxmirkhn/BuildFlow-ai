// Tailwind v4 "browser build": a script that turns Tailwind classes into CSS
// at runtime. Generated sites use Tailwind, so we load it in every preview.
export const TAILWIND_CDN =
    "https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.1.13/dist/index.global.js";

// Files Sandpack's "react" template adds by itself. We never save these,
// we only save the website's own files (App.js, components/..., styles.css).
const TEMPLATE_ONLY_FILES = ["/index.js", "/package.json", "/public/index.html"];

// Sandpack keeps files as { "/App.js": { code: "..." } }.
// Our database keeps them as { "/App.js": "..." }. This converts back.
export function toPlainFiles(sandpackFiles) {
    const plain = {};
    for (const path of Object.keys(sandpackFiles).sort()) {
        if (!TEMPLATE_ONLY_FILES.includes(path)) {
            plain[path] = sandpackFiles[path].code;
        }
    }
    return plain;
}

// Scans source files to detect npm dependencies from import statements
export function detectDependencies(files) {
    const deps = {};
    if (!files) return deps;

    const allCode = Object.values(files).join("\n");
    const filePaths = Object.keys(files);

    const isLocalFileOrFolder = (pkgName) => {
        const name = pkgName.startsWith("@/") ? pkgName.substring(2) : pkgName;
        return (
            pkgName.startsWith("@/") ||
            pkgName === "@" ||
            filePaths.some(p => 
                p === `/${name}` || 
                p.startsWith(`/${name}/`) || 
                p.replace(/\.[^/.]+$/, "") === `/${name}`
            )
        );
    };

    const importRegex = /from\s+['"]([^./][^'"]*)['"]/g;
    let match;
    while ((match = importRegex.exec(allCode)) !== null) {
        const rawImport = match[1];

        // Scoped packages like @scope/package, normal packages like package
        const pkg = rawImport.startsWith("@") && !rawImport.startsWith("@/")
            ? rawImport.split("/").slice(0, 2).join("/")
            : rawImport.split("/")[0];

        // Skip react (included in template), react-dom, and local modules
        if (pkg !== "react" && pkg !== "react-dom" && !isLocalFileOrFolder(pkg)) {
            deps[pkg] = "latest";
        }
    }
    return deps;
}
