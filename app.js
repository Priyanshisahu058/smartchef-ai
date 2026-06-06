/* ============================================================
   SmartChef AI — Application Logic v2 (fixed)
   Gemini AI-Powered Meal Planning Engine
   ============================================================ */

'use strict';

// ─── State ──────────────────────────────────────────────────
const state = {
    apiKey: localStorage.getItem('smartchef_api_key') || '',
    people: 2,
    diet: 'veg',
    time: '30',
    budget: 500,
    currentMealTab: 'breakfast',
    mealPlan: null,
    loadingInterval: null,
};

// ─── DOM helpers ─────────────────────────────────────────────
const $ = (sel, ctx) => (ctx || document).querySelector(sel);
const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));

// ─── Init ────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {
    initUI();
    updateApiStatus();
    syncBudgetDisplay();
});

function initUI() {
    // Budget range sync
    var budgetRange = $('#budgetRange');
    var budgetInput = $('#budget');
    if (budgetRange) {
        budgetRange.addEventListener('input', function (e) {
            state.budget = parseInt(e.target.value, 10);
            if (budgetInput) budgetInput.value = state.budget;
            syncBudgetDisplay();
        });
    }
    if (budgetInput) {
        budgetInput.addEventListener('input', function (e) {
            state.budget = parseInt(e.target.value, 10) || 100;
            if (budgetRange) budgetRange.value = Math.min(state.budget, 5000);
            syncBudgetDisplay();
        });
    }

    // People selector
    var peopleMinus = $('#peopleMinus');
    var peoplePlus = $('#peoplePlus');
    var peopleCount = $('#peopleCount');
    if (peopleMinus) {
        peopleMinus.addEventListener('click', function () {
            if (state.people > 1) {
                state.people--;
                if (peopleCount) peopleCount.textContent = state.people;
            }
        });
    }
    if (peoplePlus) {
        peoplePlus.addEventListener('click', function () {
            if (state.people < 20) {
                state.people++;
                if (peopleCount) peopleCount.textContent = state.people;
            }
        });
    }

    // Diet buttons
    $$('.diet-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
            $$('.diet-btn').forEach(function (b) { b.classList.remove('active'); });
            btn.classList.add('active');
            state.diet = btn.getAttribute('data-diet');
        });
    });

    // Time buttons
    $$('.time-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
            $$('.time-btn').forEach(function (b) { b.classList.remove('active'); });
            btn.classList.add('active');
            state.time = btn.getAttribute('data-time');
        });
    });

    // Quick ingredient buttons
    $$('.quick-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var ing = btn.getAttribute('data-ing');
            var textarea = $('#ingredients');
            if (!textarea) return;
            var current = textarea.value.trim();
            var items = current ? current.split(',').map(function (i) { return i.trim(); }).filter(Boolean) : [];
            if (!items.includes(ing)) {
                items.push(ing);
                textarea.value = items.join(', ');
                btn.classList.add('added');
                setTimeout(function () { btn.classList.remove('added'); }, 1500);
            }
        });
    });

    // Generate button
    var generateBtn = $('#generateBtn');
    if (generateBtn) generateBtn.addEventListener('click', generateMealPlan);

    // API config modal
    var configBtn = $('#configBtn');
    var modalClose = $('#modalClose');
    var cancelConfig = $('#cancelConfig');
    var saveConfig = $('#saveConfig');
    var configModal = $('#configModal');
    if (configBtn) configBtn.addEventListener('click', openConfigModal);
    if (modalClose) modalClose.addEventListener('click', closeConfigModal);
    if (cancelConfig) cancelConfig.addEventListener('click', closeConfigModal);
    if (saveConfig) saveConfig.addEventListener('click', saveApiKey);
    if (configModal) {
        configModal.addEventListener('click', function (e) {
            if (e.target === configModal) closeConfigModal();
        });
    }

    // Toggle API key visibility
    var toggleKey = $('#toggleKey');
    if (toggleKey) {
        toggleKey.addEventListener('click', function () {
            var inp = $('#apiKeyInput');
            if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
        });
    }

    // Meal tabs
    $$('.meal-tab').forEach(function (tab) {
        tab.addEventListener('click', function () {
            $$('.meal-tab').forEach(function (t) { t.classList.remove('active'); });
            tab.classList.add('active');
            state.currentMealTab = tab.getAttribute('data-tab');
            renderMealContent();
        });
    });

    // Copy grocery list
    var copyGrocery = $('#copyGrocery');
    if (copyGrocery) copyGrocery.addEventListener('click', copyGroceryList);

    // Regenerate & New Plan
    var regenerateBtn = $('#regenerateBtn');
    var newPlanBtn = $('#newPlanBtn');
    var errorRetry = $('#errorRetry');
    var printBtn = $('#printBtn');
    if (regenerateBtn) regenerateBtn.addEventListener('click', generateMealPlan);
    if (newPlanBtn) {
        newPlanBtn.addEventListener('click', function () {
            showSection('form');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }
    if (errorRetry) {
        errorRetry.addEventListener('click', function () {
            showSection('form');
        });
    }
    if (printBtn) printBtn.addEventListener('click', function () { window.print(); });
}

// ─── Section visibility helper ───────────────────────────────
function showSection(which) {
    var hero = $('#heroSection');
    var form = $('#formSection');
    var loading = $('#loadingSection');
    var results = $('#resultsSection');
    var error = $('#errorSection');

    // Hide all
    [hero, form, loading, results, error].forEach(function (el) {
        if (el) el.style.display = 'none';
    });

    if (which === 'form') {
        if (hero) hero.style.display = 'block';
        if (form) form.style.display = 'block';
    } else if (which === 'loading') {
        if (loading) loading.style.display = 'block';
    } else if (which === 'results') {
        if (results) results.style.display = 'block';
    } else if (which === 'error') {
        if (error) error.style.display = 'block';
        if (form) form.style.display = 'block';
    }
}

// ─── Budget display ───────────────────────────────────────────
function syncBudgetDisplay() {
    var val = state.budget;
    var display = $('#budgetDisplay');
    if (display) display.textContent = '\u20B9' + val;

    // Update range fill via CSS variable on :root
    var pct = Math.min(val / 5000 * 100, 100);
    var range = $('#budgetRange');
    if (range) {
        // Apply gradient background directly on the input for cross-browser fill
        range.style.background = 'linear-gradient(to right, #FF6B6B 0%, #FF6B6B ' + pct + '%, rgba(255,255,255,0.1) ' + pct + '%, rgba(255,255,255,0.1) 100%)';
    }
}

// ─── API Config ──────────────────────────────────────────────
function openConfigModal() {
    var inp = $('#apiKeyInput');
    if (inp) inp.value = state.apiKey;
    var modal = $('#configModal');
    if (modal) modal.classList.add('active');
}

function closeConfigModal() {
    var modal = $('#configModal');
    if (modal) modal.classList.remove('active');
}

function saveApiKey() {
    var inp = $('#apiKeyInput');
    var key = inp ? inp.value.trim() : '';
    if (!key) { showToast('Please enter a valid API key', 'error'); return; }
    state.apiKey = key;
    localStorage.setItem('smartchef_api_key', key);
    updateApiStatus();
    closeConfigModal();
    showToast("API key saved! You're ready to cook \uD83C\uDF73", 'success');
}

function updateApiStatus() {
    var el = $('#apiStatus');
    if (!el) return;
    if (state.apiKey) {
        el.innerHTML = '<div class="status-dot"></div><span>AI Ready</span>';
        el.className = 'api-status';
    } else {
        el.innerHTML = '<div class="status-dot"></div><span>Configure API</span>';
        el.className = 'api-status not-configured';
    }
}

// ─── MAIN: Generate Meal Plan ────────────────────────────────
async function generateMealPlan() {
    if (!state.apiKey) {
        openConfigModal();
        showToast('Please add your Gemini API key first', 'info');
        return;
    }

    var ingredientsEl = $('#ingredients');
    var preferencesEl = $('#preferences');
    var ingredients = ingredientsEl ? ingredientsEl.value.trim() : '';
    var preferences = preferencesEl ? preferencesEl.value.trim() : '';

    // Reset loading steps UI
    ['step1','step2','step3','step4','step5'].forEach(function (id) {
        var el = $('#' + id);
        if (el) { el.classList.remove('active', 'done'); }
    });
    var progressEl = $('#loadingProgress');
    if (progressEl) progressEl.style.width = '0%';

    showSection('loading');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Clear old interval if any
    if (state.loadingInterval) clearInterval(state.loadingInterval);
    state.loadingInterval = animateLoadingSteps();

    try {
        var prompt = buildPrompt(ingredients, preferences);
        var raw = await callGemini(prompt);
        var plan = parseAIResponse(raw);

        // Validate required fields exist
        if (!plan.breakfast || !plan.lunch || !plan.dinner) {
            throw new Error('Incomplete meal plan received. Please try again.');
        }

        state.mealPlan = plan;

        // Reset tab to breakfast
        state.currentMealTab = 'breakfast';
        $$('.meal-tab').forEach(function (t) { t.classList.remove('active'); });
        var bfTab = $('#tabBreakfast');
        if (bfTab) bfTab.classList.add('active');

        clearInterval(state.loadingInterval);
        renderDashboard(plan);
    } catch (err) {
        console.error('SmartChef Error:', err);
        clearInterval(state.loadingInterval);
        showSection('error');
        var errTitle = $('#errorTitle');
        var errMsg = $('#errorMessage');
        if (errTitle) errTitle.textContent = 'Failed to generate meal plan';
        if (errMsg) errMsg.textContent = err.message || 'Please check your API key and internet connection.';
        showToast('Error: ' + (err.message || 'Unknown error'), 'error');
    }
}

// ─── Build Prompt ────────────────────────────────────────────
function buildPrompt(ingredients, preferences) {
    var dietLabels = {
        veg: 'Vegetarian (no meat, no eggs)',
        'non-veg': 'Non-Vegetarian (includes chicken, fish, eggs, meat)',
        vegan: 'Vegan (no animal products at all)'
    };
    var timeLabels = {
        '30': '30 minutes (quick meals)',
        '60': '1 hour (medium effort)',
        '120': '2 hours (gourmet/elaborate)'
    };
    var dietLabel = dietLabels[state.diet] || 'Vegetarian';
    var timeLabel = timeLabels[state.time] || '30 minutes';
    var perPerson = Math.round(state.budget / state.people);

    return 'You are SmartChef AI, an expert Indian culinary nutritionist and meal planner.\n' +
        'Generate a complete personalized daily meal plan as a JSON object.\n\n' +
        'USER REQUIREMENTS:\n' +
        '- Daily budget: Rs.' + state.budget + ' for ' + state.people + ' people (Rs.' + perPerson + ' per person)\n' +
        '- Dietary preference: ' + dietLabel + '\n' +
        '- Available ingredients: ' + (ingredients || 'common Indian pantry staples (rice, dal, oil, spices)') + '\n' +
        '- Max cooking time per meal: ' + timeLabel + '\n' +
        '- Special preferences: ' + (preferences || 'none') + '\n' +
        '- Cuisine: Indian home cooking\n\n' +
        'STRICT RULES:\n' +
        '1. Use realistic Indian market prices in Rs.\n' +
        '2. Each meal must be cookable in the given time\n' +
        '3. Strictly follow dietary preference — NEVER include forbidden ingredients\n' +
        '4. Total cost of all 3 meals must stay within the budget\n' +
        '5. Provide realistic nutrition estimates\n\n' +
        'Return ONLY a valid JSON object (no markdown, no code blocks, no extra text) with this structure:\n' +
        '{\n' +
        '  "summary": { "totalCost": 450, "budgetStatus": "good", "totalCookTime": 75, "estimatedCalories": 1800, "nutritionScore": 82 },\n' +
        '  "breakfast": {\n' +
        '    "name": "string", "emoji": "string", "description": "string",\n' +
        '    "cookTime": 20, "cost": 80, "costPerPerson": 40, "servings": ' + state.people + ',\n' +
        '    "ingredients": [{"name": "string", "qty": "string", "available": true, "cost": 10}],\n' +
        '    "steps": ["step1", "step2"],\n' +
        '    "nutrition": {"calories": 380, "protein": 12, "carbs": 58, "fat": 8, "fiber": 6, "iron": 4, "calcium": 80},\n' +
        '    "tips": ["tip1", "tip2"]\n' +
        '  },\n' +
        '  "lunch": { same structure as breakfast },\n' +
        '  "dinner": { same structure as breakfast },\n' +
        '  "groceryList": {\n' +
        '    "Vegetables & Fresh Produce": [{"name": "string", "qty": "string", "price": 25}],\n' +
        '    "Grains & Legumes": [{"name": "string", "qty": "string", "price": 55}],\n' +
        '    "Dairy & Protein": [{"name": "string", "qty": "string", "price": 30}],\n' +
        '    "Spices & Condiments": [{"name": "string", "qty": "string", "price": 15}]\n' +
        '  },\n' +
        '  "substitutions": [{"original": "string", "replacement": "string", "reason": "string", "saving": 20}],\n' +
        '  "leftoverOptimization": [{"ingredient": "string", "use": "string"}],\n' +
        '  "budgetAnalysis": {\n' +
        '    "breakfast": 80, "lunch": 150, "dinner": 120, "groceryShopping": 100,\n' +
        '    "total": 450, "savings": 50,\n' +
        '    "feasibility": "string description",\n' +
        '    "feasibilityStatus": "good"\n' +
        '  },\n' +
        '  "dailyNutrition": {\n' +
        '    "calories": 1800, "protein": 55, "carbs": 280, "fat": 45, "fiber": 22, "iron": 18, "calcium": 700,\n' +
        '    "nutritionTips": ["tip1", "tip2", "tip3", "tip4"]\n' +
        '  }\n' +
        '}\n\n' +
        'Remember: Output ONLY the JSON. No markdown. No extra text. No code fences.';
}

// ─── Call Gemini API ─────────────────────────────────────────
async function callGemini(prompt) {
    // Try gemini-2.0-flash first, fall back to gemini-1.5-flash
    var models = ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-flash-latest'];
    var lastError = null;

    for (var i = 0; i < models.length; i++) {
        var model = models[i];
        try {
            var result = await callGeminiModel(prompt, model);
            return result;
        } catch (err) {
            lastError = err;
            // If it's an auth error, don't retry different models
            if (err.message && (err.message.includes('API key') || err.message.includes('401') || err.message.includes('403'))) {
                throw err;
            }
            // Otherwise try next model
            console.warn('Model ' + model + ' failed, trying next...', err.message);
        }
    }
    throw lastError || new Error('All Gemini models failed. Please try again.');
}

async function callGeminiModel(prompt, model) {
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + state.apiKey;
    var body = {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
            temperature: 0.8,
            maxOutputTokens: 8192
        },
        safetySettings: [
            { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
            { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
            { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
            { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' }
        ]
    };

    var res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });

    if (!res.ok) {
        var errData = {};
        try { errData = await res.json(); } catch (e) { /* ignore */ }
        var msg = (errData && errData.error && errData.error.message) || ('HTTP ' + res.status);
        if (res.status === 400) throw new Error('Invalid API key or request. Get a key from aistudio.google.com');
        if (res.status === 401 || res.status === 403) throw new Error('API key is invalid or expired. Please check your key.');
        if (res.status === 429) throw new Error('Rate limit reached. Please wait 30 seconds and try again.');
        if (res.status === 404) throw new Error('Model not found: ' + model);
        throw new Error(msg);
    }

    var data = await res.json();

    // Check for blocked response
    if (data && data.candidates && data.candidates[0] && data.candidates[0].finishReason === 'SAFETY') {
        throw new Error('Response blocked by safety filter. Please modify your preferences.');
    }

    var text = data &&
        data.candidates &&
        data.candidates[0] &&
        data.candidates[0].content &&
        data.candidates[0].content.parts &&
        data.candidates[0].content.parts[0] &&
        data.candidates[0].content.parts[0].text;

    if (!text) {
        throw new Error('Empty response from Gemini API. Please try again.');
    }
    return text;
}

// ─── Parse AI Response ───────────────────────────────────────
function parseAIResponse(raw) {
    if (!raw || typeof raw !== 'string') {
        throw new Error('No response received from AI.');
    }

    var cleaned = raw.trim();

    // Remove markdown code fences if present
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim();

    // Try direct parse first
    try {
        return JSON.parse(cleaned);
    } catch (e1) { /* fall through */ }

    // Find the outermost JSON object
    var start = cleaned.indexOf('{');
    var end = cleaned.lastIndexOf('}');
    if (start !== -1 && end !== -1 && end > start) {
        try {
            return JSON.parse(cleaned.slice(start, end + 1));
        } catch (e2) { /* fall through */ }
    }

    // Last resort: try to extract from markdown code block pattern
    var match = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (match && match[1]) {
        try { return JSON.parse(match[1].trim()); } catch (e3) { /* fall through */ }
    }

    console.error('Raw AI response that failed to parse:', raw);
    throw new Error('Could not parse AI response as JSON. The AI may have returned invalid JSON. Please try again.');
}

// ─── Loading Animation ────────────────────────────────────────
function animateLoadingSteps() {
    var steps = ['step1', 'step2', 'step3', 'step4', 'step5'];
    var progressEl = $('#loadingProgress');
    var idx = 0;

    var interval = setInterval(function () {
        // Mark previous step as done
        if (idx > 0 && idx <= steps.length) {
            var prev = $('#' + steps[idx - 1]);
            if (prev) {
                prev.classList.remove('active');
                prev.classList.add('done');
            }
        }
        if (idx < steps.length) {
            var cur = $('#' + steps[idx]);
            if (cur) cur.classList.add('active');
            if (progressEl) progressEl.style.width = (((idx + 1) / steps.length) * 100) + '%';
            idx++;
        } else {
            clearInterval(interval);
        }
    }, 900);
    return interval;
}

// ─── RENDER DASHBOARD ────────────────────────────────────────
function renderDashboard(plan) {
    showSection('results');

    renderSummaryCards(plan);
    renderMealContent();
    renderGroceryList(plan.groceryList);
    renderBudgetAnalysis(plan.budgetAnalysis, plan.summary);
    renderSubstitutions(plan.substitutions);
    renderLeftovers(plan.leftoverOptimization);
    renderNutrition(plan.dailyNutrition);

    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Animate progress bars after DOM paint
    setTimeout(animateProgressBars, 400);
    showToast('Your personalized meal plan is ready! \uD83C\uDF89', 'success');
}

// ─── Summary Cards ────────────────────────────────────────────
function renderSummaryCards(plan) {
    var s = plan.summary || {};
    var ba = plan.budgetAnalysis || {};

    // Budget
    var budget = ba.total || s.totalCost || 0;
    var budgetDisplay = $('#budgetUsedDisplay');
    if (budgetDisplay) budgetDisplay.textContent = '\u20B9' + budget;

    var badge = $('#budgetBadge');
    if (badge) {
        var status = ((s.budgetStatus || ba.feasibilityStatus || 'good') + '').toLowerCase();
        var badgeText = status === 'good' ? '\u2713 Within budget' : (status === 'warning' ? '\u26A0 Near limit' : '\u2717 Over budget');
        badge.textContent = badgeText;
        badge.className = 'summary-badge' + (status !== 'good' ? ' ' + status : '');
    }

    // Nutrition Score
    var score = parseInt(s.nutritionScore, 10) || 75;
    var scoreDisplay = $('#nutritionScoreDisplay');
    if (scoreDisplay) scoreDisplay.textContent = score + '/100';

    var ring = $('#scoreRing');
    if (ring) {
        var strokeColor = score > 79 ? '#51CF66' : (score > 59 ? '#FCC419' : '#FF6B6B');
        var dashVal = Math.round(score * 0.88);
        ring.innerHTML =
            '<svg viewBox="0 0 36 36" width="48" height="48" style="transform:rotate(-90deg)">' +
            '<circle cx="18" cy="18" r="14" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="3"/>' +
            '<circle cx="18" cy="18" r="14" fill="none" stroke="' + strokeColor + '"' +
            ' stroke-width="3" stroke-dasharray="' + dashVal + ' 88" stroke-linecap="round"/>' +
            '</svg>';
    }

    // Cook time
    var cookDisplay = $('#cookTimeDisplay');
    if (cookDisplay) cookDisplay.textContent = (s.totalCookTime || 75) + ' min';

    // Calories
    var cal = (plan.dailyNutrition && plan.dailyNutrition.calories) || s.estimatedCalories || 1800;
    var calDisplay = $('#caloriesDisplay');
    if (calDisplay) calDisplay.textContent = Number(cal).toLocaleString() + ' kcal';
}

// ─── Meal Content ─────────────────────────────────────────────
function renderMealContent() {
    if (!state.mealPlan) return;
    var meal = state.mealPlan[state.currentMealTab];
    if (!meal) return;

    var ingredientsEl = $('#ingredients');
    var rawIngredients = ingredientsEl ? ingredientsEl.value : '';
    var availIngredients = rawIngredients.toLowerCase().split(',').map(function (s) { return s.trim(); }).filter(Boolean);

    var mealIngredients = Array.isArray(meal.ingredients) ? meal.ingredients : [];
    var ingHTML = mealIngredients.map(function (ing) {
        var isAvail = availIngredients.some(function (a) { return a && ing.name && ing.name.toLowerCase().includes(a); });
        return '<span class="ingredient-pill ' + (isAvail ? 'available' : 'needed') + '">' +
            escHtml(ing.name) + ' <span style="opacity:0.6">(' + escHtml(ing.qty || '') + ')</span>' +
            (isAvail ? ' \u2713' : '') +
            '</span>';
    }).join('');

    var mealSteps = Array.isArray(meal.steps) ? meal.steps : [];
    var stepsHTML = mealSteps.map(function (step, i) {
        return '<div class="cooking-step">' +
            '<div class="step-num">' + (i + 1) + '</div>' +
            '<span>' + escHtml(step) + '</span>' +
            '</div>';
    }).join('');

    var n = meal.nutrition || {};
    var maxVals = { protein: 60, carbs: 150, fat: 60, fiber: 25 };
    var barsHTML = ['protein', 'carbs', 'fat', 'fiber'].map(function (key) {
        var val = Number(n[key]) || 0;
        var pct = Math.min((val / maxVals[key]) * 100, 100);
        return '<div class="nutrition-bar-item">' +
            '<div class="nutrition-bar-label">' +
            '<span>' + capitalize(key) + '</span>' +
            '<span>' + val + 'g</span>' +
            '</div>' +
            '<div class="nutrition-bar-track">' +
            '<div class="nutrition-bar-fill bar-' + key + '" data-width="' + pct.toFixed(1) + '" style="width:0%"></div>' +
            '</div>' +
            '</div>';
    }).join('');

    var mealTips = Array.isArray(meal.tips) ? meal.tips : [];
    var tipsHTML = mealTips.map(function (t) { return '<li>' + escHtml(t) + '</li>'; }).join('');

    var mealContent = $('#mealContent');
    if (!mealContent) return;

    mealContent.innerHTML =
        '<div class="meal-display">' +
        '<div class="meal-main">' +
        '<div class="meal-emoji-title">' +
        '<div class="meal-big-emoji">' + (meal.emoji || '\uD83C\uDF7D\uFE0F') + '</div>' +
        '<div class="meal-title-block">' +
        '<h3>' + escHtml(meal.name || '') + '</h3>' +
        '<div class="meal-meta">' +
        '<span class="meal-badge">\u23F1 ' + (meal.cookTime || '?') + ' min</span>' +
        '<span class="meal-badge">\uD83D\uDC65 ' + (meal.servings || state.people) + ' servings</span>' +
        '<span class="meal-badge">\uD83D\uDD25 ' + (n.calories || '?') + ' kcal</span>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '<p class="meal-description">' + escHtml(meal.description || '') + '</p>' +
        '<div class="meal-ingredients-section">' +
        '<h4>Ingredients</h4>' +
        '<div class="ingredients-pills">' + ingHTML + '</div>' +
        '</div>' +
        '<div class="meal-steps-section">' +
        '<h4>Cooking Steps</h4>' +
        '<div class="cooking-steps">' + stepsHTML + '</div>' +
        '</div>' +
        '</div>' +
        '<div class="meal-sidebar">' +
        '<div class="meal-nutrition-card">' +
        '<h4>Nutrition per serving</h4>' +
        '<div class="nutrition-bars">' + barsHTML + '</div>' +
        '</div>' +
        '<div class="meal-cost-card">' +
        '<h4>Estimated Cost</h4>' +
        '<div class="cost-display">\u20B9' + (meal.cost || '\u2014') + ' <small>total</small></div>' +
        '<div class="cost-breakdown"><div class="cost-per">\u20B9' + (meal.costPerPerson || '\u2014') + ' per person</div></div>' +
        '</div>' +
        (mealTips.length ? '<div class="meal-tips-card"><h4>Chef\'s Tips</h4><ul>' + tipsHTML + '</ul></div>' : '') +
        '</div>' +
        '</div>';

    // Trigger bar animations after repaint
    setTimeout(function () {
        $$('[data-width]', mealContent).forEach(function (el) {
            el.style.width = el.getAttribute('data-width') + '%';
        });
    }, 100);
}

// ─── Grocery List ─────────────────────────────────────────────
function renderGroceryList(groceryList) {
    var container = $('#groceryList');
    if (!container) return;
    if (!groceryList || typeof groceryList !== 'object') {
        container.innerHTML = '<p style="color:var(--text-muted);font-size:0.85rem">No grocery list available.</p>';
        return;
    }

    var html = '';
    var catIdx = 0;
    Object.keys(groceryList).forEach(function (category) {
        var items = groceryList[category];
        if (!Array.isArray(items)) return;
        var itemsHtml = items.map(function (item, i) {
            var id = 'gc_' + catIdx + '_' + i;
            return '<div class="grocery-item">' +
                '<div class="grocery-item-left">' +
                '<input type="checkbox" class="grocery-checkbox" id="' + id + '">' +
                '<label for="' + id + '" class="grocery-name">' + escHtml(item.name || '') + '</label>' +
                '</div>' +
                '<span class="grocery-qty">' + escHtml(item.qty || '') + '</span>' +
                '<span class="grocery-price">\u20B9' + (item.price || 0) + '</span>' +
                '</div>';
        }).join('');
        html += '<div class="grocery-category">' +
            '<div class="grocery-category-title">' + escHtml(category) + '</div>' +
            itemsHtml +
            '</div>';
        catIdx++;
    });

    container.innerHTML = html || '<p style="color:var(--text-muted);font-size:0.85rem">Grocery list will appear here.</p>';
}

// ─── Budget Analysis ──────────────────────────────────────────
function renderBudgetAnalysis(ba, summary) {
    var container = $('#budgetBreakdown');
    if (!container) return;
    if (!ba) {
        container.innerHTML = '<p style="color:var(--text-muted);font-size:0.85rem">Budget analysis unavailable.</p>';
        return;
    }

    var total = Number(ba.total) || 0;
    var mealKeys = ['breakfast', 'lunch', 'dinner'];
    var barsHTML = mealKeys.map(function (meal) {
        var cost = Number(ba[meal]) || 0;
        var pct = total > 0 ? Math.round((cost / total) * 100) : 0;
        return '<div class="budget-item">' +
            '<div class="budget-item-label">' + capitalize(meal) + '</div>' +
            '<div class="budget-bar-wrap">' +
            '<div class="budget-bar budget-bar-' + meal + '" data-width="' + pct + '" style="width:0%"></div>' +
            '</div>' +
            '<div class="budget-item-value">\u20B9' + cost + '</div>' +
            '</div>';
    }).join('');

    var groceryShop = Number(ba.groceryShopping) || 0;
    var groceryBar = '';
    if (groceryShop > 0 && total > 0) {
        var gPct = Math.round((groceryShop / total) * 100);
        groceryBar = '<div class="budget-item">' +
            '<div class="budget-item-label">Grocery</div>' +
            '<div class="budget-bar-wrap">' +
            '<div class="budget-bar budget-bar-grocery" data-width="' + gPct + '" style="width:0%"></div>' +
            '</div>' +
            '<div class="budget-item-value">\u20B9' + groceryShop + '</div>' +
            '</div>';
    }

    var statusClass = ((ba.feasibilityStatus || 'good') + '').toLowerCase();
    var icon = statusClass === 'good' ? '\u2705' : (statusClass === 'warning' ? '\u26A0\uFE0F' : '\u274C');
    var savings = Number(ba.savings) || 0;

    container.innerHTML =
        barsHTML +
        groceryBar +
        '<div class="budget-total">' +
        '<div class="budget-total-label">Total Spent</div>' +
        '<div class="budget-total-value">\u20B9' + total + ' / \u20B9' + state.budget + '</div>' +
        '</div>' +
        (savings > 0 ? '<div style="font-size:0.8rem;color:var(--success);margin-top:6px">\uD83D\uDCB0 Saving \u20B9' + savings + ' today!</div>' : '') +
        '<div class="budget-feasibility ' + statusClass + '">' +
        icon + ' ' + escHtml(ba.feasibility || 'Budget analysis complete.') +
        '</div>';
}

// ─── Substitutions ────────────────────────────────────────────
function renderSubstitutions(subs) {
    var container = $('#substitutionsList');
    if (!container) return;
    if (!Array.isArray(subs) || subs.length === 0) {
        container.innerHTML = '<p style="color:var(--text-muted);font-size:0.85rem">No substitutions needed \u2014 great ingredient list!</p>';
        return;
    }
    container.innerHTML = subs.map(function (s) {
        return '<div class="substitution-item">' +
            '<div>' +
            '<span class="sub-original">' + escHtml(s.original || '') + '</span>' +
            '<span class="sub-arrow"> \u2192 </span>' +
            '<span class="sub-replacement">' + escHtml(s.replacement || '') + '</span>' +
            '<small class="sub-reason">' + escHtml(s.reason || '') + (s.saving ? ' \u00B7 Save \u20B9' + s.saving : '') + '</small>' +
            '</div>' +
            '</div>';
    }).join('');
}

// ─── Leftover Optimization ────────────────────────────────────
function renderLeftovers(leftovers) {
    var container = $('#leftoverList');
    if (!container) return;
    if (!Array.isArray(leftovers) || leftovers.length === 0) {
        container.innerHTML = '<p style="color:var(--text-muted);font-size:0.85rem">Excellent! This plan produces minimal waste.</p>';
        return;
    }
    container.innerHTML = leftovers.map(function (l) {
        return '<div class="leftover-item">' +
            '<div class="leftover-ingredient">\u267B\uFE0F ' + escHtml(l.ingredient || '') + '</div>' +
            '<div class="leftover-use">' + escHtml(l.use || '') + '</div>' +
            '</div>';
    }).join('');
}

// ─── Nutrition Breakdown ──────────────────────────────────────
function renderNutrition(dn) {
    var grid = $('#nutritionGrid');
    var tips = $('#nutritionTips');
    if (!grid && !tips) return;
    if (!dn) return;

    var stats = [
        { emoji: '\uD83D\uDD25', value: (dn.calories || 0) + ' kcal', label: 'Calories' },
        { emoji: '\uD83D\uDCAA', value: (dn.protein || 0) + 'g', label: 'Protein' },
        { emoji: '\uD83C\uDF3E', value: (dn.carbs || 0) + 'g', label: 'Carbohydrates' },
        { emoji: '\uD83E\uDED9', value: (dn.fat || 0) + 'g', label: 'Total Fat' },
        { emoji: '\uD83E\uDD66', value: (dn.fiber || 0) + 'g', label: 'Dietary Fiber' },
        { emoji: '\uD83E\uDE78', value: (dn.iron || 0) + 'mg', label: 'Iron' }
    ];

    if (grid) {
        grid.innerHTML = stats.map(function (s) {
            return '<div class="nutrition-stat">' +
                '<span class="nutrition-stat-emoji">' + s.emoji + '</span>' +
                '<span class="nutrition-stat-value">' + s.value + '</span>' +
                '<span class="nutrition-stat-label">' + s.label + '</span>' +
                '</div>';
        }).join('');
    }

    var tipIcons = ['\uD83D\uDCA1', '\uD83E\uDD5B', '\uD83C\uDF4C', '\u2600\uFE0F'];
    var nutritionTips = Array.isArray(dn.nutritionTips) ? dn.nutritionTips : [];
    if (tips) {
        tips.innerHTML = nutritionTips.map(function (tip, i) {
            return '<div class="nutrition-tip">' +
                '<span class="tip-icon">' + tipIcons[i % tipIcons.length] + '</span>' +
                '<span>' + escHtml(tip) + '</span>' +
                '</div>';
        }).join('');
    }
}

// ─── Animate bars after DOM paint ────────────────────────────
function animateProgressBars() {
    $$('[data-width]').forEach(function (el) {
        var w = el.getAttribute('data-width');
        if (w) el.style.width = w + '%';
    });
}

// ─── Copy Grocery List ────────────────────────────────────────
function copyGroceryList() {
    var plan = state.mealPlan;
    if (!plan || !plan.groceryList) {
        showToast('No grocery list to copy yet.', 'info');
        return;
    }
    var text = '\uD83D\uDED2 SmartChef AI - Grocery List\n\n';
    Object.keys(plan.groceryList).forEach(function (cat) {
        var items = plan.groceryList[cat];
        text += cat + ':\n';
        if (Array.isArray(items)) {
            items.forEach(function (item) {
                text += '  \u2022 ' + item.name + ' \u2014 ' + (item.qty || '') + ' (\u20B9' + (item.price || 0) + ')\n';
            });
        }
        text += '\n';
    });

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
            showToast('Grocery list copied to clipboard! \uD83D\uDCCB', 'success');
        }).catch(function () {
            fallbackCopy(text);
        });
    } else {
        fallbackCopy(text);
    }
}

function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
        document.execCommand('copy');
        showToast('Grocery list copied! \uD83D\uDCCB', 'success');
    } catch (e) {
        showToast('Could not copy. Please select manually.', 'error');
    }
    document.body.removeChild(ta);
}

// ─── Toast Notifications ──────────────────────────────────────
function showToast(msg, type) {
    type = type || 'info';
    var icons = { success: '\u2705', error: '\u274C', info: '\u2139\uFE0F' };
    var container = $('#toastContainer');
    if (!container) return;

    var toast = document.createElement('div');
    toast.className = 'toast ' + type;
    toast.innerHTML =
        '<span class="toast-icon">' + (icons[type] || icons.info) + '</span>' +
        '<span class="toast-msg">' + escHtml(msg) + '</span>';
    container.appendChild(toast);

    setTimeout(function () {
        toast.classList.add('removing');
        setTimeout(function () {
            if (toast.parentNode) toast.parentNode.removeChild(toast);
        }, 300);
    }, 4000);
}

// ─── Utilities ────────────────────────────────────────────────
function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function escHtml(str) {
    if (typeof str !== 'string') return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
