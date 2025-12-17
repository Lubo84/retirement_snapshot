/* Hostplus Retirement Snapshot prototype
   - Single-page "screens" (landing/quiz/results/handoff)
   - Rule-based routing to priorities + modules + next 7 days plan
   - Local-only (no network calls)
*/
(function(){
  const screens = {
    landing: document.querySelector('[data-screen="landing"]'),
    quiz: document.querySelector('[data-screen="quiz"]'),
    results: document.querySelector('[data-screen="results"]'),
    handoff: document.querySelector('[data-screen="handoff"]'),
  };

  const startBtn = document.getElementById('startBtn');
  const resetBtn = document.getElementById('resetBtn');
  const restartBtn = document.getElementById('restartBtn');
  const backBtn = document.getElementById('backBtn');
  const nextBtn = document.getElementById('nextBtn');
  const continueBtn = document.getElementById('continueBtn');

  const quizForm = document.getElementById('quizForm');
  const progressBar = document.getElementById('progressBar');
  const progressText = document.getElementById('progressText');

  const priorityList = document.getElementById('priorityList');
  const moduleList = document.getElementById('moduleList');
  const sevenDayPlan = document.getElementById('sevenDayPlan');

  const reminderWhen = document.getElementById('reminderWhen');
  const reminderHow = document.getElementById('reminderHow');
  const saveReminderBtn = document.getElementById('saveReminderBtn');
  const reminderSaved = document.getElementById('reminderSaved');

  const downloadBtn = document.getElementById('downloadBtn');
  const shareBtn = document.getElementById('shareBtn');

  // ---- Quiz schema (keep short + mobile-friendly) ----
  const questions = [
    {
      id: "ageBand",
      title: "Which age range best fits you?",
      type: "single",
      options: [
        { value:"45-54", label:"45–54", hint:"Build momentum while time is on your side" },
        { value:"55-59", label:"55–59", hint:"Great time to get clear and boost confidence" },
        { value:"60-64", label:"60–64", hint:"Transition planning: turning savings into income" },
        { value:"65+", label:"65+", hint:"Focus on income, Age Pension, and staying on track" },
      ]
    },
    {
      id: "home",
      title: "What’s your housing situation?",
      type: "single",
      options: [
        { value:"own", label:"Own (or paying off)", hint:"Home equity planning can matter later" },
        { value:"rent", label:"Rent", hint:"Rent is a big retirement cost driver" },
        { value:"other", label:"Other / not sure", hint:"We’ll keep it simple for now" },
      ]
    },
    {
      id: "partner",
      title: "Are you planning as a single or a couple?",
      type: "single",
      options: [
        { value:"single", label:"Single", hint:"Different benchmarks & Age Pension thresholds" },
        { value:"couple", label:"Couple", hint:"Joint planning can change the picture" },
        { value:"preferNot", label:"Prefer not to say", hint:"No worries — we’ll use general steps" },
      ]
    },
    {
      id: "goal",
      title: "What matters most right now?",
      type: "single",
      options: [
        { value:"onTrack", label:"Check if I’m on track", hint:"Get a quick retirement estimate and gap" },
        { value:"income", label:"Turn savings into retirement income", hint:"Understand drawdowns & options" },
        { value:"agePension", label:"Understand the Age Pension", hint:"Eligibility, impacts, and how it works" },
        { value:"invest", label:"Choose an investment approach", hint:"Confidence without complexity" },
      ]
    },
    {
      id: "confidence",
      title: "How confident do you feel about retirement planning?",
      type: "single",
      options: [
        { value:"low", label:"Not confident", hint:"Keep it simple, step-by-step" },
        { value:"mid", label:"Somewhat confident", hint:"Let’s fill the key gaps" },
        { value:"high", label:"Pretty confident", hint:"Skip basics; focus on optimisation" },
      ]
    },
    {
      id: "retireWhen",
      title: "When would you like the option to retire?",
      type: "single",
      options: [
        { value:"55-60", label:"55–60", hint:"Earlier retirement = more planning leverage" },
        { value:"61-65", label:"61–65", hint:"Common transition window" },
        { value:"66-70", label:"66–70", hint:"More runway to grow savings" },
        { value:"unsure", label:"Not sure", hint:"We’ll use sensible defaults" },
      ]
    },
    {
      id: "action",
      title: "Pick one action you’d be willing to take in the next month",
      type: "single",
      options: [
        { value:"estimate", label:"Do a quick retirement estimate", hint:"3 minutes — reality check" },
        { value:"contrib", label:"Look at boosting contributions", hint:"Small changes can compound" },
        { value:"advice", label:"Talk to someone", hint:"Get help and clarity" },
        { value:"beneficiary", label:"Check my beneficiaries", hint:"Fast, high-value housekeeping" },
      ]
    },
    {
      id: "time",
      title: "How much time do you want to spend per session?",
      type: "single",
      options: [
        { value:"5", label:"5 minutes", hint:"Micro modules only" },
        { value:"10", label:"10 minutes", hint:"A bit more detail" },
        { value:"15", label:"15 minutes", hint:"Deeper dive" },
      ]
    }
  ];

  let index = 0;
  let answers = {}; // keyed by question id

  function showScreen(name){
    Object.values(screens).forEach(s => s.classList.remove('screen--active'));
    screens[name].classList.add('screen--active');
    // Accessibility: move focus to main heading in the screen
    const h = screens[name].querySelector('h1, .h2');
    if(h) h.setAttribute('tabindex','-1'), h.focus(), h.removeAttribute('tabindex');
  }

  function estimateTimeRemaining(qIndex){
    // Very rough: 20 seconds per question remaining
    const remaining = Math.max(questions.length - (qIndex+1), 0);
    const seconds = remaining * 20;
    const minutes = Math.max(1, Math.round(seconds / 60));
    return `~${minutes} min`;
  }

  function renderQuestion(){
    quizForm.innerHTML = "";
    const q = questions[index];

    const card = document.createElement('div');
    card.className = 'qCard';

    const title = document.createElement('h2');
    title.className = 'qTitle';
    title.textContent = q.title;

    const opts = document.createElement('div');
    opts.className = 'options';

    q.options.forEach((opt, i) => {
      const id = `${q.id}_${i}`;

      const label = document.createElement('label');
      label.className = 'option';
      label.setAttribute('for', id);
      label.tabIndex = 0;

      const input = document.createElement('input');
      input.type = 'radio';
      input.name = q.id;
      input.id = id;
      input.value = opt.value;
      input.checked = answers[q.id] === opt.value;

      const txt = document.createElement('div');
      txt.className = 'option__text';

      const lab = document.createElement('div');
      lab.className = 'option__label';
      lab.textContent = opt.label;

      const hint = document.createElement('div');
      hint.className = 'option__hint';
      hint.textContent = opt.hint;

      txt.appendChild(lab);
      txt.appendChild(hint);

      label.appendChild(input);
      label.appendChild(txt);

      // Keyboard "enter" on label selects radio
      label.addEventListener('keydown', (e) => {
        if(e.key === 'Enter' || e.key === ' '){
          e.preventDefault();
          input.checked = true;
          answers[q.id] = input.value;
          // auto-advance for speed (mobile-friendly)
          setTimeout(() => goNext(), 120);
        }
      });

      input.addEventListener('change', () => {
        answers[q.id] = input.value;
        // auto-advance for speed
        setTimeout(() => goNext(), 120);
      });

      opts.appendChild(label);
    });

    card.appendChild(title);
    card.appendChild(opts);
    quizForm.appendChild(card);

    // Progress UI
    const pct = Math.round(((index) / questions.length) * 100);
    progressBar.style.width = `${pct}%`;
    progressText.textContent = `Question ${index+1} of ${questions.length}`;

    // time pill
    const timePill = document.getElementById('timePill');
    timePill.textContent = estimateTimeRemaining(index);

    // Back button state
    backBtn.disabled = index === 0;
    backBtn.style.opacity = index === 0 ? 0.55 : 1;
  }

  function validateCurrent(){
    const q = questions[index];
    return !!answers[q.id];
  }

  function goNext(){
    if(!validateCurrent()){
      // gentle nudge
      quizForm.querySelector('.qCard')?.classList.add('shake');
      return;
    }
    if(index < questions.length - 1){
      index++;
      renderQuestion();
    } else {
      // complete
      progressBar.style.width = '100%';
      buildResults();
      showScreen('results');
    }
  }

  function goBack(){
    if(index > 0){
      index--;
      renderQuestion();
    }
  }

  // ---- Routing logic (simple, explainable) ----
  const moduleCatalog = {
    basics: { title:"Retirement basics (without the waffle)", mins:"5–7 mins", tag:"Foundation" },
    estimate: { title:"Quick retirement estimate", mins:"5 mins", tag:"Action" },
    boost: { title:"Boosting your super (simple levers)", mins:"7 mins", tag:"Action" },
    invest: { title:"Investment approach in retirement", mins:"7–10 mins", tag:"Confidence" },
    agePension: { title:"Age Pension: how it works (in plain English)", mins:"7 mins", tag:"Clarity" },
    income: { title:"Turning super into income (ABP overview)", mins:"7–10 mins", tag:"Planning" },
    risks: { title:"Key retirement risks (and how to tame them)", mins:"7 mins", tag:"Resilience" },
    housekeeping: { title:"Fast wins: beneficiaries & details", mins:"5 mins", tag:"Housekeeping" },
    advice: { title:"When to get help (and what to ask)", mins:"5 mins", tag:"Support" },
    renters: { title:"Planning as a renter", mins:"7 mins", tag:"Renter focus" },
    transition: { title:"Your transition checklist (60–65+)", mins:"7 mins", tag:"Transition" }
  };

  function buildResults(){
    // Determine pathway
    const ageBand = answers.ageBand;
    const home = answers.home;
    const goal = answers.goal;
    const confidence = answers.confidence;
    const action = answers.action;

    // Priorities: start from goal then adjust
    const priorities = [];
    function addP(p){ if(!priorities.includes(p)) priorities.push(p); }

    // Primary priority from goal
    if(goal === "onTrack") addP("Get a quick ‘on track’ check (and your gap, if any)");
    if(goal === "income") addP("Understand how super becomes income in retirement");
    if(goal === "agePension") addP("Get clarity on Age Pension eligibility and impacts");
    if(goal === "invest") addP("Choose an investment approach you can stick with");

    // Housing adjustment
    if(home === "rent") addP("Plan for rent as an ongoing retirement cost");
    else addP("Use a simple checklist to prepare for retirement transitions");

    // Confidence adjustment
    if(confidence === "low") addP("Keep it simple: one step at a time with clear actions");
    if(confidence === "high") addP("Focus on optimisation: trade-offs, risks, and tweaks");

    // Ensure 3 items
    while(priorities.length < 3){
      addP("Line up the next best action (estimate, contribution, or guidance)");
    }

    // Recommended modules (3–5)
    const modules = [];

    // confidence
    if(confidence === "low") modules.push("basics");
    // goal
    if(goal === "onTrack") modules.push("estimate");
    if(goal === "income") modules.push("income");
    if(goal === "agePension") modules.push("agePension");
    if(goal === "invest") modules.push("invest");

    // age band nuance
    if(ageBand === "60-64" || ageBand === "65+") modules.push("transition");
    // renter nuance
    if(home === "rent") modules.push("renters");

    // action preference
    if(action === "contrib") modules.push("boost");
    if(action === "beneficiary") modules.push("housekeeping");
    if(action === "advice") modules.push("advice");

    // resilience module often valuable
    if(!modules.includes("risks")) modules.push("risks");

    // de-dupe and cap
    const uniqueModules = [...new Set(modules)].slice(0, 5);

    // Next 7 days plan: make it feel doable + concrete
    const plan = [];
    plan.push({
      title: "Day 1: Do the first module",
      detail: `Start with “${moduleCatalog[uniqueModules[0]].title}” and save your progress.`
    });
    plan.push({
      title: "Day 3: Take one small action",
      detail: action === "estimate"
        ? "Do the quick estimate and note one thing that surprises you."
        : action === "contrib"
          ? "Check what a small contribution increase could look like."
          : action === "beneficiary"
            ? "Review beneficiaries and make sure your details are up to date."
            : "If you want support, jot down 3 questions you’d ask an adviser."
    });
    plan.push({
      title: "Day 7: Lock in your next step",
      detail: "Pick the next module, and set a reminder so Future You doesn’t ‘accidentally’ forget."
    });

    // Render priorities
    priorityList.innerHTML = "";
    priorities.slice(0,3).forEach(p => {
      const li = document.createElement('li');
      li.textContent = p;
      priorityList.appendChild(li);
    });

    // Render modules
    moduleList.innerHTML = "";
    uniqueModules.forEach(key => {
      const m = moduleCatalog[key];
      const div = document.createElement('div');
      div.className = 'module';
      div.innerHTML = `
        <div class="module__left">
          <div class="module__title">${escapeHtml(m.title)}</div>
          <div class="module__meta">${escapeHtml(m.mins)} • Mobile-friendly</div>
        </div>
        <div class="badge">${escapeHtml(m.tag)}</div>
      `;
      moduleList.appendChild(div);
    });

    // Render plan
    sevenDayPlan.innerHTML = "";
    plan.forEach(item => {
      const div = document.createElement('div');
      div.className = 'planItem';
      div.innerHTML = `<strong>${escapeHtml(item.title)}</strong><div class="muted">${escapeHtml(item.detail)}</div>`;
      sevenDayPlan.appendChild(div);
    });

    // Reset reminder UI
    reminderSaved.textContent = "";
  }

  function escapeHtml(str){
    return String(str)
      .replaceAll("&","&amp;")
      .replaceAll("<","&lt;")
      .replaceAll(">","&gt;")
      .replaceAll('"',"&quot;")
      .replaceAll("'","&#039;");
  }

  function resetAll(){
    index = 0;
    answers = {};
    quizForm.reset();
    progressBar.style.width = '0%';
    renderQuestion();
    showScreen('landing');
    reminderSaved.textContent = "";
  }

  // ---- "PDF mock" download (simple text file to keep it lightweight/offline) ----
  function downloadPlan(){
    // Build a plain text "plan" (acts as a placeholder for PDF generation)
    const lines = [];
    lines.push("Hostplus Retirement Snapshot (Prototype)");
    lines.push("-------------------------------------");
    lines.push("");
    lines.push("Your answers:");
    Object.keys(answers).forEach(k => lines.push(`- ${k}: ${answers[k]}`));
    lines.push("");
    lines.push("Tip: In a real build, this would be a nicely formatted PDF.");
    const blob = new Blob([lines.join("\n")], {type:"text/plain;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = "hostplus-retirement-snapshot-plan.txt";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // ---- Event wiring ----
  startBtn.addEventListener('click', () => {
    renderQuestion();
    showScreen('quiz');
  });

  nextBtn.addEventListener('click', goNext);
  backBtn.addEventListener('click', goBack);

  resetBtn.addEventListener('click', resetAll);
  restartBtn?.addEventListener('click', resetAll);

  continueBtn.addEventListener('click', () => showScreen('handoff'));

  saveReminderBtn.addEventListener('click', () => {
    const when = reminderWhen.value;
    if(when === "none"){
      reminderSaved.textContent = "No reminder saved — all good.";
      return;
    }
    const how = reminderHow.value;
    // local-only mock
    const payload = { when, how, savedAt: new Date().toISOString() };
    try{
      localStorage.setItem("hp_snapshot_reminder", JSON.stringify(payload));
      reminderSaved.textContent = `Saved: ${prettyWhen(when)} via ${prettyHow(how)} (prototype only).`;
    }catch(e){
      reminderSaved.textContent = "Couldn’t save locally in this browser session.";
    }
  });

  function prettyWhen(v){
    return v === "tomorrow" ? "Tomorrow" : v === "3days" ? "In 3 days" : "In 7 days";
  }
  function prettyHow(v){
    return v === "sms" ? "SMS" : v === "push" ? "App notification" : "Email";
  }

  downloadBtn.addEventListener('click', downloadPlan);

  shareBtn?.addEventListener('click', async (e) => {
    e.preventDefault();
    const text = "Prototype link placeholder (hosted URL would go here).";
    try{
      await navigator.clipboard.writeText(text);
      alert("Copied a placeholder link to clipboard.");
    }catch(_){
      alert("Couldn’t access clipboard — copy manually:\n" + text);
    }
  });

  // Start at landing by default
  showScreen('landing');
})();