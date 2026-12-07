export function mountDropdowns(root, signal) {
  const listen = (element, event, handler) =>
    element.addEventListener(event, handler, { signal });

  function close(control, restoreFocus = false) {
    control.menu.hidden = true;
    control.trigger.setAttribute("aria-expanded", "false");
    if (restoreFocus) control.trigger.focus();
  }

  const controls = Array.from(root.querySelectorAll("select"), (select) => {
    const label = select.labels?.[0];
    const labelText = label
      ? Array.from(label.childNodes)
          .filter((node) => node.nodeType === Node.TEXT_NODE || node.classList?.contains("field-label"))
          .map((node) => node.textContent.trim()).filter(Boolean).join(" ")
      : "";
    const originallyHidden = select.hidden;
    const field = document.createElement("span");
    field.className = "shared-dropdown";
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "dropdown-trigger";
    trigger.setAttribute("aria-expanded", "false");
    const value = document.createElement("span");
    value.className = "dropdown-value";
    trigger.append(value);
    const menu = document.createElement("span");
    menu.id = select.id + "-options";
    menu.className = "dropdown-menu";
    menu.hidden = true;
    menu.setAttribute("role", "group");
    menu.setAttribute("aria-label", labelText || "선택 항목");
    trigger.setAttribute("aria-controls", menu.id);
    field.append(trigger, menu);
    select.after(field);
    select.hidden = true;
    const control = { select, field, trigger, menu, value, labelText, originallyHidden };
    listen(trigger, "click", () => {
      if (!menu.hidden) return close(control);
      for (const other of controls) close(other);
      refreshControl(control);
      menu.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
    });
    listen(menu, "click", (event) => {
      const option = event.target.closest("button[data-value]");
      if (!option) return;
      select.value = option.dataset.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      close(control, true);
    });
    listen(field, "keydown", (event) => {
      if (event.key !== "Escape" || menu.hidden) return;
      event.preventDefault();
      close(control, true);
    });
    listen(field, "focusout", (event) => {
      if (!field.contains(event.relatedTarget)) close(control);
    });
    return control;
  });

  function refreshControl(control) {
    const { select, field, trigger, menu, value, labelText } = control;
    value.textContent = select.selectedOptions[0]?.textContent.trim() || "선택";
    trigger.setAttribute("aria-label", [labelText, value.textContent].filter(Boolean).join(" · "));
    if (field.closest("[hidden]")) close(control);
    const options = Array.from(select.options).filter((option) => !option.hidden);
    const signature = JSON.stringify(options.map(({ value, label, disabled, selected }) => [value, label, disabled, selected]));
    if (control.signature === signature) return;
    control.signature = signature;
    menu.replaceChildren(...options.map((option) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.value = option.value;
      button.textContent = option.label;
      button.disabled = option.disabled;
      button.setAttribute("aria-pressed", String(option.selected));
      return button;
    }));
  }
  const refresh = () => controls.forEach(refreshControl);
  listen(root, "change", refresh);
  listen(document, "pointerdown", (event) => {
    for (const control of controls) {
      if (!control.field.contains(event.target)) close(control);
    }
  });
  refresh();
  return {
    refresh,
    dispose() {
      for (const { select, field, originallyHidden } of controls) {
        field.remove();
        select.hidden = originallyHidden;
      }
    },
  };
}
