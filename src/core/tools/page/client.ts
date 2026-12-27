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

/**
 * Comments tied to a heading, to `path:line` or to a pin on a picture, kept in this browser until deleted. A pin holds
 * percentages, so it stays in place at every window size, and the mark of the picture it was made on.
 */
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
  var frames = Array.from(document.querySelectorAll("[data-image]"));
  try {
    var saved = JSON.parse(localStorage.getItem(key) || "[]");
    if (Array.isArray(saved)) comments = saved.filter(function (item) {
      return item && typeof item.ref === "string" && typeof item.text === "string" && (!item.pin || isPin(item.pin));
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
  function isPercent(value) { return typeof value === "number" && value >= 0 && value <= 100; }
  function isPin(pin) {
    return typeof pin.image === "string" && typeof pin.mark === "string" && isPercent(pin.x) && isPercent(pin.y);
  }
  function samePicture(a, b) { return a.image === b.image && a.mark === b.mark; }
  function frameOf(pin) {
    return frames.find(function (frame) { return samePicture(pin, frame.dataset); });
  }
  function numberOf(pin, end) {
    return 1 + comments.slice(0, end).filter(function (item) { return item.pin && samePicture(item.pin, pin); }).length;
  }
  function refOf(item, index) {
    if (!item.pin) return item.ref;
    var old = frameOf(item.pin) ? "" : " (ảnh trước đó)";
    return item.pin.image + old + ", ghim " + numberOf(item.pin, index) + " (" + item.pin.x + "% từ trái, " +
      item.pin.y + "% từ trên)";
  }
  function marker(frame, pin, label, action) {
    var element = button(label, action);
    element.classList.add("pin");
    element.style.left = pin.x + "%";
    element.style.top = pin.y + "%";
    frame.append(element);
    return element;
  }
  function drawPins() {
    frames.forEach(function (frame) {
      frame.querySelectorAll(".pin").forEach(function (old) { old.remove(); });
    });
    comments.forEach(function (item, index) {
      var frame = item.pin && frameOf(item.pin);
      if (!frame) return;
      var number = String(numberOf(item.pin, index));
      marker(frame, item.pin, number, function () { editAt(index); })
        .setAttribute("aria-label", "Sửa ghim " + number + ": " + item.text.slice(0, 80));
    });
    if (!draft || !draft.pin || draft.index !== undefined) return;
    marker(frameOf(draft.pin), draft.pin, String(numberOf(draft.pin, comments.length)), function () { input.focus(); });
  }
  function editAt(index) {
    var item = comments[index];
    edit(refOf(item, index), item.quote, index, item.pin);
  }
  function pinAt(frame, x, y) {
    var round = function (value) { return Math.round(Math.min(100, Math.max(0, value)) * 10) / 10; };
    var pin = { image: frame.dataset.image, mark: frame.dataset.mark, x: round(x), y: round(y) };
    edit(refOf({ pin: pin }, comments.length), "", undefined, pin);
  }
  function edit(ref, quote, index, pin) {
    draft = { ref: ref, quote: quote, index: index, pin: pin };
    drawPins();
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
      ref.textContent = refOf(item, index);
      var text = document.createElement("p");
      text.textContent = item.text;
      row.append(ref, text, button("Sửa", function () { editAt(index); }),
        button("Xóa", function () { remove(index); }));
      list.append(row);
    });
    document.getElementById("count").textContent = String(comments.length);
    copy.disabled = comments.length === 0;
    drawPins();
  }
  /** What is being written stays, unless it is an edit of the deleted comment itself. */
  function remove(index) {
    comments.splice(index, 1);
    if (draft && draft.index === index) close();
    if (draft && draft.index > index) draft.index -= 1;
    if (draft && draft.pin)
      where.textContent = refOf(draft, draft.index === undefined ? comments.length : draft.index);
    save();
    draw();
  }
  function close() { form.hidden = true; draft = null; drawPins(); }
  function indent(text) { return text.split("\\n").join("\\n  "); }
  function markdown() {
    return "Góp ý cho " + heading + ":\\n\\n" + comments.map(function (item, index) {
      var quote = item.quote ? "\\n  > " + item.quote : "";
      return "- " + refOf(item, index) + quote + "\\n  " + indent(item.text);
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
    if (draft.pin) { item.ref = draft.pin.image; item.pin = draft.pin; }
    if (draft.index === undefined) comments.push(item);
    else comments[draft.index] = item;
    close();
    save();
    draw();
  });
  document.getElementById("composer-cancel").addEventListener("click", close);
  frames.forEach(function (frame) {
    var aim = { x: 50, y: 50 };
    var steps = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    var cross = null;
    function hide() { if (cross) cross.remove(); cross = null; }
    frame.addEventListener("click", function (event) {
      if (event.target.closest("button")) return;
      var box = frame.getBoundingClientRect();
      pinAt(frame, (event.clientX - box.left) / box.width * 100, (event.clientY - box.top) / box.height * 100);
    });
    frame.addEventListener("keydown", function (event) {
      if (event.target !== frame) return;
      var step = steps[event.key];
      if (event.key === "Enter") { event.preventDefault(); hide(); pinAt(frame, aim.x, aim.y); }
      if (!step) return;
      event.preventDefault();
      var size = event.shiftKey ? 10 : 2;
      aim = { x: Math.min(100, Math.max(0, aim.x + step[0] * size)), y: Math.min(100, Math.max(0, aim.y + step[1] * size)) };
      hide();
      cross = marker(frame, aim, "+", hide);
      cross.classList.add("aim");
      cross.tabIndex = -1;
    });
    frame.addEventListener("blur", hide);
  });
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
