import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { build } from "esbuild";
import { iconFiles } from "./icons.mjs";

const outdir = "dist/jsy-css";
export const stylesheets = [
  "all.css",
  "developer.css",
  "foundation.css",
  "fonts.css",
  "components/icon.css",
  "components/button.css",
  "components/link.css",
  "components/field.css",
  "components/choice.css",
  "components/combobox.css",
  "components/segmented.css",
  "components/chip.css",
  "components/date-time.css",
  "components/reorder.css",
  "components/toast.css",
  "components/switch.css",
  "components/quantity.css",
  "components/file.css",
  "components/status.css",
  "components/progress.css",
  "components/outcomes.css",
  "components/notice.css",
  "components/disclosure.css",
  "components/tabs.css",
  "components/dialog.css",
  "components/tooltip.css",
  "components/popover.css",
  "components/menu.css",
  "components/data.css",
  "components/table.css",
  "components/pagination.css",
  "components/navigation.css",
  "components/toolbar.css",
  "components/meter.css",
  "components/trend.css",
  "components/timeline.css",
  "components/log.css",
  "components/comparison.css",
  "components/dependencies.css",
  "components/steps.css",
  "components/collection.css",
  "components/card.css",
  "components/figure.css",
  "components/video.css",
  "components/prose.css",
  "components/contents.css",
  "components/code.css",
  "components/identity.css",
  "components/link-groups.css",
  "components/story.css",
  "components/article-list.css",
  "components/overview.css",
  "components/visits.css",
  "components/actions.css",
  "components/features.css",
  "components/answer-card.css",
  "components/page-directory.css",
  "patterns/shell.css",
  "patterns/workspace.css",
  "patterns/project.css",
  "patterns/developer.css",
  "patterns/manual.css",
  "patterns/launcher.css",
  "patterns/plan.css",
  "patterns/directory.css",
  "patterns/carousel.css",
  "patterns/gallery.css",
  "patterns/playlist.css",
  "patterns/document.css",
  "patterns/masthead.css",
  "patterns/footer.css",
  "patterns/cover.css",
  "patterns/featured.css",
  "patterns/place.css",
  "patterns/itinerary.css",
  "patterns/invitation.css",
  "patterns/setup.css",
  "patterns/question.css",
];
export async function buildPackage() {
  await mkdir(outdir, { recursive: true });
  await build({
    entryPoints: stylesheets.map((name) => `src/${name}`),
    outbase: "src",
    bundle: true,
    outdir,
    loader: { ".ttf": "file" },
    assetNames: "assets/fonts/[name]",
    legalComments: "none",
    logOverride: { "css-syntax-error": "error" },
  });
  await copyFile("assets/fonts/OFL.txt", `${outdir}/assets/fonts/OFL.txt`);
  await mkdir(`${outdir}/icons`, { recursive: true });
  for (const [file, content] of Object.entries(iconFiles))
    await writeFile(`${outdir}/${file}`, content);
  const manifest = {
    name: "@24vlh/jsy-css",
    version: "1.0.0-rc.2",
    private: true,
    sideEffects: ["**/*.css"],
    exports: Object.fromEntries(
      [...stylesheets, ...Object.keys(iconFiles)].map((name) => [`./${name}`, `./${name}`]),
    ),
  };
  await writeFile(`${outdir}/package.json`, `${JSON.stringify(manifest, null, 2)}\n`);
}

if (import.meta.main) await buildPackage();
