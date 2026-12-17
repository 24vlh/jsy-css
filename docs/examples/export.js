// The delay stands in for a server preparing the export.
for (const panel of document.querySelectorAll("[data-export]")) {
  const button = panel.querySelector("button");
  const download = panel.querySelector("a");
  const status = panel.querySelector("output");

  button.disabled = false;
  button.addEventListener("click", () => {
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    button.textContent = "Preparing…";
    download.removeAttribute("href");
    download.removeAttribute("download");
    download.setAttribute("aria-disabled", "true");
    status.textContent = "Preparing 3 readings…";

    setTimeout(() => {
      const csv = "Time,Metres\n06:00,2.0\n12:00,1.1\n18:00,3.0\n";
      download.download = "readings.csv";
      download.href = `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;
      download.removeAttribute("aria-disabled");
      button.removeAttribute("aria-busy");
      button.disabled = false;
      button.textContent = "Prepare again";
      status.textContent = "Ready to download · 3 readings";
    }, 1400);
  });
}
