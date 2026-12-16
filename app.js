(function () {
  const state = {
    settings: null,
    selectedDecorIds: new Set(),
    berryType: null, // 'Голубика' | 'Малина' | 'Клубника' | null
    inscriptionMode: null, // 'ready' | 'custom' | null
    selectedReadyText: '',
    customInscription: '',
  };

  const els = {
    weight: document.getElementById("weight"),
    weightHint: document.getElementById("weightHint"),
    filling: document.getElementById("filling"),
    fillingHint: document.getElementById("fillingHint"),
    decorList: document.getElementById("decorList"),
    date: document.getElementById("date"),
    dateHint: document.getElementById("dateHint"),
    wishes: document.getElementById("wishes"),
    contact: document.getElementById("contact"),
    weightError: document.getElementById("weightError"),
    fillingError: document.getElementById("fillingError"),
    dateError: document.getElementById("dateError"),
    inscriptionError: document.getElementById("inscriptionError"),
    summaryBlock: document.getElementById("summaryBlock"),
    generateBtn: document.getElementById("generateBtn"),
    orderCardSection: document.getElementById("orderCardSection"),
    orderEmptyText: document.getElementById("orderEmptyText"),
    orderOutput: document.getElementById("orderOutput"),
    orderText: document.getElementById("orderText"),
    copyBtn: document.getElementById("copyBtn"),
    copyFeedback: document.getElementById("copyFeedback"),
    cakesList: document.getElementById("cakesList"),
  };

  function formatRub(amount) {
    return new Intl.NumberFormat("ru-RU").format(amount) + " ₽";
  }

  function parseNumber(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : NaN;
  }

  function addDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
  }

  function toISODate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function getMinDateISO(minLeadDays) {
    return toISODate(addDays(new Date(), minLeadDays));
  }

  function setMinDate() {
    if (!state.settings) return;
    const minDate = getMinDateISO(state.settings.minLeadDays ?? 2);
    els.date.min = minDate;
    if (els.dateHint) {
      els.dateHint.textContent = `Дата выдачи не раньше чем через ${state.settings.minLeadDays ?? 2} дня от сегодня (минимальная дата: ${minDate}).`;
    }
  }

  function renderWeightOptions() {
    const s = state.settings;
    els.weight.innerHTML = "";

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Выберите вес";
    els.weight.appendChild(placeholder);

    const min = s.minWeightKg;
    const max = s.maxWeightKg;
    const step = s.stepKg;

    for (let w = min; w <= max + 1e-9; w += step) {
      const val = Number(w.toFixed(2));
      const opt = document.createElement("option");
      opt.value = String(val);
      opt.textContent = `${val.toFixed(1).replace(".0", "")} кг`;
      els.weight.appendChild(opt);
    }
  }

  function renderFillings() {
    const s = state.settings;
    els.filling.innerHTML = "";

    const fillings = s.fillings || [];
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = fillings.length ? "Выберите начинку" : "Начинки временно недоступны";
    els.filling.appendChild(placeholder);

    fillings.forEach((f) => {
      const opt = document.createElement("option");
      opt.value = f.id;
      opt.textContent = `${f.name} — ${formatRub(f.pricePerKg)}/кг`;
      els.filling.appendChild(opt);
    });

    els.filling.disabled = fillings.length === 0;
    if (els.fillingHint) {
      els.fillingHint.textContent = fillings.length
        ? "Выберите начинку."
        : "Пока недоступно. Пожалуйста, свяжитесь с кондитером для уточнения вариантов.";
    }
  }

  function renderDecor() {
    const s = state.settings;
    els.decorList.innerHTML = "";
    const decor = s.decor || [];

    if (decor.length === 0) {
      const p = document.createElement("p");
      p.className = "muted";
      p.textContent = "Декор пока недоступен.";
      els.decorList.appendChild(p);
      if (els.decorHint) els.decorHint.textContent = "При необходимости уточните варианты у кондитера.";
      return;
    }

    decor.forEach((d) => {
      const wrapper = document.createElement("div");
      wrapper.className = "decor-wrapper";

      const item = document.createElement("label");
      item.className = "decor-item";

      const input = document.createElement("input");
      input.type = "checkbox";
      input.value = d.id;

      const hasSub = d.hasBerryType || d.hasInscription;

      input.addEventListener("change", () => {
        if (input.checked) {
          state.selectedDecorIds.add(d.id);
          if (hasSub) wrapper.querySelector(".sub-options").style.display = "block";
        } else {
          state.selectedDecorIds.delete(d.id);
          if (d.hasBerryType) {
            state.berryType = null;
          }
          if (d.hasInscription) {
            state.inscriptionMode = null;
            state.selectedReadyText = '';
            state.customInscription = '';
          }
          if (hasSub) wrapper.querySelector(".sub-options").style.display = "none";
        }
        updateUI();
      });

      const textWrap = document.createElement("div");
      const title = document.createElement("div");
      title.textContent = `${d.name} (+${formatRub(d.price)})`;
      textWrap.appendChild(title);

      item.appendChild(input);
      item.appendChild(textWrap);
      wrapper.appendChild(item);

      const sub = document.createElement("div");
      sub.className = "sub-options";
      sub.style.display = "none";

      if (d.hasBerryType) {
        // Вид ягод
        const typeLabel = document.createElement("label");
        typeLabel.textContent = "Вид ягод:";
        typeLabel.style.display = "block";
        typeLabel.style.marginBottom = "6px";
        typeLabel.style.fontSize = "0.86rem";
        typeLabel.style.color = "var(--muted)";
        typeLabel.style.fontWeight = "600";

        const typeSelect = document.createElement("select");
        typeSelect.className = "berry-type-select";
        typeSelect.style.width = "100%";
        typeSelect.style.padding = "10px 14px";
        typeSelect.style.border = "1px solid var(--border)";
        typeSelect.style.borderRadius = "12px";
        typeSelect.style.background = "#fdfbfa";
        typeSelect.style.font = "inherit";
        typeSelect.style.marginBottom = "10px";

        const phType = document.createElement("option");
        phType.value = "";
        phType.textContent = "Выберите вид ягод";
        typeSelect.appendChild(phType);

        (d.berryTypes || []).forEach((t) => {
          const o = document.createElement("option");
          o.value = t;
          o.textContent = t;
          typeSelect.appendChild(o);
        });

        typeSelect.addEventListener("change", () => {
          state.berryType = typeSelect.value || null;
          updateUI();
        });

        sub.appendChild(typeLabel);
        sub.appendChild(typeSelect);
      }



      if (d.hasInscription) {
        const label = document.createElement("label");
        label.textContent = "Надпись на торте:";
        label.style.display = "block";
        label.style.marginBottom = "6px";
        label.style.fontSize = "0.86rem";
        label.style.color = "var(--muted)";
        label.style.fontWeight = "600";

        const select = document.createElement("select");
        select.className = "inscription-select";
        select.style.width = "100%";
        select.style.padding = "10px 14px";
        select.style.border = "1px solid var(--border)";
        select.style.borderRadius = "12px";
        select.style.background = "#fdfbfa";
        select.style.font = "inherit";
        select.style.marginBottom = "10px";

        const ph = document.createElement("option");
        ph.value = "";
        ph.textContent = "Выберите вариант";
        select.appendChild(ph);

        (d.readyTexts || []).forEach((t) => {
          const o = document.createElement("option");
          o.value = t;
          o.textContent = t;
          select.appendChild(o);
        });

        const custom = document.createElement("option");
        custom.value = "__custom__";
        custom.textContent = "Свой вариант";
        select.appendChild(custom);

        const textareaWrap = document.createElement("div");
        textareaWrap.id = "customInscriptionWrap";
        textareaWrap.style.display = "none";
        textareaWrap.style.marginBottom = "8px";

        const textarea = document.createElement("textarea");
        textarea.rows = 2;
        textarea.placeholder = `Введите свою надпись (до ${d.maxChars} символов)`;
        textarea.style.width = "100%";
        textarea.style.padding = "10px 14px";
        textarea.style.border = "1px solid var(--border)";
        textarea.style.borderRadius = "12px";
        textarea.style.background = "#fdfbfa";
        textarea.style.font = "inherit";
        textarea.style.resize = "vertical";

        const counter = document.createElement("div");
        counter.className = "char-counter";
        counter.textContent = `0 / ${d.maxChars}`;
        counter.style.fontSize = "0.78rem";
        counter.style.color = "var(--muted)";
        counter.style.textAlign = "right";
        counter.style.marginBottom = "6px";

        textarea.addEventListener("input", () => {
          state.customInscription = textarea.value;
          counter.textContent = `${textarea.value.length} / ${d.maxChars}`;
          if (textarea.value.length > d.maxChars) {
            textarea.style.borderColor = "var(--danger)";
          } else {
            textarea.style.borderColor = "";
          }
          updateUI();
        });

        select.addEventListener("change", () => {
          if (select.value === "__custom__") {
            state.inscriptionMode = 'custom';
            state.selectedReadyText = '';
            textareaWrap.style.display = "block";
          } else if (select.value) {
            state.inscriptionMode = 'ready';
            state.selectedReadyText = select.value;
            state.customInscription = '';
            textareaWrap.style.display = "none";
            textarea.value = '';
            counter.textContent = `0 / ${d.maxChars}`;
          } else {
            state.inscriptionMode = null;
            state.selectedReadyText = '';
            state.customInscription = '';
            textareaWrap.style.display = "none";
          }
          updateUI();
        });

        textareaWrap.appendChild(textarea);
        textareaWrap.appendChild(counter);

        sub.appendChild(label);
        sub.appendChild(select);
        sub.appendChild(textareaWrap);
      }

      if (!hasSub) {
        els.decorList.appendChild(wrapper);
        return;
      }

      wrapper.appendChild(sub);
      els.decorList.appendChild(wrapper);
    });

    if (els.decorHint) els.decorHint.textContent = "Можно выбрать несколько вариантов.";
  }

  function renderCakesList() {
    const fillings = state.settings.fillings || [];
    if (!els.cakesList || fillings.length === 0) return;
    els.cakesList.innerHTML = "";
    fillings.forEach((f) => {
      const li = document.createElement("li");
      li.textContent = `${f.name} — ${formatRub(f.pricePerKg)}/кг`;
      els.cakesList.appendChild(li);
    });
  }

  function getSelectedFilling() {
    const id = els.filling.value;
    return (state.settings.fillings || []).find((f) => f.id === id) || null;
  }

  function getSelectedDecorItems() {
    const all = state.settings.decor || [];
    return all.filter((d) => state.selectedDecorIds.has(d.id));
  }

  function validate() {
    const errors = { weight: "", filling: "", date: "", inscription: "" };
    const s = state.settings;

    const fillings = s.fillings || [];
    const weight = parseNumber(els.weight.value);
    if (!els.weight.value) {
      errors.weight = "Выберите вес торта.";
    } else if (!Number.isFinite(weight)) {
      errors.weight = "Вес должен быть числом.";
    } else if (weight < s.minWeightKg || weight > s.maxWeightKg) {
      errors.weight = `Вес должен быть от ${s.minWeightKg} до ${s.maxWeightKg} кг.`;
    }

    if (fillings.length === 0) {
      errors.filling = "Начинки временно недоступны. Свяжитесь с кондитером.";
    } else if (!els.filling.value) {
      errors.filling = "Выберите начинку.";
    }

    const minDate = getMinDateISO(s.minLeadDays ?? 2);
    if (!els.date.value) {
      errors.date = "Выберите дату выдачи.";
    } else if (els.date.value < minDate) {
      errors.date = `Дата выдачи не раньше ${minDate} (заказ нужно оформить минимум за ${s.minLeadDays} дн.).`;
    }

    const textDecor = (s.decor || []).find((d) => d.hasInscription);
    if (textDecor && state.selectedDecorIds.has(textDecor.id)) {
      const maxChars = textDecor.maxChars ?? 30;
      if (state.inscriptionMode === 'custom') {
        if (!state.customInscription || state.customInscription.trim() === "") {
          errors.inscription = "Введите текст надписи";
        } else if (state.customInscription.length > maxChars) {
          errors.inscription = `Надпись слишком длинная (макс. ${maxChars} символов)`;
        }
      } else if (state.inscriptionMode === 'ready' && !state.selectedReadyText) {
        errors.inscription = "Выберите вариант надписи";
      }
    }

    return errors;
  }

  function renderErrors(errors) {
    const showError = (errorEl, hintEl, hasError, message) => {
      errorEl.textContent = hasError ? message : "";
      hintEl.style.display = hasError ? "none" : "block";
    };

    showError(els.weightError, els.weightHint, Boolean(errors.weight), errors.weight || "");
    showError(els.fillingError, els.fillingHint, Boolean(errors.filling), errors.filling || "");
    showError(els.dateError, els.dateHint, Boolean(errors.date), errors.date || "");

    els.inscriptionError.textContent = errors.inscription || "";
  }

  function calculate() {
    const s = state.settings;
    const weight = parseNumber(els.weight.value);
    const filling = getSelectedFilling();
    const decorItems = getSelectedDecorItems();

    const hasRequiredBase = Number.isFinite(weight) && filling && els.date.value;
    if (!hasRequiredBase) {
      return { ok: false, lines: [], total: 0, weight: null, filling: null, decorItems };
    }

    const fillingCost = weight * filling.pricePerKg;

    let decorCost = 0;
    const decorLines = [];

    decorItems.forEach((d) => {
      if (d.hasBerryType) {
        decorCost += d.price;
        const parts = [d.name];
        if (state.berryType) parts.push(state.berryType);
        decorLines.push(`${parts.join(", ")} (+${formatRub(d.price)})`);
      } else {
        decorCost += d.price;
        decorLines.push(`${d.name} (+${formatRub(d.price)})`);
      }
    });

    const total = fillingCost + decorCost;

    const lines = [];
    lines.push(`Вес: ${weight} кг × ${formatRub(filling.pricePerKg)}/кг = ${formatRub(fillingCost)}`);
    lines.push(`Начинка: «${filling.name}» (${formatRub(filling.pricePerKg)}/кг)`);
    if (decorLines.length > 0) {
      lines.push(`Декор: ${decorLines.join(", ")}`);
    } else {
      lines.push("Декор: не выбран");
    }

    return { ok: true, lines, total, weight, filling, decorItems };
  }

  function renderSummary(calc, errors) {
    const hasAnyError = Boolean(errors.weight || errors.filling || errors.date || errors.inscription);
    const hasAllRequired = els.weight.value && els.filling.value && els.date.value;
    els.summaryBlock.classList.remove("summary-ready");

    if (!hasAllRequired) {
      els.summaryBlock.innerHTML = '<p class="muted" style="justify-content:flex-start; gap:0;">Заполните обязательные поля (вес, начинка, дата), чтобы увидеть расчёт.</p>';
      return;
    }

    if (hasAnyError || !calc.ok) {
      els.summaryBlock.innerHTML = '<p class="muted">Исправьте ошибки в форме, чтобы увидеть расчёт.</p>';
      return;
    }

    const html = [
      ...calc.lines.map((line) => `<p>${line}</p>`),
      `<p class="total">Итого: ${formatRub(calc.total)}</p>`,
    ].join("");
    els.summaryBlock.innerHTML = html;
    els.summaryBlock.classList.add("summary-ready");
  }

  function buildOrderText(calc) {
    const s = state.settings;
    const business = s.businessName || "Вкусные мгновения";
    const slogan = s.slogan || "Думаете, полезный торт не может быть вкусным? Мы доказали обратное.";
    const location = s.locationHint ? `, ${s.locationHint}` : "";
    const wishes = (els.wishes.value || "").trim();
    const contact = (els.contact.value || "").trim();
    const date = els.date.value;

    const decorDetails = [];
    calc.decorItems.forEach((d) => {
      if (d.hasBerryType) {
        const parts = [d.name];
        if (state.berryType) parts.push(state.berryType);
        decorDetails.push(`- ${parts.join(", ")} (+${formatRub(d.price)})`);
      } else {
        decorDetails.push(`- ${d.name} (+${formatRub(d.price)})`);
      }
    });
    const decorText = decorDetails.length ? decorDetails.join("\n") : "- не выбран";

    let inscriptionText = "";
    const textDecorItem = (s.decor || []).find((d) => d.hasInscription);
    if (textDecorItem && state.selectedDecorIds.has(textDecorItem.id)) {
      if (state.inscriptionMode === 'ready' && state.selectedReadyText) {
        inscriptionText = `\nНадпись на торте: ${state.selectedReadyText}`;
      } else if (state.inscriptionMode === 'custom' && state.customInscription) {
        inscriptionText = `\nНадпись на торте: ${state.customInscription}`;
      }
    }

    const now = new Date().toLocaleString("ru-RU");

    return [
      `Запрос на торт — ${business}${location}`,
      slogan,
      "",
      "Параметры заказа:",
      `- Вес: ${calc.weight} кг`,
      `- Начинка: ${calc.filling.name} (${formatRub(calc.filling.pricePerKg)}/кг)`,
      `- Декор:\n${decorText}`,
      `${inscriptionText}`,
      `- Дата выдачи: ${date}`,
      wishes ? `- Пожелания: ${wishes}` : "- Пожелания: не указаны",
      contact ? `- Контакт: ${contact}` : "- Контакт: не указан",
      "",
      "Расшифровка стоимости (рассчитано автоматически):",
      ...calc.lines.map((l) => `- ${l}`),
      `Итого: ${formatRub(calc.total)}`,
      "",
      `Сформировано: ${now}`,
    ].join("\n");
  }

  function updateUI() {
    if (!state.settings) {
      els.generateBtn.disabled = true;
      return;
    }
    const errors = validate();
    renderErrors(errors);

    const calc = calculate();
    renderSummary(calc, errors);

    const canSubmit = !errors.weight && !errors.filling && !errors.date && !errors.inscription && calc.ok;
    els.generateBtn.disabled = !canSubmit;
  }

  const STORAGE_KEY = 'cakeCalcSettings';

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.fillings && parsed.decor) return parsed;
      }
    } catch (e) { /* ignore */ }
    return null;
  }

  // Дозаполняет сохранённые (упрощённые) списки полями из settings.json:
  // сопоставление по id, при несовпадении — по названию. Свои цены/названия сохраняются.
  function mergeExtras(list, baseList) {
    if (!Array.isArray(list) || !Array.isArray(baseList)) return list;
    return list.map((item) => {
      const base = baseList.find((b) => b.id === item.id || (b.name && b.name === item.name));
      if (!base) return item;
      const merged = { ...item };
      Object.keys(base).forEach((k) => {
        if (!(k in merged)) merged[k] = base[k];
      });
      return merged;
    });
  }

  async function loadAndRender() {
    let base = null;
    try {
      const res = await fetch("./settings.json", { cache: "no-store" });
      if (res.ok) base = await res.json();
    } catch (e) { /* ignore */ }

    const saved = loadSettings();
    if (saved) {
      if (base) {
        saved.fillings = mergeExtras(saved.fillings, base.fillings);
        saved.decor = mergeExtras(saved.decor, base.decor);
      }
      state.settings = saved;
    } else if (base) {
      state.settings = base;
    } else {
      state.settings = null;
      els.summaryBlock.innerHTML =
        '<p class="error">Не удалось загрузить настройки (settings.json). Откройте проект через локальный сервер, например: <code>npx serve .</code></p>';
      els.generateBtn.disabled = true;
      if (els.fillingHint) els.fillingHint.textContent = "Настройки не загружены.";
      if (els.decorHint) els.decorHint.textContent = "Настройки не загружены.";
      return;
    }

    const prevWeight = els.weight.value;
    const prevFilling = els.filling.value;

    renderWeightOptions();
    renderFillings();
    if (prevWeight && Array.from(els.weight.options).some((o) => o.value === prevWeight)) {
      els.weight.value = prevWeight;
    }
    if (prevFilling && Array.from(els.filling.options).some((o) => o.value === prevFilling)) {
      els.filling.value = prevFilling;
    }
    renderDecor();
    renderCakesList();
    setMinDate();
    updateUI();
  }

  async function init() {
    await loadAndRender();
    attachListeners();

    // Живое обновление: если настройки сохранили в другой вкладке — перечитать сразу
    window.addEventListener("storage", (e) => {
      if (e.key !== null && e.key !== STORAGE_KEY) return;
      state.selectedDecorIds.clear();
      state.berryType = null;
      state.inscriptionMode = null;
      state.selectedReadyText = "";
      state.customInscription = "";
      loadAndRender();
    });
  }

  function attachListeners() {
    [els.weight, els.filling, els.date, els.wishes, els.contact].forEach((el) => {
      el.addEventListener("input", updateUI);
      el.addEventListener("change", updateUI);
    });

    els.generateBtn.addEventListener("click", () => {
      if (!state.settings) return;
      const errors = validate();
      renderErrors(errors);
      const calc = calculate();
      const canSubmit = !errors.weight && !errors.filling && !errors.date && !errors.inscription && calc.ok;
      if (!canSubmit) return;

      const text = buildOrderText(calc);
      els.orderText.textContent = text;
      els.orderEmptyText.hidden = true;
      els.orderOutput.hidden = false;
      els.copyFeedback.textContent = "";
      els.orderCardSection.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    els.copyBtn.addEventListener("click", async () => {
      const text = els.orderText.textContent || "";
      try {
        await navigator.clipboard.writeText(text);
        els.copyFeedback.textContent = "Скопировано. Вставьте в мессенджер кондитеру.";
      } catch (e) {
        const range = document.createRange();
        range.selectNodeContents(els.orderText);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        els.copyFeedback.textContent = "Не удалось скопировать автоматически. Текст выделен — скопируйте вручную (Ctrl+C).";
      }
      setTimeout(() => {
        els.copyFeedback.textContent = "";
      }, 3000);
    });
  }

  init();
})();