/**
 * Body Planner - Centralized Core Logic
 * Handles data persistence and page-specific UI updates.
 */

// --- Storage Logic ---
const STORAGE_KEYS = {
    PROFILE: 'body_planner_profile',
    DAILY_LOGS: 'body_planner_logs',
    CHALLENGES: 'body_planner_challenges',
};

const storage = {
    getProfile: () => {
        const defaultProfile = {
            name: '운동메이트',
            age: 26,
            height: 175,
            weight: 72,
            gender: 'male',
            goal: 'maintain',
            dailyCalorieTarget: 2200,
        };
        const data = localStorage.getItem(STORAGE_KEYS.PROFILE);
        return data ? JSON.parse(data) : defaultProfile;
    },
    saveProfile: (profile) => {
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
    },
    getDailyLog: (date) => {
        const logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.DAILY_LOGS) || '{}');
        if (logs[date]) return logs[date];
        return { date, meals: [], workouts: [], steps: 0 };
    },
    saveDailyLog: (log) => {
        const logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.DAILY_LOGS) || '{}');
        logs[log.date] = log;
        localStorage.setItem(STORAGE_KEYS.DAILY_LOGS, JSON.stringify(logs));
    },
    getChallenges: () => {
        const defaultChallenges = [
            { id: '1', name: '7일 클린 식단 도전', days: Array(7).fill(false) },
            { id: '2', name: '매일 1만보 걷기', days: Array(7).fill(false) }
        ];
        const data = localStorage.getItem(STORAGE_KEYS.CHALLENGES);
        return data ? JSON.parse(data) : defaultChallenges;
    },
    saveChallenges: (challenges) => {
        localStorage.setItem(STORAGE_KEYS.CHALLENGES, JSON.stringify(challenges));
    },
    clearAll: () => {
        localStorage.clear();
    }
};

// --- Utils ---
function getTodayDate() {
    return new Date().toISOString().split('T')[0];
}

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    // 1. Icon Library (Lucide)
    if (window.lucide) {
        lucide.createIcons();
    }

    // 2. Active Navigation Highlighting
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-item, .mobile-item').forEach(link => {
        const linkHref = link.getAttribute('href');
        if (linkHref === currentPath) {
            link.classList.add('active');
        }
    });

    // 3. Dynamic Date in Header
    const headerDate = document.getElementById('header-date');
    if (headerDate) {
        headerDate.textContent = new Date().toLocaleDateString('ko-KR', {
            year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
        });
    }

    // 4. Page Specific logic
    const pageId = document.body.dataset.page;
    switch(pageId) {
        case 'dashboard': initDashboard(); break;
        case 'diet': initDiet(); break;
        case 'workout': initWorkout(); break;
        case 'activity': initActivity(); break;
        case 'stats': initStats(); break;
        case 'challenge': initChallenge(); break;
        case 'mypage': initMyPage(); break;
    }
});

// --- Page Implementations ---

function initDashboard() {
    const profile = storage.getProfile();
    const today = getTodayDate();
    const log = storage.getDailyLog(today);

    const intake = log.meals.reduce((sum, m) => sum + m.calories, 0);
    const activityBurn = (log.workouts.reduce((sum, w) => sum + w.calories, 0)) + (log.steps * 0.04);

    setText('user-name', profile.name);
    setText('goal-badge', profile.goal === 'maintain' ? '유지' : profile.goal === 'loss' ? '감량' : '벌크업');
    setText('intake-val', intake.toLocaleString());
    setText('burn-val', Math.round(activityBurn).toLocaleString());
    setText('net-val', Math.round(intake - activityBurn).toLocaleString());
}

function initDiet() {
     const today = getTodayDate();
     let log = storage.getDailyLog(today);
     const mealList = document.getElementById('meal-list');
     
     const render = () => {
         mealList.innerHTML = log.meals.map(m => `
             <div class="flex justify-between items-center p-4 bg-gray-50 rounded-2xl mb-2">
                 <div>
                     <p class="font-bold text-gray-900">${m.name}</p>
                     <p class="text-xs text-gray-400 font-bold uppercase">${m.time}</p>
                 </div>
                 <p class="font-black text-indigo-600">${m.calories} kcal</p>
             </div>
         `).join('') || '<p class="text-center text-gray-400 py-10 font-bold">기록된 식단이 없습니다.</p>';
         
         setText('total-calories', log.meals.reduce((s, m) => s + m.calories, 0).toLocaleString());
     };

     document.getElementById('diet-form')?.addEventListener('submit', (e) => {
         e.preventDefault();
         const name = e.target.elements.food.value;
         const cal = parseInt(e.target.elements.calories.value);
         if (name && cal) {
             const times = ['아침', '점심', '저녁', '간식'];
             const time = times[Math.floor(Math.random() * times.length)];
             log.meals.push({ name, calories: cal, time });
             storage.saveDailyLog(log);
             e.target.reset();
             render();
         }
     });

     render();
}

function initWorkout() {
    const today = getTodayDate();
    let log = storage.getDailyLog(today);
    const workoutList = document.getElementById('workout-list');

    const render = () => {
        workoutList.innerHTML = log.workouts.map(w => `
             <div class="flex justify-between items-center p-4 bg-gray-50 rounded-2xl mb-2">
                 <div class="flex items-center gap-3">
                     <div class="w-2 h-8 bg-emerald-500 rounded-full"></div>
                     <p class="font-bold text-gray-900">${w.name}</p>
                 </div>
                 <p class="font-black text-emerald-600">${w.calories} kcal</p>
             </div>
        `).join('') || '<p class="text-center text-gray-400 py-10 font-bold">기록된 운동이 없습니다.</p>';
        
        setText('total-burned', log.workouts.reduce((s, w) => s + w.calories, 0).toLocaleString());
    };

    document.querySelectorAll('.preset-workout').forEach(btn => {
        btn.onclick = () => {
            const name = btn.dataset.name;
            const cal = parseInt(btn.dataset.cal);
            log.workouts.push({ name, calories: cal });
            storage.saveDailyLog(log);
            render();
        };
    });

    render();
}

function initActivity() {
    const today = getTodayDate();
    let log = storage.getDailyLog(today);
    const input = document.getElementById('step-input');
    
    if (input) {
        input.value = log.steps;
        input.onchange = (e) => {
            log.steps = parseInt(e.target.value) || 0;
            storage.saveDailyLog(log);
            updateUI();
        };
    }

    const updateUI = () => {
        setText('steps-count', log.steps.toLocaleString());
        setText('steps-burned', Math.round(log.steps * 0.04).toLocaleString());
        const progress = Math.min((log.steps / 10000) * 100, 100);
        document.getElementById('step-progress')?.style.setProperty('width', `${progress}%`);
    };

    updateUI();
}

function initStats() {
    // Summary values only for this static version
    const logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.DAILY_LOGS) || '{}');
    const values = Object.values(logs);
    const avgIntake = values.length ? Math.round(values.reduce((s, d) => s + d.meals.reduce((m_s, m) => m_s + m.calories, 0), 0) / values.length) : 0;
    const avgSteps = values.length ? Math.round(values.reduce((s, d) => s + d.steps, 0) / values.length) : 0;

    setText('avg-intake', avgIntake.toLocaleString());
    setText('avg-steps', avgSteps.toLocaleString());
}

function initChallenge() {
    let challenges = storage.getChallenges();
    const container = document.getElementById('challenge-container');

    const render = () => {
        container.innerHTML = challenges.map(c => {
            const completedDays = c.days.filter(d => d).length;
            const progress = (completedDays / 7) * 100;
            return `
                <div class="card p-8 mb-6">
                    <div class="flex justify-between items-start mb-6">
                        <div>
                            <h3 class="text-xl font-black mb-1">${c.name}</h3>
                            <p class="text-xs font-bold text-gray-400 uppercase tracking-widest">7일 스프린트</p>
                        </div>
                        <div class="bg-amber-50 text-amber-500 p-2 rounded-xl">
                            <i data-lucide="trophy"></i>
                        </div>
                    </div>
                    <div class="flex gap-2 mb-4">
                        ${c.days.map((done, i) => `
                            <button onclick="toggleChallengeDay('${c.id}', ${i})" class="w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs transition-all ${done ? 'bg-indigo-600 text-white shadow-lg' : 'bg-gray-100 text-gray-400'}">
                                ${done ? '✓' : i + 1}
                            </button>
                        `).join('')}
                    </div>
                    <div class="h-2 w-full bg-gray-100 rounded-full">
                        <div class="h-full bg-indigo-600 rounded-full" style="width: ${progress}%"></div>
                    </div>
                </div>
            `;
        }).join('');
        lucide.createIcons();
    };

    window.toggleChallengeDay = (id, index) => {
        challenges = challenges.map(c => {
            if (c.id === id) {
                c.days[index] = !c.days[index];
            }
            return c;
        });
        storage.saveChallenges(challenges);
        render();
    };

    render();
}

function initMyPage() {
    const profile = storage.getProfile();
    const form = document.getElementById('profile-form');

    if (form) {
        form.name.value = profile.name;
        form.age.value = profile.age;
        form.height.value = profile.height;
        form.weight.value = profile.weight;
        form.goal.value = profile.goal;

        form.onsubmit = (e) => {
            e.preventDefault();
            const updated = {
                ...profile,
                name: form.name.value,
                age: parseInt(form.age.value),
                height: parseInt(form.height.value),
                weight: parseInt(form.weight.value),
                goal: form.goal.value,
                dailyCalorieTarget: calculateCalories(form.weight.value, form.height.value, form.age.value, profile.gender, form.goal.value)
            };
            storage.saveProfile(updated);
            alert('설정이 저장되었습니다.');
            location.reload();
        };

        document.getElementById('reset-data').onclick = () => {
            if (confirm('모든 데이터를 초기화하시겠습니까?')) {
                storage.clearAll();
                location.reload();
            }
        };
    }
}

function calculateCalories(w, h, a, g, goal) {
    let bmr = (10 * w) + (6.25 * h) - (5 * a);
    bmr = g === 'male' ? bmr + 5 : bmr - 161;
    const tdee = Math.round(bmr * 1.2);
    if (goal === 'loss') return tdee - 500;
    if (goal === 'bulk') return tdee + 500;
    return tdee;
}

function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}
