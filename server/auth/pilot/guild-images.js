for (const button of document.querySelectorAll(".roleHelp button")) {
  button.addEventListener("click",()=>button.focus());
  button.addEventListener("keydown",event=>{if(event.key==="Escape") button.blur()});
}

for (const search of document.querySelectorAll("[data-member-search]")) {
  const rows = [...search.closest("section").querySelectorAll(".roleEditor")];
  const update = () => {
    const query = search.value.trim().toLowerCase();
    for (const row of rows) row.hidden = !row.querySelector("strong").textContent.toLowerCase().includes(query);
    search.nextElementSibling.textContent = rows.filter(row=>!row.hidden).length + " of " + rows.length;
  };
  search.addEventListener("input",update);
  update();
}

for (const form of document.querySelectorAll(".guildImage")) {
  const file = form.elements.namedItem("image");
  const preview = form.querySelector("img");
  const save = form.querySelector("button[type=submit]");
  const status = form.querySelector("[role=status]");
  let url;
  file.addEventListener("change", () => {
    if (url) URL.revokeObjectURL(url);
    const image = file.files[0];
    save.disabled = true;
    preview.hidden = true;
    status.textContent = "";
    if (!image) return;
    if (!["image/jpeg","image/png","image/webp"].includes(image.type) || image.size > 5242880) {
      status.textContent = "Choose a JPG, PNG or WebP up to 5 MB.";
      return;
    }
    url = URL.createObjectURL(image);
    preview.onload = () => {
      preview.hidden = false;
      save.disabled = false;
      status.textContent = "Preview only. Save to apply.";
    };
    preview.onerror = () => { status.textContent = "Unable to preview this image."; };
    preview.src = url;
  });
  async function update(remove) {
    const buttons = form.querySelectorAll("button");
    for (const b of buttons) b.disabled = true;
    file.disabled = true;
    status.textContent = "Saving…";
    try {
      const response = await fetch(form.action + (remove ? "?remove=1" : ""), {
        method:"POST", body: remove ? undefined : file.files[0], redirect:"error",
      });
      if (response.status === 204) {
        location.replace(location.pathname + "?updated=" + form.dataset.kind);
        return;
      }
      status.textContent = [401,403].includes(response.status) ? "Sign in again or check your guild permissions."
        : "Upload failed. Use a still JPG, PNG or WebP up to 5 MB and 25 megapixels.";
    } catch {
      status.textContent = "Could not connect. Please try again.";
    }
    for (const b of buttons) b.disabled = false;
    save.disabled = !url || preview.hidden;
    file.disabled = false;
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (url && !save.disabled) update(false);
  });
  form.querySelector("button[type=button]")?.addEventListener("click", () => {
    if (confirm("Restore the default guild " + form.dataset.kind + "?")) update(true);
  });
}
for (const form of document.querySelectorAll(".roleToggle")) {
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    const button = form.querySelector("button");
    const status = form.closest("section").querySelector(".roleStatus");
    const body = new URLSearchParams(new FormData(form));
    body.set("enabled",button.value);
    button.disabled = true;
    try {
      const response = await fetch(form.action,{method:"POST",body,headers:{Accept:"application/json"}});
      if (response.status !== 204) throw new Error();
      button.setAttribute("aria-pressed",button.value);
      status.textContent = button.getAttribute("aria-label") + (button.value==="true" ? " enabled." : " removed.");
      button.value = String(button.value !== "true");
    } catch {
      status.textContent = "Could not verify the change. Refresh to check your access and the latest roster.";
      form.querySelector(".saveError")?.remove();
      const error = document.createElement("span");
      error.className = "saveError";
      error.textContent = " Refresh to verify";
      form.append(error);
    } finally { button.disabled=false; }
  });
}
