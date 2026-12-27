import { watch } from "node:fs";
import { buildPackage } from "./build.mjs";
import { guideFiles } from "./guide.mjs";
import { previewServer } from "./serve.mjs";

const port = Number(process.env.PORT ?? 4201);
async function build() {
  await buildPackage();
  return guideFiles("dist/jsy-css");
}
let files = await build();
const server = previewServer(() => files);
server.listen(port, "127.0.0.1", () =>
  console.log(`JSY CSS guide at http://127.0.0.1:${server.address().port}/`),
);
let timer;
let queue = Promise.resolve();
for (const folder of ["src", "assets", "docs"]) {
  watch(folder, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      queue = queue
        .then(async () => {
          files = await build();
          console.log("Rebuilt. Refresh the browser.");
        })
        .catch((error) => console.error("Keeping the last successful preview.", error));
    }, 100);
  });
}
