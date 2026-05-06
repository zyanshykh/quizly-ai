let currentQuiz = [];
let currentQuestion = 0;
let selectedAnswers = [];
let timerInterval;
let timeLeft = 30;
let currentTopic = "";

const categories = [
  "Python Programming", "Machine Learning", "World History", 
  "General Knowledge", "Physics", "Chemistry", "Mathematics", 
  "Cricket", "Islamic History", "Pakistan Studies","Computer Science",
];

function loadCategories() {
  const container = document.getElementById('categories');
  container.innerHTML = categories.map(cat => `
    <button onclick="quickStart('${cat}')" 
            class="bg-gray-800 hover:bg-gray-700 px-4 py-3 rounded-2xl text-sm transition">
      ${cat}
    </button>
  `).join('');
}

function quickStart(topic) {
  document.getElementById('topic').value = topic;
  generateQuiz();
}

async function generateQuiz() {
  const topic = document.getElementById('topic').value.trim();
  if (!topic) return alert("Please enter a topic!");

  currentTopic = topic;
  const num = document.getElementById('num_questions').value;
  const diff = document.getElementById('difficulty').value;

  const btn = event.target;
  btn.innerHTML = `Generating with Gemini <i class="fas fa-spinner fa-spin"></i>`;
  btn.disabled = true;

  try {
    const res = await fetch('/generate_quiz', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({topic, num_questions: +num, difficulty: diff})
    });

    const data = await res.json();
    if (data.error) throw new Error(data.error);

    currentQuiz = data.quiz;
    selectedAnswers = new Array(currentQuiz.length).fill(null);
    currentQuestion = 0;

    document.getElementById('setup').classList.add('hidden');
    document.getElementById('quiz-area').classList.remove('hidden');
    
    showQuestion();
    saveToHistory(topic, currentQuiz.length);
  } catch (e) {
    alert("Error: " + e.message);
  } finally {
    btn.innerHTML = 'Generate Quiz ✨';
    btn.disabled = false;
  }
}

function showQuestion() {
  const q = currentQuiz[currentQuestion];
  const container = document.getElementById('question-container');
  
  let html = `
    <div class="fade-in">
      <h3 class="text-2xl font-semibold mb-8">${currentQuestion + 1}. ${q.question}</h3>
      <div class="space-y-4">
  `;

  q.options.forEach((opt, i) => {
    html += `
      <button onclick="selectAnswer(${i})" id="opt-${i}"
              class="option w-full text-left p-5 rounded-2xl border border-gray-700 hover:border-blue-500 text-lg ${selectedAnswers[currentQuestion] === i ? 'bg-blue-600 border-blue-500' : 'bg-gray-800'}">
        ${String.fromCharCode(65 + i)}. ${opt}
      </button>`;
  });

  html += `</div></div>`;
  container.innerHTML = html;

  document.getElementById('question-counter').textContent = `Question ${currentQuestion + 1} / ${currentQuiz.length}`;
  startTimer();
}

function selectAnswer(index) {
  selectedAnswers[currentQuestion] = index;
  showQuestion(); // refresh UI
}

function startTimer() {
  clearInterval(timerInterval);
  timeLeft = 30;
  document.getElementById('timer').textContent = `00:${timeLeft}`;

  timerInterval = setInterval(() => {
    timeLeft--;
    document.getElementById('timer').textContent = `00:${timeLeft < 10 ? '0' : ''}${timeLeft}`;

    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      nextQuestion();
    }
  }, 1000);
}

function nextQuestion() {
  clearInterval(timerInterval);
  if (currentQuestion < currentQuiz.length - 1) {
    currentQuestion++;
    showQuestion();
  } else {
    showResults();
  }
}

function showResults() {
  clearInterval(timerInterval);
  document.getElementById('quiz-area').classList.add('hidden');
  document.getElementById('results').classList.remove('hidden');

  let correct = 0;
  let html = "";

  currentQuiz.forEach((q, i) => {
    const user = selectedAnswers[i];
    const isCorrect = user !== null && q.options[user] === q.correct_answer;
    if (isCorrect) correct++;

    html += `
      <div class="p-5 rounded-2xl ${isCorrect ? 'bg-green-900/30 border-l-4 border-green-500' : 'bg-red-900/30 border-l-4 border-red-500'}">
        <p class="font-medium">${i+1}. ${q.question}</p>
        <p class="text-sm mt-3">Your Answer: <span class="${isCorrect ? 'text-green-400' : 'text-red-400'}">${user !== null ? q.options[user] : 'Not answered'}</span></p>
        <p class="text-sm text-green-400">Correct: ${q.correct_answer}</p>
        <p class="text-xs text-gray-400 mt-2">${q.explanation || ''}</p>
      </div>`;
  });

  const percent = Math.round((correct / currentQuiz.length) * 100);
  document.getElementById('score').innerHTML = `${percent}% <span class="text-3xl">(${correct}/${currentQuiz.length})</span>`;
  document.getElementById('review').innerHTML = html;
}

function saveToHistory(topic, total) {
  let history = JSON.parse(localStorage.getItem('quizHistory') || '[]');
  history.unshift({ topic, total, date: new Date().toLocaleDateString() });
  if (history.length > 10) history.pop();
  localStorage.setItem('quizHistory', JSON.stringify(history));
  loadHistory();
}

function loadHistory() {
  const history = JSON.parse(localStorage.getItem('quizHistory') || '[]');
  const container = document.getElementById('history');
  container.innerHTML = history.map((h, i) => `
    <div class="bg-gray-900 p-4 rounded-2xl flex justify-between items-center">
      <div>
        <p class="font-medium">${h.topic}</p>
        <p class="text-xs text-gray-500">${h.date} • ${h.total} questions</p>
      </div>
    </div>
  `).join('');
}

function downloadQuiz() {
  const data = { topic: currentTopic, questions: currentQuiz, date: new Date().toISOString() };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${currentTopic.replace(/ /g, '_')}_quiz.json`;
  a.click();
}

function shareQuiz() {
  const text = `I just took a quiz on "${currentTopic}" generated by AI Quiz Master! 🎯\nTry it yourself: ${window.location.href}`;
  navigator.clipboard.writeText(text);
  alert("Quiz link copied to clipboard! Share kar do 🔥");
}

function restart() {
  location.reload();
}

// Initialize
loadCategories();
loadHistory();