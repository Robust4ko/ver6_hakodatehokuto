// 2026年度の観光客実験用アンケート。
(() => {
  const VERSION = "2026-11-28.v1";
  const SURVEY_ONLY_VERSION = "2026-12-04.v2";
  const draftPath = window.location.pathname.replace(/\/index\.html$/, "/");
  const DRAFT_KEY = "nigeroute.training-survey-draft.v1:" + draftPath;
  const DRAFT_LIFETIME_MS = 24 * 60 * 60 * 1000;
  const pick = (ja, en) => document.documentElement.lang === "en" ? en : ja;
  const el = id => document.getElementById(id);
  const choice = (value, ja, en) => ({ value, ja, en });
  const agreement = [
    choice(1, "そう思わない", "Disagree"), choice(2, "あまりそう思わない", "Somewhat disagree"),
    choice(3, "どちらともいえない", "Neither"), choice(4, "ややそう思う", "Somewhat agree"),
    choice(5, "そう思う", "Agree")
  ];
  const usefulness = [
    choice(1, "役立たなかった", "Not useful"), choice(2, "あまり役立たなかった", "Not very useful"),
    choice(3, "どちらでもない", "Neither"), choice(4, "やや役立った", "Somewhat useful"),
    choice(5, "役立った", "Useful")
  ];
  const profileQuestions = [
    { id: "ageGroup", type: "choice", ja: "年代を教えてください。", en: "What is your age group?", options: [
      choice("teens", "10代", "10-19"), choice("20s", "20代", "20s"), choice("30s", "30代", "30s"),
      choice("40s", "40代", "40s"), choice("50s", "50代", "50s"), choice("60s", "60代", "60s"),
      choice("70_plus", "70代以上", "70 or older"), choice("no_answer", "回答しない", "Prefer not to say")
    ]},
    { id: "visitPurpose", type: "choice", ja: "今回、函館にいる主な目的は？", en: "What brings you to Hakodate?", options: [
      choice("tourism", "観光・旅行", "Tourism / travel"), choice("work", "仕事・出張", "Work / business"),
      choice("local", "市内での生活・通勤・通学", "Live, work or study here"), choice("other", "その他", "Other")
    ]},
    { id: "visitExperience", type: "choice", ja: "函館に来るのは何回目ですか？", en: "How often have you visited Hakodate?", options: [
      choice("first", "初めて", "First visit"), choice("2_3", "２〜３回目", "Second or third visit"),
      choice("4_plus", "４回目以上", "Fourth visit or more"), choice("lived_before", "以前住んでいた", "Previously lived here")
    ]},
    { id: "localFamiliarity", type: "scale", ja: "この周辺の道や場所は、どのくらい分かりますか？", en: "How familiar are you with this area?", options: [
      choice(1, "まったく分からない", "Not at all familiar"), choice(2, "あまり分からない", "Not very familiar"),
      choice(3, "どちらともいえない", "Neither"), choice(4, "少し分かる", "Somewhat familiar"),
      choice(5, "よく分かる", "Very familiar")
    ]},
    { id: "preDestinationClarity", type: "scale", captions: true, ja: "今いる場所からどこに避難すればよいかわかりますか？", en: "Do you know where to evacuate from your current location?", options: [
      choice(1, "まったく分からない", "Do not know at all"), choice(2, "あまり分からない", "Not very sure"),
      choice(3, "どちらともいえない", "Neither"), choice(4, "だいたい分かる", "Mostly know"),
      choice(5, "はっきり分かる", "Know clearly")
    ]}
  ];
  const commonQuestions = [
    { id: "destinationClarity", type: "scale", ja: "避難する場所を、迷わず決められた。", en: "I could decide where to evacuate without hesitation.", options: agreement },
    { id: "routeClarity", type: "scale", ja: "どの道を進めばよいか、迷わず判断できた。", en: "I could decide which way to go without hesitation.", options: agreement }
  ];
  const appQuestions = [
    { id: "operationStatus", type: "scale", captions: true, ja: "問題なく操作できましたか？", en: "Could you operate the app?", options: [
      choice("unable", "操作できない", "Unable"),
      choice("difficult", "分かりにくい", "Difficult"),
      choice("slightly_difficult", "少し分かりにくい", "A little difficult"),
      choice("with_help", "人に教わって操作できた", "With someone’s help"),
      choice("without_help", "自分だけで操作できた", "On my own")
    ]},
    { id: "navigationUsefulness", type: "scale", extra: true, ja: "避難先までの道案内は役立ちましたか？", en: "Was the route guidance useful?", options: usefulness },
    { id: "evacuationImage", type: "scale", ja: "アプリ使用前に比べ、避難行動のイメージが明確になりましたか？", en: "Compared with before using the app, is your idea of how to evacuate clearer?", options: [
      choice(1, "イメージしにくくなった", "Less clear"), choice(2, "ややイメージしにくくなった", "Somewhat less clear"),
      choice(3, "変わらない", "Unchanged"), choice(4, "やや明確になった", "Somewhat clearer"),
      choice(5, "明確になった", "Clearer")
    ]},
    { id: "reassurance", type: "scale", ja: "アプリにより、観光中や日常生活の安心感が高まりましたか？", en: "Did the app help you feel more at ease while sightseeing or in daily life?", options: [
      choice(1, "安心感が下がった", "Felt less at ease"), choice(2, "やや下がった", "Felt somewhat less at ease"),
      choice(3, "変わらない", "Unchanged"), choice(4, "やや高まった", "Felt somewhat more at ease"),
      choice(5, "安心感が高まった", "Felt more at ease")
    ]},
    { id: "tourismUseIntention", type: "scale", ja: "観光中に津波が発生したら、アプリを利用したいと思いますか？", en: "Would you want to use the app if a tsunami occurred while you were sightseeing?", options: [
      choice(1, "利用したいと思わない", "Would not want to use it"), choice(2, "あまり利用したいと思わない", "Probably would not want to use it"),
      choice(3, "どちらともいえない", "Neither"), choice(4, "やや利用したい", "Probably would want to use it"),
      choice(5, "利用したい", "Would want to use it")
    ]}
  ];
  let participantId = null, profile = {}, profileDone = false, trialOrder = 0;
  let trial = null, answers = {}, answered = false, answeredAt = null;
  let phase = null, step = 0, onProfileDone = null, saving = false;

  function readDraft() {
    if (IS_TRAINING_DEMO_VIEW) return null;
    try {
      const draft = JSON.parse(localStorage.getItem(DRAFT_KEY));
      if (draft && (draft.version !== VERSION || !(draft.expiresAt > Date.now()))) {
        localStorage.removeItem(DRAFT_KEY);
        return null;
      }
      return draft;
    } catch {
      return null;
    }
  }

  function refreshDraftEntry(draft = readDraft()) {
    const button = el("welcome-training-start");
    const discard = el("training-discard-draft");
    if (!button || !discard) return;
    const titleKey = el("welcome-dialog")?.hasAttribute("data-experience-only")
      ? "welcome_experience_title" : "welcome_training_title";
    button.querySelector(".welcome-mode-title").textContent = draft?.finished
      ? pick("アンケートの続きから再開", "Resume the survey")
      : draft ? pick("避難訓練の準備を再開", "Resume drill setup") : t(titleKey);
    button.querySelector(".welcome-mode-text").textContent = draft
      ? pick("このブラウザに残っている回答を開きます。", "Open the answers saved in this browser.")
      : t("welcome_training_text");
    discard.textContent = pick("途中の回答・記録を削除する", "Discard saved answers and record");
    discard.hidden = !draft;
  }

  function saveDraft() {
    if (IS_TRAINING_DEMO_VIEW || !participantId || trial?.isDemo) return;
    const surveyOnly = trial?.method === "survey_only";
    const gps = surveyOnly ? null : getFinishedGpsTrainingDraft();
    if (!gps && !surveyOnly && phase !== "profile" && !profileDone) return;
    const draft = {
      version: VERSION,
      expiresAt: Date.now() + DRAFT_LIFETIME_MS,
      participantId, profile, profileDone, trialOrder, step,
      finished: gps || surveyOnly ? { trial, answers, answered, answeredAt, phase, gps } : null
    };
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // ブラウザが端末内保存を禁止した場合も、開いたページで回答・送信できる。
      return;
    }
    refreshDraftEntry(draft);
  }

  function clearDraft(id) {
    if (readDraft()?.participantId !== id) return false;
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      return false;
    }
    refreshDraftEntry(null);
    return true;
  }

  function restoreProfile(draft) {
    participantId = draft.participantId;
    profile = draft.profile;
    profileDone = draft.profileDone;
    trialOrder = draft.trialOrder;
    step = draft.step;
  }

  function resumeFinishedDraft() {
    const draft = readDraft();
    const finished = draft?.finished;
    if (!finished || saving || isGpsTrainingActive()) return false;
    const restored = finished.trial.method === "survey_only"
      ? window.trainingResearchConsent.resume(finished.trial.consent)
      : restoreFinishedGpsTrainingDraft(finished.gps, finished.trial);
    if (!restored) return false;
    restoreProfile(draft);
    ({ trial, answers, answered, answeredAt, phase } = finished);
    if (trial.method === "survey_only" && !trial.previewed) {
      // 以前の1問だけの下書きは、案内画面を見てから最初の設問へ進める。
      answered = false; answeredAt = null; phase = "post"; step = 0;
      return openGpsTrainingSurveyPreview();
    }
    if (trial.method === "without_app" && answered) openGpsTrainingSelfFinish();
    else openPost();
    return true;
  }

  function questions() {
    if (phase === "profile") return profileQuestions.filter(q => q.id !== "visitExperience" || profile.visitPurpose !== "local");
    return trial?.method === "without_app" ? commonQuestions : [...commonQuestions, ...appQuestions];
  }
  function prepareExperience() {
    if (typeof isGpsTrainingActive === "function" && isGpsTrainingActive()) return false;
    if (typeof gpsTrainingPoints !== "undefined" && gpsTrainingPoints.length && gpsTrainingDatabaseState !== "saved") return false;
    participantId = crypto.randomUUID();
    profile = {}; profileDone = false; trialOrder = 0; trial = null; answers = {};
    answered = false; answeredAt = null; phase = null; step = 0;
    const draft = readDraft();
    if (draft && !draft.finished) restoreProfile(draft);
    return true;
  }
  function openProfile(callback) {
    if (!participantId) prepareExperience();
    if (profileDone) { callback?.(); return; }
    onProfileDone = callback; phase = "profile"; render();
    saveDraft();
    if (!el("training-feedback-dialog").open) el("training-feedback-dialog").showModal();
  }
  function beginTrial(data) {
    if (!participantId) prepareExperience();
    trial = { ...data, participantId, order: ++trialOrder, profile: { ...profile } };
    answers = {}; answered = false; answeredAt = null; phase = null; step = 0;
    const input = el("training-feedback-email");
    if (input) { input.value = ""; input.setCustomValidity(""); }
    if (el("training-feedback-error")) el("training-feedback-error").hidden = true;
  }
  function finishProfile() {
    if (profile.visitPurpose === "local") delete profile.visitExperience;
    profileDone = true; phase = null; step = 0;
    saveDraft();
    el("training-feedback-dialog").close();
    const next = onProfileDone; onProfileDone = null; next?.();
  }
  function completePost() {
    answered = true; answeredAt = new Date().toISOString();
    if (trial?.method === "without_app") {
      phase = null;
      saveDraft();
      el("training-feedback-dialog").close();
      openGpsTrainingSelfFinish();
    } else {
      phase = "contact";
      saveDraft();
      render();
    }
  }
  function openSurveyOnly() {
    const consent = window.trainingResearchConsent.getRecord();
    if (IS_TRAINING_DEMO_VIEW || !consent || !profileDone) return;
    if (trial?.method !== "survey_only") {
      beginTrial({ id: crypto.randomUUID(), method: "survey_only", consent });
    }
    trial.previewed = true;
    openPost();
  }

  function openPost() {
    if (!trial || (trial.method !== "survey_only" && (!gpsTrainingStoppedAt || !gpsTrainingPoints.length))) return;
    if (trial.method === "without_app" && answered) { openGpsTrainingSelfFinish(); return; }
    phase = answered && phase !== "post" ? "contact" : "post";
    saveDraft();
    render();
    if (!el("training-feedback-dialog").open) el("training-feedback-dialog").showModal();
  }
  function choose(question, value) {
    if (saving) return;
    const target = phase === "profile" ? profile : answers;
    target[question.id] = value;
    if (question.id === "visitPurpose" && value === "local") delete profile.visitExperience;
    const list = questions();
    if (step + 1 >= list.length) {
      if (phase === "profile") finishProfile(); else completePost();
      return;
    }
    step += 1;
    saveDraft();
    render();
  }
  function render() {
    if (!phase) return;
    const list = questions(), contact = phase === "contact", before = phase === "profile";
    const surveyOnly = trial?.method === "survey_only";
    const dialog = el("training-feedback-dialog"), options = el("training-feedback-options");
    const title = el("training-feedback-title"), save = el("training-feedback-save"), skip = el("training-feedback-skip");
    if (!dialog || !options) return;
    dialog.dataset.surveyPhase = phase;
    title.textContent = before ? pick("体験前に、少し教えてください", "Before you begin") : pick("アンケートのご協力をお願いします！", "Quick survey");
    el("training-feedback-context").textContent = before ? pick("体験前の質問", "Before the trial")
      : surveyOnly ? pick("アンケートのみ", "Survey only")
      : trial?.method === "without_app" ? pick("自力での体験について", "Without app guidance") : pick("アプリ案内での体験について", "With app guidance");
    el("training-feedback-context").hidden = before;
    el("training-feedback-contact").hidden = !contact || !!trial?.isDemo;
    const visibleStep = contact ? list.length : Math.min(step + 1, list.length);
    el("training-feedback-progress-text").textContent = visibleStep + "/" + list.length;
    el("training-feedback-progress-bar").style.width = (visibleStep / list.length * 100) + "%";
    options.replaceChildren();
    save.hidden = !contact;
    skip.hidden = surveyOnly && !contact;
    skip.disabled = saving;
    save.disabled = saving;
    el("training-feedback-back").hidden = contact ? false : step === 0;
    el("training-feedback-back").disabled = saving;
    el("training-feedback-back").textContent = pick("前の質問へ", "Previous question");
    el("training-feedback-close").disabled = saving;
    const lead = dialog.querySelector(".training-feedback-card > .training-feedback-lead");
    lead.hidden = true;
    if (contact) {
      el("training-feedback-question").textContent = trial?.isDemo ? pick("回答は以上です", "All questions answered") : pick("謝金の連絡先（任意）", "Reward contact (optional)");
      save.textContent = trial?.isDemo ? pick("回答して終了", "Finish") : pick("回答・連絡先を保存する", "Save answers and contact");
      skip.textContent = trial?.isDemo ? pick("回答せず終了", "Finish without answers") : pick("メールを入力せず回答を保存", "Save answers without an email");
      if (trial?.isDemo) skip.hidden = true;
      return;
    }
    skip.textContent = before ? pick("回答せず進む", "Continue without answering")
      : trial?.method === "without_app" ? pick("このアンケートを省略して進む", "Continue without these answers")
      : pick("回答せず記録を保存", "Save the record without these answers");
    const question = list[step];
    if (!question) return;
    el("training-feedback-question").textContent = pick(question.ja, question.en);
    if (question.type === "choice") {
      const group = document.createElement("div");
      group.className = "training-survey-choices" + (question.id === "ageGroup" ? " is-age" : "");
      question.options.forEach(option => {
        const button = document.createElement("button");
        button.type = "button"; button.className = "training-survey-choice";
        button.textContent = pick(option.ja, option.en);
        button.setAttribute("aria-pressed", String(profile[question.id] === option.value));
        button.addEventListener("click", () => choose(question, option.value)); group.appendChild(button);
      });
      options.appendChild(group);
    } else {
      const scale = document.createElement("div"); scale.className = "training-feedback-scale";
      question.options.forEach((option, index) => {
        const item = document.createElement("div"); item.className = "training-survey-scale-item";
        const button = document.createElement("button"); button.type = "button"; button.className = "training-feedback-option";
        button.textContent = String(index + 1);
        button.setAttribute("aria-label", (index + 1) + " " + pick(option.ja, option.en));
        button.setAttribute("aria-pressed", String((before ? profile : answers)[question.id] === option.value));
        button.addEventListener("click", () => choose(question, option.value)); item.appendChild(button);
        if (question.captions) {
          const caption = document.createElement("span"); caption.className = "training-survey-caption"; caption.textContent = pick(option.ja, option.en); item.appendChild(caption);
        }
        scale.appendChild(item);
      });
      options.appendChild(scale);
      if (!question.captions) {
        const labels = document.createElement("div"); labels.className = "training-feedback-scale-labels";
        const low = document.createElement("span"), high = document.createElement("span");
        low.textContent = "1  " + pick(question.options[0].ja, question.options[0].en);
        high.textContent = "5  " + pick(question.options[4].ja, question.options[4].en);
        labels.append(low, high); options.appendChild(labels);
      }
      if (question.extra) {
        const extra = document.createElement("div"); extra.className = "training-survey-extra";
        [choice("not_used", "使っていない", "Did not use"), choice("unknown", "分からない", "Not sure")].forEach(option => {
          const button = document.createElement("button"); button.type = "button"; button.textContent = pick(option.ja, option.en);
          button.addEventListener("click", () => choose(question, option.value)); extra.appendChild(button);
        });
        options.appendChild(extra);
      }
    }
    dialog.scrollTop = 0;
  }
  async function submit(includeAnswers, { skipEmail = false } = {}) {
    if (saving || !phase) return;
    if (phase === "profile") { profile = {}; finishProfile(); return; }
    if (trial?.isDemo) {
      phase = null;
      el("training-feedback-dialog").close();
      finishGpsTrainingExperience();
      return;
    }
    if (trial?.method === "without_app") {
      answers = {}; answered = true; answeredAt = null; phase = null;
      saveDraft();
      el("training-feedback-dialog").close(); openGpsTrainingSelfFinish(); return;
    }
    const surveyOnly = trial?.method === "survey_only";
    if ((includeAnswers && phase !== "contact") || (surveyOnly && !includeAnswers)) return;
    let email = null;
    const input = el("training-feedback-email"), error = el("training-feedback-error");
    error.hidden = true;
    if (includeAnswers && !skipEmail) {
      email = input.value.trim();
      input.setCustomValidity(isValidGpsTrainingContactEmail(email) ? "" : pick("メールアドレスを正しく入力してください。", "Enter a valid email address."));
      if (!input.reportValidity()) return;
    }
    const feedback = { surveyAnswers: includeAnswers ? { ...answers } : {}, contactEmail: email };
    saving = true; render(); input.disabled = true;
    let saved = false;
    let setupRequired = false;
    if (surveyOnly) {
      try {
        await saveTrainingSurveyOnly(trial.id, payload(feedback), email);
        clearDraft(participantId);
        saved = true;
      } catch (error) {
        setupRequired = error?.message === "gps_training_setup_required";
      }
    } else {
      saved = await uploadGpsTrainingToDatabase(feedback);
      setupRequired = gpsTrainingStatusKey === "training_method_setup_required";
    }
    saving = false; input.disabled = false; render();
    if (saved) {
      input.value = "";
      phase = null;
      el("training-feedback-dialog").close();
      if (includeAnswers) showTrainingSurveySent();
      else finishGpsTrainingExperience();
    } else {
      error.textContent = setupRequired
        ? pick("保存先の更新が必要です。研究担当者にお知らせください。入力内容は残っています。", "The database needs an update. Please contact the research team. Your entries are still here.")
        : pick("保存できませんでした。入力内容は残っています。通信状況を確認して、もう一度お試しください。", "Could not save. Your entries are still here. Check your connection and try again.");
      error.hidden = false;
    }
  }
  function payload(feedback) {
    if (!trial) return null;
    return {
      version: trial.method === "survey_only" ? SURVEY_ONLY_VERSION : VERSION,
      participantId: trial.participantId, trialOrder: trial.order,
      profile: { ...trial.profile }, answers: feedback?.surveyAnswers ? { ...feedback.surveyAnswers } : { ...answers },
      metadata: { plannedDestination: trial.destination || null, selectedStart: trial.origin || null,
        consent: trial.consent || null, answeredAt }
    };
  }
  document.addEventListener("DOMContentLoaded", () => {
    refreshDraftEntry();
    el("training-discard-draft")?.addEventListener("click", () => {
      const draft = readDraft();
      if (!draft || saving || isGpsTrainingActive() || gpsTrainingDatabaseState === "saving") return;
      if (!window.confirm(pick("このブラウザに残っている回答と記録を削除しますか？", "Discard the answers and record saved in this browser?"))) return;
      if (clearDraft(draft.participantId) && draft.finished?.trial.id === gpsTrainingSessionId) {
        gpsTrainingPoints = [];
        finishGpsTrainingExperience();
      }
    });
    el("training-feedback-back")?.addEventListener("click", () => {
      if (saving) return;
      if (phase === "contact") { phase = "post"; step = questions().length - 1; }
      else if (step > 0) step -= 1;
      saveDraft();
      render();
    });
    el("training-feedback-email")?.addEventListener("input", event => event.target.setCustomValidity(""));
    el("training-feedback-dialog")?.addEventListener("close", () => {
      if (phase === "profile") {
        phase = null; onProfileDone = null;
        const welcome = el("welcome-dialog"); if (welcome && !welcome.open) welcome.showModal();
      }
    });
  });
  window.trainingSurvey = {
    version: VERSION, prepareExperience, openProfile, beginTrial, openPost, openSurveyOnly, render, submit, payload,
    hasProfile: () => profileDone, isTrialAnswered: () => answered,
    isSaving: () => saving,
    saveDraft, resumeFinishedDraft, refreshDraftEntry,
    clearSavedDraft: () => clearDraft(participantId),
    hasAnswers: () => Object.keys(answers).length > 0
  };
})();