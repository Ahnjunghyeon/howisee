import { astigmaticApertureOffsets } from "./vision-optics.js";

export function mountVision(root) {
  const $ = (id) => root.querySelector("#" + id);
  const lifecycle = new AbortController();
  const on = (target, type, listener, options = {}) =>
    target.addEventListener(type, listener, {
      ...options,
      signal: lifecycle.signal,
    });
  const dialog = root.parentElement.querySelector("#shareDialog");
  const matrix = root.parentElement.querySelector("#matrix");
  const tritanA = root.parentElement.querySelector("#tritanA");
  const tritanB = root.parentElement.querySelector("#tritanB");
  const stage = $("stage"),
    raw = $("raw"),
    filtered = $("filtered"),
    overlay = $("overlay");
  const primary = raw.getContext("2d"),
    result = filtered.getContext("2d"),
    layer = overlay.getContext("2d");
  const buffer = document.createElement("canvas"),
    blur = buffer.getContext("2d");
  const photos = { night: new Image(), alley: new Image() };
  const roadDepth = [
    [{ x: 0, y: 0, w: 1, h: 1 }, 60],
    [{ x: 0, y: 0.56, w: 1, h: 0.44 }, 0.6],
    [{ x: 0.323, y: 0.329, w: 0.182, h: 0.197 }, 12],
    [{ x: 0.506, y: 0.103, w: 0.252, h: 0.112 }, 18],
  ];
  const ui = {
    split: $("split"),
    intensity: $("intensity"),
    angle: $("angle"),
    color: $("colorType"),
    status: $("status"),
    hint: $("stageHint"),
    seek: $("seek"),
    playback: $("playback"),
  };
  const presets = {
    myopia: {
      name: "근시",
      strength: 65,
      examples: [-1, -3, -5],
      summary: "",
      instruction: "앞차 번호판과 가까운 내비 화면을 비교해 보세요.",
    },
    astigmatism: {
      name: "난시",
      strength: 60,
      examples: [-0.75, -1.5, -3],
      summary:
        "난시 축과 초점에 따라 가로획과 세로획의 선명도가 달라질 수 있어요.",
      instruction:
        "룸미러 속 헤드라이트나 앞차 브레이크등을 보며 번짐 방향을 바꿔보세요.",
    },
    hyperopia: {
      name: "원시",
      strength: 65,
      examples: [1, 3, 5],
      summary: "가까운 글자에 초점을 맞추기 어려운 느낌을 비교해 보세요.",
      instruction:
        "가까이 있는 내비게이션 화면과 앞유리 밖 풍경을 비교해 보세요.",
    },
    color: {
      name: "색맹 체험",
      strength: 100,
      instruction:
        "신호등과 브레이크등의 색이 어떻게 달라지는지 비교해 보세요.",
    },
  };
  // Machado, Oliveira and Fernandes (2009), matrices at the dichromacy endpoint.
  const colorMatrices = {
    protan: [
      0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882,
      -0.048116, 1.051998,
    ],
    deutan: [
      0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182,
      0.04294, 0.968881,
    ],
    mono: [
      0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722,
    ],
  };
  // Brettel–Viénot–Mollon (1997), linear-sRGB projections from DaltonLens.
  const tritanPlanes = [
    [
      1.01354, 0.14268, -0.15622, -0.01181, 0.87561, 0.13619, 0.07707, 0.81208,
      0.11085,
    ],
    [
      0.93337, 0.19999, -0.13336, 0.05809, 0.82565, 0.11626, -0.37923, 1.13825,
      0.24098,
    ],
  ];
  const identity = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const hash = new URLSearchParams(location.hash.slice(1));
  const validMode = (value) =>
    Object.hasOwn(presets, value) ? value : "myopia";
  const bounded = (key, fallback, max) => {
    const value = hash.get(key);
    return /^\d{1,3}$/.test(value ?? "")
      ? Math.min(max, Number(value))
      : fallback;
  };
  let scene =
    hash.get("scene") === "alley" || (hash.has("blur") && !hash.has("scene"))
      ? "alley"
      : "night";
  let mode = validMode(hash.get("mode")),
    glasses = null,
    local = null,
    pending = null;
  let frame = 0,
    videoFrame = 0,
    drag = null,
    picking = false,
    sizing = null,
    fitAspect = 16 / 9;
  const regions = {};
  const strengthByMode = Object.fromEntries(
    Object.entries(presets).map(([id, preset]) => [id, preset.strength]),
  );
  strengthByMode[mode] = bounded("strength", strengthByMode[mode], 100);

  ui.split.value = bounded("split", 30, 100);
  ui.color.value =
    hash.get("type") === "tritan" ||
    Object.hasOwn(colorMatrices, hash.get("type"))
      ? hash.get("type")
      : "protan";
  const isAlley = () => scene === "alley";
  const opticalMode = () => !isAlley() && mode !== "color";
  const fromHash = (key, fallback, min, max) => {
    const value = hash.get(key);
    return value !== null && /^-?\d+(?:\.\d+)?$/.test(value)
      ? Math.min(max, Math.max(min, Number(value)))
      : fallback;
  };
  const hyperopiaExampleReserve = 2.5;
  // At the 60 m reference target, the new −4 D blur matches the previous −1 D blur.
  const myopiaBlurScale = (1 - 1 / 60) / (4 - 1 / 60);
  const optics = {};
  for (const id of ["myopia", "astigmatism", "hyperopia"]) {
    optics[id] = {
      sphere: id === "myopia" ? -1 : id === "hyperopia" ? 3 : 0,
      cylinder: -1.5,
      reserve: id === "hyperopia" ? hyperopiaExampleReserve : 4,
      axis: 30,
      focus: 12,
    };
  }
  if (optics[mode]) {
    const values = optics[mode];
    values.sphere = fromHash(
      "sph",
      values.sphere,
      mode === "hyperopia" ? 0 : -12,
      mode === "myopia" ? 0 : 8,
    );
    values.cylinder = fromHash("cyl", values.cylinder, -6, 0);
    values.reserve = fromHash("reserve", values.reserve, 0, 10);
    values.axis = bounded("angle", 30, 180);
    values.focus = fromHash("focus", 12, 0.4, 60);
  }
  let subjectDistance = 20,
    comparison = "split";
  const savedAlleyPower = hash.get("alleyPower");
  $("alleyPower").value = ["-1", "-3", "-4", "-6"].includes(savedAlleyPower)
    ? savedAlleyPower
    : "-4";
  const fullArea = { x: 0, y: 0, w: 1, h: 1 };
  const activeStrength = () => strengthByMode[mode];
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const media = () => local?.element ?? photos[scene];
  function message(value = "") {
    ui.status.textContent = value;
  }
  function schedule() {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        render();
      });
  }
  function updateControls() {
    const alley = isAlley(),
      region = !!local && opticalMode();
    $("lab").hidden = alley;
    $("night").setAttribute("aria-pressed", scene === "night");
    $("alley").setAttribute("aria-pressed", alley);
    $("closeFile").hidden = !local && !pending;
    $("filename").hidden = !local;
    $("filename").textContent = local?.name ?? "";
    $("caption").textContent = alley
      ? "안경을 들어 골목의 심야 세탁소 간판을 찾아보세요."
      : local
        ? "비교선을 옮기거나 원본만·효과만 버튼으로 확인하세요."
        : "서울 세종대로 · 광화문 방면 재현 이미지";
    for (const button of $("modes").querySelectorAll("button")) {
      button.setAttribute("aria-pressed", button.dataset.mode === mode);
    }
    $("comparison").hidden = !local;
    stage.setAttribute("aria-busy", String(!!pending));
    if (!alley)
      $("after").textContent =
        mode === "color" ? "색맹 체험" : presets[mode].name + " 효과";
    updateOptics(region);
    $("colorOptions").hidden = $("colorLimit").hidden =
      alley || mode !== "color";
    $("regionTools").hidden = !region;
    $("resetRegion").hidden = !regions[mode];
    $("selectRegion").textContent = picking
      ? "영역 선택 취소"
      : "사진에서 영역 선택";
    $("park").hidden = !alley;
    $("instruction").textContent = alley
      ? "마우스나 손가락으로 렌즈를 움직이세요. 방향키로도 움직일 수 있어요."
      : region
        ? "사진 전체에 효과가 적용됩니다. 일부의 거리를 다르게 보려면 사진에서 영역을 선택하세요."
        : presets[mode].instruction;
    $("alleyPowerRow").hidden = !alley;
    $("intensityRow").hidden = ui.intensity.hidden = alley || opticalMode();
    ui.intensity.value = activeStrength();
    $("strength").value = activeStrength() + "%";

    ui.playback.hidden = !local?.video;
    updateTool();
    updateSplit();
    schedule();
  }
  function updateOptics(region) {
    $("optics").hidden = !opticalMode();
    if (!opticalMode()) return;
    const values = optics[mode],
      astigmatic = mode === "astigmatism";
    $("cylinderRow").hidden = $("angleOptions").hidden = !astigmatic;
    $("effectSummary").textContent = presets[mode].summary;
    $("sphereLabel").textContent = "안경 도수";
    updateExamples();
    $("subjectRow").hidden = !region;
    $("subjectDistance").value = String(subjectDistance);
    const bounds =
      mode === "myopia" ? [-12, 0] : mode === "hyperopia" ? [0, 8] : [-12, 8];
    $("sphere").min = bounds[0];
    $("sphere").max = bounds[1];
    for (const [id, key] of [
      ["sphere", "sphere"],
      ["cylinder", "cylinder"],
      ["angle", "axis"],
    ])
      $(id).value = values[key];
    const focusChoices = region
      ? [
          [0.4, "가까운 대상"],
          [2, "중간 거리"],
          [20, "먼 대상"],
        ]
      : [
          [0.6, "내비게이션"],
          [12, "앞차"],
          [18, "룸미러 속 뒤차"],
          [60, "먼 표지판"],
        ];
    $("focusDistance").replaceChildren(
      ...focusChoices.map(([distance, label]) => new Option(label, distance)),
    );
    $("focusDistance").value = focusChoices.some(
      ([distance]) => distance === values.focus,
    )
      ? values.focus
      : region
        ? subjectDistance
        : 12;
  }
  function updateExamples() {
    const astigmatic = mode === "astigmatism";
    const values = optics[mode];
    const group = $("examplePowers");
    group.setAttribute(
      "aria-label",
      astigmatic ? "난시 도수 예시" : "안경 도수 예시",
    );
    if (mode === "myopia") {
      const power = Math.abs(values.sphere);
      $("effectSummary").textContent = power
        ? `−${power.toFixed(2)}도(D) 근시라면, 눈에 힘을 빼고 초점이 맞는 가장 먼 거리는 약 ${Math.round(100 / power)} cm입니다. (난시를 제외한 간단한 계산)`
        : "0.00도(D)에서는 근시로 인한 흐림이 없습니다.";
    }
    for (const button of group.querySelectorAll("button")) {
      const index = Number(button.dataset.level);
      const example = presets[mode].examples[index];
      button.textContent =
        (example < 0 ? "−" : "+") + Math.abs(example) + "도(D)";
      const power = astigmatic ? values.cylinder : values.sphere;
      const presetIsActive =
        power === presets[mode].examples[index] &&
        (mode !== "hyperopia" || values.reserve === hyperopiaExampleReserve);
      button.setAttribute("aria-pressed", String(presetIsActive));
    }
  }
  on($("examplePowers"), "click", (event) => {
    const button = event.target.closest("button[data-level]");
    if (!button) return;
    const values = optics[mode];
    values[mode === "astigmatism" ? "cylinder" : "sphere"] =
      presets[mode].examples[Number(button.dataset.level)];
    if (mode === "hyperopia") values.reserve = hyperopiaExampleReserve;
    if (comparison === "original") comparison = "split";
    updateControls();
  });
  function updateTool() {
    const alley = isAlley();
    ui.split.hidden = alley || picking || comparison !== "split";
    $("before").hidden = alley || comparison === "effect";
    $("after").hidden = alley || comparison === "original";
    $("divider").hidden = ui.split.hidden;
    for (const button of $("comparison").querySelectorAll("button")) {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.view === comparison),
      );
    }
    ui.hint.hidden = !picking && (!alley || !!glasses);
    ui.hint.textContent = picking
      ? "효과를 적용할 부분을 드래그하세요"
      : "안경을 끌어 올려 보세요";
    stage.tabIndex = alley || picking ? 0 : -1;
    stage.setAttribute(
      "aria-label",
      alley ? "안경으로 보는 밤 골목" : "시야 효과 비교 화면",
    );
    stage.dataset.tool = alley ? "glasses" : picking ? "region" : "compare";
  }
  function updateSplit() {
    const split =
      comparison === "original"
        ? 100
        : comparison === "effect"
          ? 0
          : ui.split.value;
    stage.style.setProperty("--split", split + "%");
    ui.split.setAttribute("aria-valuetext", "원본 " + ui.split.value + "%");
  }
  function resize() {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, 1440 / w, 1200 / h);
    for (const canvas of [raw, filtered, overlay, buffer]) {
      const width = Math.round(w * ratio),
        height = Math.round(h * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    }
    schedule();
  }
  function contentBox() {
    const { width: w, height: h } = raw;
    const width = Math.min(w, h * fitAspect),
      height = width / fitAspect;
    return { x: (w - width) / 2, y: (h - height) / 2, w: width, h: height };
  }
  function fitMedia() {
    const element = media();
    const width = element.videoWidth || element.naturalWidth;
    const height = element.videoHeight || element.naturalHeight;
    fitAspect = width && height ? width / height : 16 / 9;
    stage.style.aspectRatio = String(clamp(fitAspect, 0.75, 2.5));
    resize();
  }
  function drawOriginal(box) {
    const element = media();
    if (local?.video ? element.readyState < 2 : !element.naturalWidth)
      return false;
    primary.fillStyle = "#08090e";
    primary.fillRect(0, 0, raw.width, raw.height);
    primary.drawImage(element, box.x, box.y, box.w, box.h);
    if (isAlley()) {
      primary.textAlign = "center";
      primary.textBaseline = "middle";
      primary.fillStyle = "#613917";
      primary.font = "800 " + box.w * 0.038 + "px system-ui";
      primary.fillText(
        "심야 세탁소",
        box.x + box.w * 0.7,
        box.y + box.h * 0.266,
      );
      primary.font = "650 " + box.w * 0.012 + "px system-ui";
      primary.fillText(
        "COIN LAUNDRY  ·  24H",
        box.x + box.w * 0.7,
        box.y + box.h * 0.333,
      );
      primary.fillStyle = "#f7e2b7";
      primary.font = "750 " + box.w * 0.013 + "px system-ui";
      primary.fillText("¥120", box.x + box.w * 0.207, box.y + box.h * 0.632);
      primary.font = "750 " + box.w * 0.009 + "px system-ui";
      primary.fillText("OPEN", box.x + box.w * 0.367, box.y + box.h * 0.52);
    }
    return true;
  }
  const pxRegion = (box, region) => ({
    x: box.x + region.x * box.w,
    y: box.y + region.y * box.h,
    w: region.w * box.w,
    h: region.h * box.h,
  });
  function applyBlur(box, radius, areas) {
    if (!radius) return;
    const padding = radius * 2;
    blur.clearRect(0, 0, raw.width, raw.height);
    blur.filter = "blur(" + radius.toFixed(2) + "px)";
    blur.drawImage(
      raw,
      -padding,
      -padding,
      raw.width + padding * 2,
      raw.height + padding * 2,
    );
    blur.drawImage(raw, 0, 0);
    blur.filter = "none";
    result.save();
    result.beginPath();
    for (const area of areas) {
      const rect = pxRegion(box, area);
      result.roundRect(
        rect.x,
        rect.y,
        rect.w,
        rect.h,
        Math.min(rect.w, rect.h) * 0.055,
      );
    }
    result.clip();
    result.drawImage(buffer, 0, 0);
    result.restore();
  }
  // Signed prescription in minus-cylinder notation. Accommodation adds positive optical power.
  function residualPowers(values, distance, focus, cylinder) {
    const accommodation = clamp(
      values.sphere + cylinder / 2 + 1 / focus,
      0,
      values.reserve,
    );
    const residual = values.sphere + 1 / distance - accommodation;
    return [residual, residual + cylinder];
  }
  function applyOptics(box, area, distance, focus, values) {
    const cylinder = mode === "astigmatism" ? values.cylinder : 0;
    const [powerA, powerB] = residualPowers(values, distance, focus, cylinder);
    // Calibrate the displayed blur after the focus calculation.
    const blurScale = mode === "myopia" ? myopiaBlurScale : 1;
    const pxPerDiopter =
      (box.w * 0.0045 * blurScale) / (2 * Math.tan(Math.PI / 6));
    const a = Math.min(box.w * 0.06, Math.abs(powerA) * pxPerDiopter);
    const b = Math.min(box.w * 0.06, Math.abs(powerB) * pxPerDiopter);
    if (Math.max(a, b) < 0.45) return;
    if (mode !== "astigmatism") {
      applyBlur(box, (a + b) / 4, [area]);
      return;
    }
    const rect = pxRegion(box, area);
    const origin = {
      x: Math.max(0, Math.floor(rect.x)),
      y: Math.max(0, Math.floor(rect.y)),
    };
    const w = Math.ceil(rect.w) + 1,
      h = Math.ceil(rect.h) + 1;
    blur.save();
    blur.beginPath();
    blur.rect(origin.x, origin.y, w, h);
    blur.clip();
    // Equal weights and symmetric offsets keep the blur centered. Each
    // meridian has its own radius, including a line-like blur at one focus.
    const offsets = astigmaticApertureOffsets(a / 2, b / 2, values.axis);
    for (const [index, [dx, dy]] of offsets.entries()) {
      blur.globalAlpha = 1 / (index + 1);
      blur.drawImage(raw, dx, dy);
    }
    blur.restore();
    result.save();
    result.beginPath();
    result.roundRect(
      rect.x,
      rect.y,
      rect.w,
      rect.h,
      Math.min(rect.w, rect.h) * 0.045,
    );
    result.clip();
    result.drawImage(buffer, 0, 0);
    result.restore();
  }
  function drawOptics(box) {
    const values = optics[mode],
      focus = Number($("focusDistance").value) || 12;
    if (local) {
      if (regions[mode]) {
        applyOptics(box, fullArea, 20, focus, values);
        const { x, y, w, h } = pxRegion(box, regions[mode]);
        result.drawImage(raw, x, y, w, h, x, y, w, h);
      }
      applyOptics(
        box,
        regions[mode] ?? fullArea,
        subjectDistance,
        focus,
        values,
      );
      return;
    }
    for (const [area, distance] of roadDepth) {
      const { x, y, w, h } = pxRegion(box, area);
      result.save();
      result.beginPath();
      result.roundRect(x, y, w, h, Math.min(w, h) * 0.045);
      result.clip();
      result.drawImage(raw, 0, 0);
      applyOptics(box, area, distance, focus, values);
      result.restore();
    }
  }
  function colorMatrixValues(projection, amount) {
    const values = projection.map((value, index) =>
      (identity[index] + (value - identity[index]) * amount).toFixed(6),
    );
    return [
      ...values.slice(0, 3),
      0,
      0,
      ...values.slice(3, 6),
      0,
      0,
      ...values.slice(6, 9),
      0,
      0,
      0,
      0,
      0,
      1,
      0,
    ].join(" ");
  }
  function setColorFilter(amount) {
    if (amount === 0) {
      filtered.style.filter = "";
      return;
    }
    if (ui.color.value === "tritan") {
      tritanA.setAttribute(
        "values",
        colorMatrixValues(tritanPlanes[0], amount),
      );
      tritanB.setAttribute(
        "values",
        colorMatrixValues(tritanPlanes[1], amount),
      );
      filtered.style.filter = "url(#tritanFilter)";
      return;
    }
    matrix.setAttribute(
      "values",
      colorMatrixValues(colorMatrices[ui.color.value], amount),
    );
    filtered.style.filter = "url(#colorFilter)";
  }
  function drawGlasses() {
    const w = raw.width,
      h = raw.height,
      lens = Math.min(w * 0.165, h * 0.33);
    const x = (glasses?.x ?? 0.5) * w,
      y = glasses ? glasses.y * h : h - lens * 0.2;
    const gap = lens * 0.16,
      tall = lens * 0.68;
    const lenses = new Path2D();
    lenses.roundRect(x - lens - gap / 2, y - tall / 2, lens, tall, lens * 0.24);
    lenses.roundRect(x + gap / 2, y - tall / 2, lens, tall, lens * 0.24);
    layer.save();
    layer.clip(lenses);
    layer.drawImage(raw, 0, 0);
    layer.restore();
    layer.beginPath();
    layer.moveTo(x - gap / 2, y - lens * 0.045);
    layer.quadraticCurveTo(x, y - lens * 0.16, x + gap / 2, y - lens * 0.045);
    layer.lineWidth = Math.max(4, lens * 0.038);
    layer.strokeStyle = "#241915";
    layer.stroke();
    layer.stroke(lenses);
    layer.lineWidth = Math.max(1.5, lens * 0.012);
    layer.strokeStyle = "#dfb58d";
    layer.stroke(lenses);
  }
  function render() {
    if (!raw.width || !raw.height) return;
    const box = contentBox();
    if (!drawOriginal(box)) return;
    const strength = activeStrength() / 100;
    layer.clearRect(0, 0, raw.width, raw.height);
    result.drawImage(raw, 0, 0);
    if (isAlley() || mode !== "color") filtered.style.filter = "";
    $("effect").style.clipPath = isAlley() ? "none" : "";
    if (isAlley()) {
      const power = $("alleyPower").value;
      const blurRadius =
        (box.w * 0.0045 * myopiaBlurScale * Math.abs(Number(power) + 1 / 9)) /
        (4 * Math.tan(Math.PI / 6));
      applyBlur(box, blurRadius, [fullArea]);
      drawGlasses();
    } else if (mode === "color") {
      setColorFilter(strength);
    } else {
      drawOptics(box);
    }
    if (picking && drag?.region && sizing) {
      const rect = pxRegion(box, sizing);
      layer.fillStyle = "#c9c7ff2d";
      layer.strokeStyle = "#dcd8ff";
      layer.lineWidth = 2;
      layer.setLineDash([6, 4]);
      layer.fillRect(rect.x, rect.y, rect.w, rect.h);
      layer.strokeRect(rect.x, rect.y, rect.w, rect.h);
      layer.setLineDash([]);
    }
  }
  function point(event, region) {
    const rect = stage.getBoundingClientRect(),
      box = region ? contentBox() : { x: 0, y: 0, w: raw.width, h: raw.height };
    return {
      x: clamp(
        (((event.clientX - rect.left) * raw.width) / rect.width - box.x) /
          box.w,
        0,
        1,
      ),
      y: clamp(
        (((event.clientY - rect.top) * raw.height) / rect.height - box.y) /
          box.h,
        0,
        1,
      ),
    };
  }
  function moveDrag(event) {
    if (drag?.id !== event.pointerId) return;
    const current = point(event, drag.region);
    if (drag.region) {
      const { x, y } = drag.start;
      sizing = {
        x: Math.min(x, current.x),
        y: Math.min(y, current.y),
        w: Math.abs(x - current.x),
        h: Math.abs(y - current.y),
      };
    } else {
      glasses = {
        x: current.x,
        y: clamp(current.y - (event.pointerType === "touch" ? 0.08 : 0), 0, 1),
      };
      updateTool();
    }
    schedule();
  }
  on(stage, "pointerdown", (event) => {
    if ((!picking && !isAlley()) || drag || event.button !== 0) return;
    drag = {
      id: event.pointerId,
      start: point(event, picking),
      region: picking,
    };
    stage.setPointerCapture(event.pointerId);
    moveDrag(event);
  });
  on(stage, "pointermove", moveDrag);
  function endDrag(event) {
    if (drag?.id !== event.pointerId) return;
    if (event.type === "pointerup") {
      if (drag.region && sizing?.w > 0.02 && sizing?.h > 0.02) {
        regions[mode] = sizing;
        picking = false;
        message("지정한 영역에 효과를 적용했어요.");
      } else if (
        !drag.region &&
        (point(event, false).y > 0.94 || glasses?.y > 0.94)
      ) {
        glasses = null;
      }
    }
    drag = null;
    sizing = null;
    updateControls();
  }
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    on(stage, event, endDrag);
  on(stage, "keydown", (event) => {
    if (event.key === "Escape") {
      glasses = null;
      picking = false;
      drag = null;
      sizing = null;
      updateControls();
      return;
    }
    if (!isAlley()) return;
    const offsets = {
      ArrowLeft: [-0.04, 0],
      ArrowRight: [0.04, 0],
      ArrowUp: [0, -0.04],
      ArrowDown: [0, 0.04],
    };
    if (!offsets[event.key]) return;
    event.preventDefault();
    const [x, y] = offsets[event.key],
      current = glasses ?? { x: 0.5, y: 0.95 };
    glasses = { x: clamp(current.x + x, 0, 1), y: clamp(current.y + y, 0, 1) };
    updateControls();
  });
  $("park").onclick = () => {
    glasses = null;
    updateControls();
  };
  $("selectRegion").onclick = () => {
    picking = !picking;
    if (picking && comparison === "original") comparison = "split";
    drag = null;
    sizing = null;
    updateControls();
    if (picking) stage.focus();
  };
  $("resetRegion").onclick = () => {
    delete regions[mode];
    picking = false;
    message("영역을 초기화했어요.");
    updateControls();
  };
  $("modes").onclick = (event) => {
    const next = event.target.closest("button")?.dataset.mode;
    if (!next) return;
    mode = next;
    picking = false;
    drag = null;
    sizing = null;
    message();
    updateControls();
  };
  ui.split.oninput = updateSplit;
  ui.intensity.oninput = () => {
    strengthByMode[mode] = Number(ui.intensity.value);
    $("strength").value = ui.intensity.value + "%";
    schedule();
  };
  for (const [id, key] of [
    ["sphere", "sphere"],
    ["cylinder", "cylinder"],
    ["angle", "axis"],
  ]) {
    const input = $(id);
    on(input, "input", () => {
      const value = input.valueAsNumber;
      if (!opticalMode() || !Number.isFinite(value)) return;
      const step = Number(input.step);
      optics[mode][key] = clamp(
        Math.round(value / step) * step,
        Number(input.min),
        Number(input.max),
      );
      updateExamples();
      schedule();
    });
    on(input, "blur", () => {
      if (opticalMode()) input.value = optics[mode][key];
    });
  }
  $("focusDistance").onchange = (event) => {
    optics[mode].focus = Number(event.target.value);
    schedule();
  };
  $("subjectDistance").onchange = (event) => {
    subjectDistance = Number(event.target.value);
    if (!regions[mode]) {
      optics[mode].focus = subjectDistance;
      $("focusDistance").value = subjectDistance;
    }
    schedule();
  };
  ui.color.onchange = schedule;
  $("alleyPower").onchange = updateControls;
  on($("comparison"), "click", (event) => {
    const choice = event.target.closest("button")?.dataset.view;
    if (!choice) return;
    comparison = choice;
    updateControls();
  });
  let dropDepth = 0;
  function isFileDrag(event) {
    return event.dataTransfer?.types.includes("Files");
  }
  on(stage, "dragenter", (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    dropDepth++;
    stage.dataset.dragging = "true";
  });
  on(stage, "dragover", (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  });
  on(stage, "dragleave", () => {
    dropDepth = Math.max(0, dropDepth - 1);
    if (!dropDepth) delete stage.dataset.dragging;
  });
  on(stage, "drop", (event) => {
    event.preventDefault();
    dropDepth = 0;
    delete stage.dataset.dragging;
    const file = event.dataTransfer?.files[0];
    if (file) openMedia(file);
  });
  function resetArea() {
    picking = false;
    drag = null;
    sizing = null;
    for (const key of Object.keys(regions)) delete regions[key];
  }
  function release(entry) {
    if (!entry) return;
    const { element, video, url, events } = entry;
    events.abort();
    if (video) {
      if (entry === local) stopVideoFrames(element);
      element.pause();
      element.removeAttribute("src");
      element.load();
    } else {
      element.removeAttribute("src");
    }
    URL.revokeObjectURL(url);
  }
  function showScene(next) {
    const queued = pending,
      current = local;
    pending = null;
    if (current?.video) stopVideoFrames(current.element);
    local = null;
    release(queued);
    release(current);
    comparison = "split";
    resetArea();
    scene = next;
    glasses = null;
    message();
    fitMedia();
    updateControls();
  }
  $("night").onclick = () => showScene("night");
  $("alley").onclick = () => showScene("alley");
  $("closeFile").onclick = () => showScene("night");
  for (const [buttonId, inputId] of [
    ["openPhoto", "photoFile"],
    ["openVideo", "videoFile"],
  ]) {
    const input = $(inputId);
    on($(buttonId), "click", () => input.click());
    on(input, "change", () => {
      const file = input.files[0];
      input.value = "";
      if (file) openMedia(file);
    });
  }
  function openMedia(file) {
    const video =
      file.type.startsWith("video/") ||
      /\.(mp4|mov|webm|m4v|ogv|avi|mkv)$/i.test(file.name);
    const image =
      file.type.startsWith("image/") ||
      /\.(jpe?g|avif|png|webp|gif|bmp|svg|heic|heif)$/i.test(file.name);
    if ((!video && !image) || !file.size) {
      message("비어 있지 않은 사진이나 동영상 파일을 선택해 주세요.");
      return;
    }
    const previousPending = pending;
    pending = null;
    release(previousPending);
    const element = video ? document.createElement("video") : new Image();
    const entry = {
      element,
      video,
      url: URL.createObjectURL(file),
      name: file.name,
      events: new AbortController(),
    };
    const once = { once: true, signal: entry.events.signal };
    pending = entry;
    if (video) {
      element.playsInline = true;
      element.preload = "auto";
    }
    const ready = () => {
      if (pending !== entry) return;
      release(local);
      pending = null;
      local = entry;
      scene = "local";
      glasses = null;
      comparison = "split";
      subjectDistance = 20;
      ui.split.value = "45";
      resetArea();
      if (video) bindVideo(element, entry.events.signal);
      message(
        video
          ? "영상을 열었어요. 재생을 눌러 비교해 보세요."
          : "사진을 열었어요. 효과를 선택해 보세요.",
      );
      fitMedia();
      updateControls();
    };
    element.addEventListener(video ? "loadeddata" : "load", ready, once);
    if (video) element.addEventListener("canplay", ready, once);
    element.addEventListener(
      "error",
      () => {
        if (pending !== entry && local !== entry) return;
        if (pending === entry) {
          release(entry);
          pending = null;
          updateControls();
        } else showScene("night");
        message(
          "이 브라우저에서 파일을 열 수 없어요. 사진은 JPG·PNG, 영상은 MP4·WebM으로 시도해 보세요.",
        );
      },
      once,
    );
    message("파일을 여는 중이에요…");
    updateControls();
    element.src = entry.url;
  }
  function stopVideoFrames(video) {
    if (!videoFrame) return;
    if (video.cancelVideoFrameCallback)
      video.cancelVideoFrameCallback(videoFrame);
    else cancelAnimationFrame(videoFrame);
    videoFrame = 0;
  }
  function bindVideo(video, signal) {
    const current = () => local?.element === video;
    const refresh = () => {
      if (!current()) return;
      ui.seek.max = Number.isFinite(video.duration) ? video.duration : 0;
      ui.seek.value = video.currentTime;
      $("time").value =
        formatTime(video.currentTime) + " / " + formatTime(video.duration);
      $("play").textContent = video.paused || video.ended ? "재생" : "일시정지";
    };
    const tick = () => {
      videoFrame = 0;
      if (!current()) return;
      schedule();
      if (!video.paused && !video.ended) {
        videoFrame = video.requestVideoFrameCallback
          ? video.requestVideoFrameCallback(tick)
          : requestAnimationFrame(tick);
      }
    };
    video.addEventListener(
      "play",
      () => {
        if (current()) {
          refresh();
          stopVideoFrames(video);
          tick();
        }
      },
      { signal },
    );
    for (const event of [
      "pause",
      "ended",
      "seeked",
      "timeupdate",
      "durationchange",
    ]) {
      video.addEventListener(
        event,
        () => {
          if (current()) {
            refresh();
            schedule();
          }
        },
        { signal },
      );
    }
    refresh();
  }
  function formatTime(seconds) {
    const value = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
    return Math.floor(value / 60) + ":" + String(value % 60).padStart(2, "0");
  }
  $("play").onclick = async () => {
    if (!local?.video) return;
    const video = local.element;
    if (!video.paused) return video.pause();
    try {
      await video.play();
    } catch {
      if (local?.element === video) message("이 동영상을 재생할 수 없어요.");
    }
  };
  ui.seek.oninput = () => {
    if (local?.video) local.element.currentTime = Number(ui.seek.value);
  };
  $("shareButton").onclick = async () => {
    const url = new URL(location.href);
    const params = new URLSearchParams({
      scene: isAlley() ? "alley" : "night",
      mode,
      strength: strengthByMode[mode],
      alleyPower: $("alleyPower").value,
      type: ui.color.value,
      split: ui.split.value,
    });
    if (optics[mode]) {
      const { sphere, cylinder, axis, reserve, focus } = optics[mode];
      for (const [key, v] of Object.entries({
        sph: sphere,
        cyl: cylinder,
        angle: axis,
        reserve,
        focus: [0.6, 12, 18, 60].includes(focus) ? focus : 12,
      }))
        params.set(key, v);
    }
    url.hash = params.toString();
    if (!["https:", "http:"].includes(url.protocol)) {
      dialog.querySelector("#shareLabel").textContent =
        "로컬 설정 주소 · 친구에게 보내려면 웹에 올려야 해요";
    } else {
      dialog.querySelector("#shareLabel").textContent =
        "기본 장면과 효과 설정이 담긴 주소";
      try {
        await navigator.clipboard.writeText(url.href);
        message("설정 링크를 복사했어요.");
        return;
      } catch {
        /* Show a selectable link when clipboard access is unavailable. */
      }
    }
    dialog.querySelector("#shareUrl").value = url.href;
    dialog.showModal();
    dialog.querySelector("#shareUrl").select();
  };
  for (const [id, photo] of Object.entries(photos)) {
    photo.onload = () => {
      if (!lifecycle.signal.aborted && scene === id) fitMedia();
    };
    photo.onerror = () => {
      if (!lifecycle.signal.aborted && scene === id)
        message("기본 장면을 불러오지 못했어요.");
    };
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  photos.night.src = "/scenes/seoul-genesis.webp";
  photos.alley.src = "/scenes/alley.webp";
  updateControls();

  return () => {
    lifecycle.abort();
    observer.disconnect();
    if (frame) cancelAnimationFrame(frame);
    const queued = pending,
      current = local;
    pending = null;
    if (current?.video) stopVideoFrames(current.element);
    local = null;
    release(queued);
    release(current);
    for (const photo of Object.values(photos)) {
      photo.onload = null;
      photo.onerror = null;
    }
    for (const element of root.querySelectorAll("button,input,select,div")) {
      element.onclick = null;
      element.oninput = null;
      element.onchange = null;
    }
    if (dialog.open) dialog.close();
  };
}
