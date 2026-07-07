document.addEventListener("DOMContentLoaded", () => {
  let activeTab = "dashboard";
  let todoFilter = "all";

  let todos = JSON.parse(localStorage.getItem("dashboard-todos")) || [];
  let planner = JSON.parse(localStorage.getItem("dashboard-planner")) || {};
  let goals = JSON.parse(localStorage.getItem("dashboard-goals")) || [];

  let pomodoroTimer = null;
  let pomodoroTimeLeft = 25 * 60;
  let isTimerRunning = false;
  let pomodoroSessionType = "work";

  const fallbackQuotes = [
    { quote: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
    { quote: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill" },
    { quote: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
    { quote: "It always seems impossible until it's done.", author: "Nelson Mandela" },
    { quote: "Do what you can, with what you have, where you are.", author: "Theodore Roosevelt" },
    { quote: "Your time is limited, so don't waste it living someone else's life.", author: "Steve Jobs" },
    { quote: "Don't count the days, make the days count.", author: "Muhammad Ali" },
    { quote: "The best way to predict the future is to create it.", author: "Peter Drucker" },
    { quote: "Focus on being productive instead of busy.", author: "Tim Ferriss" },
    { quote: "You miss 100% of the shots you don't take.", author: "Wayne Gretzky" }
  ];

  const htmlElement = document.documentElement;
  const themeToggleBtn = document.getElementById("theme-toggle");

  const liveTimeEl = document.getElementById("live-time");
  const liveDateEl = document.getElementById("live-date");
  const weatherIconEl = document.getElementById("weather-icon");
  const weatherTempEl = document.getElementById("weather-temp");
  const weatherDescEl = document.getElementById("weather-desc");
  const weatherDetailsEl = document.getElementById("weather-details");

  const mainViewTitle = document.getElementById("main-view-title");
  const navItems = document.querySelectorAll(".nav-item");
  const viewPanels = document.querySelectorAll(".view-panel");

  const goalsRingFill = document.getElementById("goals-ring-fill");
  const goalsPercentageText = document.getElementById("goals-percentage-text");
  const gaugeCompletedCount = document.getElementById("gauge-completed-count");
  const gaugeTotalCount = document.getElementById("gauge-total-count");
  const plannerSneakPeek = document.getElementById("planner-sneak-peek");
  const sideTasksList = document.getElementById("side-tasks-list");
  const sideTasksBadge = document.getElementById("side-tasks-badge");

  const todoForm = document.getElementById("todo-form");
  const todoInput = document.getElementById("todo-input");
  const todoList = document.getElementById("todo-list");
  const filterAllBtn = document.getElementById("filter-all");
  const filterImportantBtn = document.getElementById("filter-important");
  const filterCompletedBtn = document.getElementById("filter-completed");
  const todoSummaryCount = document.getElementById("todo-summary-count");

  const plannerSlotsContainer = document.getElementById("planner-slots");

  const goalsForm = document.getElementById("goals-form");
  const goalInput = document.getElementById("goal-input");
  const goalsList = document.getElementById("goals-list");
  const goalsProgressPctLbl = document.getElementById("goals-progress-pct-lbl");
  const goalsProgressFill = document.getElementById("goals-progress-fill");

  const pomodoroSessionEl = document.getElementById("pomodoro-session");
  const pomodoroTimeEl = document.getElementById("pomodoro-time");
  const pomodoroStartBtn = document.getElementById("pomodoro-start");
  const pomodoroPauseBtn = document.getElementById("pomodoro-pause");
  const pomodoroResetBtn = document.getElementById("pomodoro-reset");
  const workDurationSelect = document.getElementById("work-duration");
  const breakDurationSelect = document.getElementById("break-duration");

  const quoteTextEl = document.getElementById("quote-text");
  const quoteAuthorEl = document.getElementById("quote-author");
  const quoteLoaderEl = document.getElementById("quote-loader");
  const newQuoteBtn = document.getElementById("new-quote-btn");

  function refreshIcons() {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  themeToggleBtn.addEventListener("click", () => {
    const isDark = htmlElement.classList.toggle("dark");
    localStorage.setItem("dashboard-theme", isDark ? "dark" : "light");
    refreshIcons();
  });

  function initNavigation() {
    navItems.forEach(item => {
      item.addEventListener("click", () => {
        const target = item.getAttribute("data-target");
        switchTab(target);
      });
    });
  }

  function switchTab(tabName) {
    activeTab = tabName;

    navItems.forEach(item => {
      if (item.getAttribute("data-target") === tabName) {
        item.classList.add("active");
      } else {
        item.classList.remove("active");
      }
    });

    const titles = {
      dashboard: "Dashboard",
      todo: "Task List",
      planner: "Daily Planner",
      goals: "Daily Goals",
      pomodoro: "Pomodoro",
      quotes: "Motivation"
    };
    mainViewTitle.textContent = titles[tabName] || "View";

    viewPanels.forEach(panel => {
      if (panel.id === `view-${tabName}`) {
        panel.classList.remove("hidden");
      } else {
        panel.classList.add("hidden");
      }
    });

    if (tabName === "dashboard") {
      renderDashboardOverview();
    } else if (tabName === "planner") {
      highlightCurrentPlannerHour();
    } else if (tabName === "quotes" && quoteTextEl.textContent === '"The only way to do great work is to love what you do."') {
      fetchNewQuote();
    }
  }

  function startClock() {
    function updateClock() {
      const now = new Date();
      
      let hours = now.getHours();
      const minutes = String(now.getMinutes()).padStart(2, "0");
      const seconds = String(now.getSeconds()).padStart(2, "0");
      const ampm = hours >= 12 ? "PM" : "AM";
      hours = hours % 12;
      hours = hours ? hours : 12;
      const formattedHours = String(hours).padStart(2, "0");
      
      liveTimeEl.textContent = `${formattedHours}:${minutes}:${seconds} ${ampm}`;

      const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
      liveDateEl.textContent = now.toLocaleDateString('en-US', options);
    }
    
    updateClock();
    setInterval(updateClock, 1000);
  }

  function initWeather() {
    const DEFAULT_CITY = "New Delhi";
    const DEFAULT_LAT = 28.6139;
    const DEFAULT_LON = 77.2090;

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;
          fetchWeatherData(lat, lon, "Your Location");
        },
        (error) => {
          console.warn(error);
          fetchWeatherData(DEFAULT_LAT, DEFAULT_LON, DEFAULT_CITY);
        }
      );
    } else {
      fetchWeatherData(DEFAULT_LAT, DEFAULT_LON, DEFAULT_CITY);
    }
  }

  function getWeatherIconName(code) {
    const codes = {
      0: "sun",
      1: "cloud-sun",
      2: "cloud-sun",
      3: "cloud",
      45: "cloud-fog",
      48: "cloud-fog",
      51: "cloud-drizzle",
      53: "cloud-drizzle",
      55: "cloud-drizzle",
      61: "cloud-rain",
      63: "cloud-rain",
      65: "cloud-rain",
      71: "cloud-snow",
      73: "cloud-snow",
      75: "snowflake",
      80: "cloud-rain",
      81: "cloud-rain",
      82: "cloud-lightning",
      95: "cloud-lightning",
      96: "cloud-lightning",
      99: "cloud-lightning"
    };
    return codes[code] || "cloud-sun";
  }

  function getWeatherDesc(code) {
    const codes = {
      0: "Clear Sky",
      1: "Mainly Clear",
      2: "Partly Cloudy",
      3: "Overcast",
      45: "Foggy",
      48: "Depositing Rime Fog",
      51: "Light Drizzle",
      53: "Moderate Drizzle",
      55: "Dense Drizzle",
      61: "Slight Rain",
      63: "Moderate Rain",
      65: "Heavy Rain",
      71: "Slight Snow",
      73: "Moderate Snow",
      75: "Heavy Snow",
      80: "Slight Rain Showers",
      81: "Moderate Rain Showers",
      82: "Violent Rain Showers",
      95: "Thunderstorm",
      96: "Thunderstorm + Hail",
      99: "Thunderstorm + Heavy Hail"
    };
    return codes[code] || "Weather Normal";
  }

  async function fetchWeatherData(lat, lon, locationLabel) {
    try {
      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=relativehumidity_2m`
      );
      if (!response.ok) throw new Error("Weather request failed");
      
      const data = await response.json();
      const current = data.current_weather;
      
      if (!current) throw new Error("No current weather data");

      const iconName = getWeatherIconName(current.weathercode);
      const descText = getWeatherDesc(current.weathercode);
      
      weatherIconEl.innerHTML = `<i data-lucide="${iconName}"></i>`;
      weatherTempEl.textContent = `${Math.round(current.temperature)}°C`;
      weatherDescEl.textContent = descText;
      weatherDetailsEl.textContent = `${locationLabel} | Wind: ${current.windspeed} km/h`;
      
      refreshIcons();
    } catch (err) {
      console.error(err);
      weatherIconEl.innerHTML = `<i data-lucide="cloud-off"></i>`;
      weatherTempEl.textContent = "--°C";
      weatherDescEl.textContent = "Offline";
      weatherDetailsEl.textContent = `${locationLabel} | Service error`;
      refreshIcons();
    }
  }

  function escapeHTML(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function renderDashboardOverview() {
    const totalGoals = goals.length;
    const completedGoals = goals.filter(g => g.completed).length;
    
    gaugeCompletedCount.textContent = completedGoals;
    gaugeTotalCount.textContent = totalGoals;

    const percentage = totalGoals === 0 ? 0 : Math.round((completedGoals / totalGoals) * 100);
    goalsPercentageText.textContent = `${percentage}%`;

    const circumference = 314.159;
    const offset = circumference - (percentage / 100) * circumference;
    goalsRingFill.style.strokeDashoffset = offset;

    const currentHour = new Date().getHours();
    const nextHour = currentHour + 1;

    function getHourLabel(h) {
      if (h < 8 || h > 20) return null;
      const displayHour = h % 12 === 0 ? 12 : h % 12;
      const ampm = h >= 12 ? "PM" : "AM";
      return `${String(displayHour).padStart(2, "0")}:00 ${ampm}`;
    }

    const currentLabel = getHourLabel(currentHour);
    const nextLabel = getHourLabel(nextHour);

    let sneakHtml = "";

    if (currentLabel) {
      const currentPlan = planner[currentHour] || "";
      sneakHtml += `
        <div class="sneak-slot active-hour">
          <span class="sneak-time">${currentLabel}</span>
          <span class="sneak-text">${currentPlan ? escapeHTML(currentPlan) : '<span class="sneak-empty">No plans scheduled</span>'}</span>
        </div>
      `;
    } else {
      sneakHtml += `
        <div class="sneak-slot">
          <span class="sneak-time">Off hours</span>
          <span class="sneak-text"><span class="sneak-empty">Planner active 8:00 AM - 8:00 PM</span></span>
        </div>
      `;
    }

    if (nextLabel) {
      const nextPlan = planner[nextHour] || "";
      sneakHtml += `
        <div class="sneak-slot">
          <span class="sneak-time">${nextLabel}</span>
          <span class="sneak-text">${nextPlan ? escapeHTML(nextPlan) : '<span class="sneak-empty">No plans scheduled</span>'}</span>
        </div>
      `;
    }

    plannerSneakPeek.innerHTML = sneakHtml;

    sideTasksList.innerHTML = "";
    
    const activeTasks = todos.filter(t => !t.completed);
    const completedTasksPreview = todos.filter(t => t.completed).slice(0, 2);
    const combinedList = [...activeTasks, ...completedTasksPreview];

    sideTasksBadge.textContent = `${activeTasks.length} active`;

    if (combinedList.length === 0) {
      sideTasksList.innerHTML = `<div style="text-align: center; color: var(--text-muted); font-size: 0.85rem; padding: 20px 0;">No tasks for today.</div>`;
      return;
    }

    combinedList.forEach(task => {
      const div = document.createElement("div");
      div.className = `side-task-item ${task.completed ? 'is-completed' : ''}`;
      div.setAttribute("data-id", task.id);

      div.innerHTML = `
        <div class="task-check-circle">
          <i data-lucide="check"></i>
        </div>
        <span class="task-label-text">${escapeHTML(task.text)}</span>
      `;

      sideTasksList.appendChild(div);
    });

    refreshIcons();
  }

  sideTasksList.addEventListener("click", (e) => {
    const itemEl = e.target.closest(".side-task-item");
    if (!itemEl) return;

    const id = itemEl.getAttribute("data-id");
    const todoIndex = todos.findIndex(t => t.id === id);
    if (todoIndex === -1) return;

    todos[todoIndex].completed = !todos[todoIndex].completed;
    saveTodos();
    renderDashboardOverview();
  });

  function saveTodos() {
    localStorage.setItem("dashboard-todos", JSON.stringify(todos));
    updateGlobalCounts();
  }

  function renderTodos() {
    todoList.innerHTML = "";
    
    let filtered = todos;
    if (todoFilter === "important") {
      filtered = todos.filter(t => t.important);
    } else if (todoFilter === "completed") {
      filtered = todos.filter(t => t.completed);
    }

    if (filtered.length === 0) {
      todoList.innerHTML = `<li class="task-row-item" style="justify-content: center; color: var(--text-muted); font-size: 0.9rem;">No tasks found in this section.</li>`;
      return;
    }

    filtered.forEach(todo => {
      const li = document.createElement("li");
      li.className = `task-row-item ${todo.completed ? 'is-completed' : ''} ${todo.important ? 'is-important' : ''}`;
      li.setAttribute("data-id", todo.id);

      li.innerHTML = `
        <div class="checkbox-circle" aria-label="Toggle Complete">
          <i data-lucide="check"></i>
        </div>
        <span class="task-row-text">${escapeHTML(todo.text)}</span>
        <div class="task-row-actions">
          <button class="action-icon-btn btn-star ${todo.important ? 'active' : ''}" aria-label="Mark Important">
            <i data-lucide="star"></i>
          </button>
          <button class="action-icon-btn btn-delete" aria-label="Delete Task">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      `;

      todoList.appendChild(li);
    });

    refreshIcons();
  }

  todoForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const taskText = todoInput.value.trim();
    if (!taskText) return;

    const newTodo = {
      id: Date.now().toString(),
      text: taskText,
      completed: false,
      important: false
    };

    todos.push(newTodo);
    saveTodos();
    renderTodos();
    todoInput.value = "";
  });

  todoList.addEventListener("click", (e) => {
    const itemEl = e.target.closest(".task-row-item");
    if (!itemEl) return;
    
    const id = itemEl.getAttribute("data-id");
    const todoIndex = todos.findIndex(t => t.id === id);
    if (todoIndex === -1) return;

    if (e.target.classList.contains("checkbox-circle") || e.target.classList.contains("task-row-text")) {
      todos[todoIndex].completed = !todos[todoIndex].completed;
      saveTodos();
      renderTodos();
    } else if (e.target.closest(".btn-star")) {
      todos[todoIndex].important = !todos[todoIndex].important;
      saveTodos();
      renderTodos();
    } else if (e.target.closest(".btn-delete")) {
      todos.splice(todoIndex, 1);
      saveTodos();
      renderTodos();
    }
  });

  filterAllBtn.addEventListener("click", () => switchTodoFilter("all"));
  filterImportantBtn.addEventListener("click", () => switchTodoFilter("important"));
  filterCompletedBtn.addEventListener("click", () => switchTodoFilter("completed"));

  function switchTodoFilter(newFilter) {
    todoFilter = newFilter;
    const filterTabs = [filterAllBtn, filterImportantBtn, filterCompletedBtn];
    filterTabs.forEach(tab => tab.classList.remove("active"));
    
    if (newFilter === "all") filterAllBtn.classList.add("active");
    else if (newFilter === "important") filterImportantBtn.classList.add("active");
    else if (newFilter === "completed") filterCompletedBtn.classList.add("active");
    
    renderTodos();
  }

  function savePlanner() {
    localStorage.setItem("dashboard-planner", JSON.stringify(planner));
    updateGlobalCounts();
  }

  function initPlanner() {
    plannerSlotsContainer.innerHTML = "";
    
    for (let hour = 8; hour <= 20; hour++) {
      const row = document.createElement("div");
      row.className = "planner-row";
      row.setAttribute("data-hour", hour);

      const displayHour = hour % 12 === 0 ? 12 : hour % 12;
      const ampm = hour >= 12 ? "PM" : "AM";
      const padHour = String(displayHour).padStart(2, "0");
      const timeLabel = `${padHour}:00 ${ampm}`;

      const savedValue = planner[hour] || "";

      row.innerHTML = `
        <div class="planner-time">${timeLabel}</div>
        <input type="text" class="planner-input" value="${escapeHTML(savedValue)}" placeholder="Type plan/note..." autocomplete="off">
        <button class="planner-row-clear" aria-label="Clear slot">
          <i data-lucide="x"></i>
        </button>
      `;

      plannerSlotsContainer.appendChild(row);
    }

    plannerSlotsContainer.addEventListener("input", (e) => {
      if (e.target.classList.contains("planner-input")) {
        const row = e.target.closest(".planner-row");
        const hour = row.getAttribute("data-hour");
        const val = e.target.value;
        
        if (val.trim() === "") {
          delete planner[hour];
        } else {
          planner[hour] = val;
        }
        savePlanner();
      }
    });

    plannerSlotsContainer.addEventListener("click", (e) => {
      if (e.target.closest(".planner-row-clear")) {
        const row = e.target.closest(".planner-row");
        const hour = row.getAttribute("data-hour");
        const input = row.querySelector(".planner-input");
        
        input.value = "";
        delete planner[hour];
        savePlanner();
      }
    });

    highlightCurrentPlannerHour();
    refreshIcons();
  }

  function highlightCurrentPlannerHour() {
    const currentHour = new Date().getHours();
    const rows = plannerSlotsContainer.querySelectorAll(".planner-row");
    
    rows.forEach(row => {
      const rowHour = parseInt(row.getAttribute("data-hour"), 10);
      if (rowHour === currentHour) {
        row.classList.add("current-hour");
      } else {
        row.classList.remove("current-hour");
      }
    });
  }

  function saveGoals() {
    localStorage.setItem("dashboard-goals", JSON.stringify(goals));
    updateGlobalCounts();
    updateGoalsProgress();
  }

  function updateGoalsProgress() {
    const total = goals.length;
    const completed = goals.filter(g => g.completed).length;
    
    goalsProgressPctLbl.textContent = `${completed} of ${total} completed`;
    
    const percentage = total === 0 ? 0 : (completed / total) * 100;
    goalsProgressFill.style.width = `${percentage}%`;
  }

  function renderGoals() {
    goalsList.innerHTML = "";
    
    if (goals.length === 0) {
      goalsList.innerHTML = `<li class="goal-row-item" style="justify-content: center; color: var(--text-muted); font-size: 0.9rem;">No daily milestones set yet.</li>`;
      return;
    }

    goals.forEach(goal => {
      const li = document.createElement("li");
      li.className = `goal-row-item ${goal.completed ? 'is-completed' : ''}`;
      li.setAttribute("data-id", goal.id);

      li.innerHTML = `
        <div class="goal-checkbox" aria-label="Toggle Complete">
          <i data-lucide="check"></i>
        </div>
        <span class="goal-row-text">${escapeHTML(goal.text)}</span>
        <button class="action-icon-btn btn-delete goal-delete-btn" aria-label="Delete Goal">
          <i data-lucide="trash-2"></i>
        </button>
      `;

      goalsList.appendChild(li);
    });

    refreshIcons();
  }

  goalsForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const goalText = goalInput.value.trim();
    if (!goalText) return;

    const newGoal = {
      id: Date.now().toString(),
      text: goalText,
      completed: false
    };

    goals.push(newGoal);
    saveGoals();
    renderGoals();
    goalInput.value = "";
  });

  goalsList.addEventListener("click", (e) => {
    const itemEl = e.target.closest(".goal-row-item");
    if (!itemEl) return;

    const id = itemEl.getAttribute("data-id");
    const goalIndex = goals.findIndex(g => g.id === id);
    if (goalIndex === -1) return;

    if (e.target.classList.contains("goal-checkbox") || e.target.classList.contains("goal-row-text")) {
      goals[goalIndex].completed = !goals[goalIndex].completed;
      saveGoals();
      renderGoals();
    } else if (e.target.closest(".goal-delete-btn")) {
      goals.splice(goalIndex, 1);
      saveGoals();
      renderGoals();
    }
  });

  function playBeep() {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const playTone = (freq, start, duration) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime + start);
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + start + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(audioCtx.currentTime + start);
        osc.stop(audioCtx.currentTime + start + duration);
      };
      playTone(523.25, 0, 0.2);
      playTone(659.25, 0.2, 0.4);
    } catch (err) {
      console.warn(err);
    }
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function updateTimerUI() {
    pomodoroTimeEl.textContent = formatTime(pomodoroTimeLeft);
  }

  function startTimer() {
    if (isTimerRunning) return;
    
    isTimerRunning = true;
    pomodoroStartBtn.disabled = true;
    pomodoroPauseBtn.disabled = false;
    workDurationSelect.disabled = true;
    breakDurationSelect.disabled = true;

    pomodoroTimer = setInterval(() => {
      pomodoroTimeLeft--;
      updateTimerUI();

      if (pomodoroTimeLeft <= 0) {
        clearInterval(pomodoroTimer);
        isTimerRunning = false;
        playBeep();
        
        setTimeout(() => {
          alert(pomodoroSessionType === "work" 
            ? "Work cycle completed! Time for a short break." 
            : "Break ended! Let's focus back on work."
          );

          if (pomodoroSessionType === "work") {
            pomodoroSessionType = "break";
            pomodoroSessionEl.textContent = "Break Session";
            pomodoroTimeLeft = parseInt(breakDurationSelect.value, 10) * 60;
          } else {
            pomodoroSessionType = "work";
            pomodoroSessionEl.textContent = "Work Session";
            pomodoroTimeLeft = parseInt(workDurationSelect.value, 10) * 60;
          }
          
          updateTimerUI();
          pomodoroStartBtn.disabled = false;
          pomodoroPauseBtn.disabled = true;
          workDurationSelect.disabled = false;
          breakDurationSelect.disabled = false;
        }, 100);
      }
    }, 1000);
  }

  function pauseTimer() {
    if (!isTimerRunning) return;
    
    clearInterval(pomodoroTimer);
    isTimerRunning = false;
    pomodoroStartBtn.disabled = false;
    pomodoroPauseBtn.disabled = true;
    updateTimerUI();
  }

  function resetTimer() {
    clearInterval(pomodoroTimer);
    isTimerRunning = false;
    pomodoroSessionType = "work";
    pomodoroSessionEl.textContent = "Work Session";
    
    const workMins = parseInt(workDurationSelect.value, 10);
    pomodoroTimeLeft = workMins * 60;

    pomodoroStartBtn.disabled = false;
    pomodoroPauseBtn.disabled = true;
    workDurationSelect.disabled = false;
    breakDurationSelect.disabled = false;
    
    updateTimerUI();
  }

  workDurationSelect.addEventListener("change", () => {
    if (!isTimerRunning && pomodoroSessionType === "work") {
      pomodoroTimeLeft = parseInt(workDurationSelect.value, 10) * 60;
      updateTimerUI();
    }
  });

  breakDurationSelect.addEventListener("change", () => {
    if (!isTimerRunning && pomodoroSessionType === "break") {
      pomodoroTimeLeft = parseInt(breakDurationSelect.value, 10) * 60;
      updateTimerUI();
    }
  });

  pomodoroStartBtn.addEventListener("click", startTimer);
  pomodoroPauseBtn.addEventListener("click", pauseTimer);
  pomodoroResetBtn.addEventListener("click", resetTimer);

  async function fetchNewQuote() {
    newQuoteBtn.disabled = true;
    quoteLoaderEl.classList.remove("hidden");
    quoteTextEl.style.opacity = "0.3";
    quoteAuthorEl.style.opacity = "0.3";

    try {
      const response = await fetch("https://dummyjson.com/quotes/random");
      if (!response.ok) throw new Error("Service issue");
      const data = await response.json();
      
      quoteTextEl.textContent = `"${data.quote}"`;
      quoteAuthorEl.textContent = `— ${data.author}`;
    } catch (err) {
      console.warn(err);
      const idx = Math.floor(Math.random() * fallbackQuotes.length);
      const fallback = fallbackQuotes[idx];
      quoteTextEl.textContent = `"${fallback.quote}"`;
      quoteAuthorEl.textContent = `— ${fallback.author}`;
    } finally {
      quoteLoaderEl.classList.add("hidden");
      quoteTextEl.style.opacity = "1";
      quoteAuthorEl.style.opacity = "1";
      newQuoteBtn.disabled = false;
    }
  }

  newQuoteBtn.addEventListener("click", fetchNewQuote);

  function updateGlobalCounts() {
    const activeTasks = todos.filter(t => !t.completed).length;
    todoSummaryCount.textContent = `${activeTasks} active task${activeTasks !== 1 ? "s" : ""}`;
  }

  function bootstrap() {
    if (localStorage.getItem("dashboard-theme") === null) {
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        htmlElement.classList.add("dark");
        localStorage.setItem("dashboard-theme", "dark");
      } else {
        htmlElement.classList.remove("dark");
        localStorage.setItem("dashboard-theme", "light");
      }
    }

    startClock();
    initWeather();
    initNavigation();

    renderTodos();
    initPlanner();
    renderGoals();
    updateGoalsProgress();
    updateGlobalCounts();
    
    switchTab("dashboard");
    
    refreshIcons();
  }

  bootstrap();
});
