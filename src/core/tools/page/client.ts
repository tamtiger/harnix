/**
 * The scripts of a page, as constants: the page's policy allows exactly these bytes by hash, so nothing from a plan, a
 * diff or a mock-up can run. They read positions from attributes and write text with `textContent` only.
 */

/** `copyText(text)`: the clipboard, then a selected text box; it says which one worked. */
export const COPY_SCRIPT = `
function copyText(text) {
  var box = document.getElementById("copy-box");
  var status = document.getElementById("copy-status");
  function byHand() {
    box.hidden = false;
    box.value = text;
    box.focus();
    box.select();
    var copied = false;
    try { copied = document.execCommand("copy"); } catch (error) { copied = false; }
    status.textContent = copied ? "Đã sao chép." : "Trình duyệt chặn sao chép: hãy chép nội dung trong ô bên dưới.";
    if (copied) box.hidden = true;
  }
  box.hidden = true;
  if (!navigator.clipboard) { byHand(); return; }
  navigator.clipboard.writeText(text).then(function () { status.textContent = "Đã sao chép."; }, byHand);
}
`;

/** Comments tied to a heading or to `path:line`, kept in this browser until deleted. */
export const REVIEW_SCRIPT = `${COPY_SCRIPT}
(function () {
  var key = "harnix-review:" + document.body.dataset.key;
  var heading = document.body.dataset.title;
  var list = document.getElementById("comments");
  var form = document.getElementById("composer");
  var where = document.getElementById("composer-ref");
  var input = document.getElementById("composer-text");
  var copy = document.getElementById("copy");
  var storage = document.getElementById("storage-status");
  var comments = [];
  var draft = null;
  try {
    var saved = JSON.parse(localStorage.getItem(key) || "[]");
    if (Array.isArray(saved)) comments = saved.filter(function (item) {
      return item && typeof item.ref === "string" && typeof item.text === "string";
    });
  } catch (error) { comments = []; }

  function save() {
    try { localStorage.setItem(key, JSON.stringify(comments)); storage.textContent = ""; }
    catch (error) { storage.textContent = "Trình duyệt không cho lưu tạm: hãy sao chép trước khi đóng trang."; }
  }
  function button(label, action) {
    var element = document.createElement("button");
    element.type = "button";
    element.textContent = label;
    element.addEventListener("click", action);
    return element;
  }
  function edit(ref, quote, index) {
    draft = { ref: ref, quote: quote, index: index };
    where.textContent = ref;
    input.value = index === undefined ? "" : comments[index].text;
    form.hidden = false;
    input.focus();
  }
  function draw() {
    list.textContent = "";
    comments.forEach(function (item, index) {
      var row = document.createElement("li");
      var ref = document.createElement("code");
      ref.textContent = item.ref;
      var text = document.createElement("p");
      text.textContent = item.text;
      row.append(ref, text, button("Sửa", function () { edit(item.ref, item.quote, index); }),
        button("Xóa", function () { comments.splice(index, 1); form.hidden = true; save(); draw(); }));
      list.append(row);
    });
    document.getElementById("count").textContent = String(comments.length);
    copy.disabled = comments.length === 0;
  }
  function indent(text) { return text.split("\\n").join("\\n  "); }
  function markdown() {
    return "Góp ý cho " + heading + ":\\n\\n" + comments.map(function (item) {
      var quote = item.quote ? "\\n  > " + item.quote : "";
      return "- " + item.ref + quote + "\\n  " + indent(item.text);
    }).join("\\n") + "\\n";
  }

  document.addEventListener("click", function (event) {
    var target = event.target.closest("button");
    if (!target) return;
    if (target.dataset.ref) { edit(target.dataset.ref, ""); return; }
    var file = target.closest("[data-path]");
    if (!file || !target.classList.contains("n")) return;
    var row = target.closest("tr");
    var gone = row.className === "d" ? " (dòng đã xóa)" : "";
    edit(file.dataset.path + ":" + target.textContent + gone, row.lastElementChild.textContent.trim().slice(0, 160));
  });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var text = input.value.trim();
    if (!text || !draft) return;
    var item = { ref: draft.ref, quote: draft.quote || "", text: text };
    if (draft.index === undefined) comments.push(item);
    else comments[draft.index] = item;
    form.hidden = true;
    draft = null;
    save();
    draw();
  });
  document.getElementById("composer-cancel").addEventListener("click", function () { form.hidden = true; draft = null; });
  copy.addEventListener("click", function () { copyText(markdown()); });
  draw();
})();
`;

/** Scales each frame to its column, switches the window size, and copies the chosen option with the note. */
export const COMPARE_SCRIPT = `${COPY_SCRIPT}
(function () {
  var SIZES = { desktop: [1440, 900], phone: [390, 844] };
  var size = "desktop";
  var heading = document.body.dataset.title;
  var options = Array.from(document.querySelectorAll(".option"));
  var grid = document.getElementById("options");
  var note = document.getElementById("note");
  var copy = document.getElementById("copy");

  function fit() {
    options.forEach(function (option) {
      var stage = option.querySelector(".stage");
      var frame = option.querySelector("iframe");
      var picture = option.querySelector("img");
      if (picture) picture.style.maxWidth = SIZES[size][0] + "px";
      if (!frame) return;
      var width = SIZES[size][0];
      var height = SIZES[size][1];
      var scale = Math.min(1, stage.clientWidth / width);
      frame.style.width = width + "px";
      frame.style.height = height + "px";
      frame.style.transform = "scale(" + scale + ")";
      frame.style.marginLeft = Math.floor((stage.clientWidth - width * scale) / 2) + "px";
      stage.style.height = Math.ceil(height * scale) + "px";
    });
  }
  function press(buttons, active) {
    buttons.forEach(function (item) { item.setAttribute("aria-pressed", String(item === active)); });
  }
  var sizes = Array.from(document.querySelectorAll("[data-size]"));
  sizes.forEach(function (button) {
    button.addEventListener("click", function () { size = button.dataset.size; press(sizes, button); fit(); });
  });
  var singles = Array.from(document.querySelectorAll(".single"));
  singles.forEach(function (button) {
    button.addEventListener("click", function () {
      var on = button.getAttribute("aria-pressed") !== "true";
      press(singles, on ? button : null);
      grid.classList.toggle("alone", on);
      options.forEach(function (option) { option.hidden = on && !option.contains(button); });
      fit();
    });
  });
  function chosen() { return document.querySelector("input[name=choice]:checked"); }
  document.addEventListener("change", function () { copy.disabled = !chosen(); });
  copy.disabled = !chosen();
  copy.addEventListener("click", function () {
    var text = note.value.trim();
    copyText(heading + "\\nTôi chọn: " + chosen().value + "\\n" + (text ? "Ghi chú: " + text + "\\n" : ""));
  });
  window.addEventListener("resize", fit);
  fit();
})();
`;
