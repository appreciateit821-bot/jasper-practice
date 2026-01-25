const numbersDiv = document.getElementById('numbers');
const generateBtn = document.getElementById('generate');
const themeToggleBtn = document.getElementById('theme-toggle');
const nameInput = document.getElementById('name-input');
const historyList = document.getElementById('history-list');

let history = JSON.parse(localStorage.getItem('lotto_history')) || [];

function generateNumbers() {
    const numbers = new Set();
    while (numbers.size < 6) {
        const num = Math.floor(Math.random() * 45) + 1;
        numbers.add(num);
    }
    return Array.from(numbers).sort((a, b) => a - b);
}

function displayNumber(number) {
    const numberDiv = document.createElement('div');
    numberDiv.className = 'number';
    numberDiv.textContent = number;
    const color = getColor(number);
    numberDiv.style.backgroundColor = color;
    numbersDiv.appendChild(numberDiv);
}

function displayNumbers(numbers) {
    numbersDiv.innerHTML = '';
    for (const number of numbers) {
        displayNumber(number);
    }
}

function getColor(number) {
    if (number <= 10) return '#fbc400';
    if (number <= 20) return '#69c8f2';
    if (number <= 30) return '#ff7272';
    if (number <= 40) return '#aaa';
    return '#b0d840';
}

function updateHistory() {
    historyList.innerHTML = '';
    for (const item of history) {
        const li = document.createElement('li');
        const nameText = item.name ? `${item.name}: ` : '';
        li.textContent = `${nameText}${item.numbers.join(', ')}`;
        historyList.appendChild(li);
    }
}

function saveHistory(numbers) {
    const name = nameInput.value.trim();
    history.unshift({ name, numbers });
    if (history.length > 10) {
        history.pop();
    }
    localStorage.setItem('lotto_history', JSON.stringify(history));
    updateHistory();
}

generateBtn.addEventListener('click', () => {
    const newNumbers = generateNumbers();
    displayNumbers(newNumbers);
    saveHistory(newNumbers);
});

themeToggleBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDarkMode = document.body.classList.contains('dark-mode');
    themeToggleBtn.textContent = isDarkMode ? '☀️' : '🌙';
    localStorage.setItem('lotto_theme', isDarkMode ? 'dark' : 'light');
});

// Initial Setup
function init() {
    const savedTheme = localStorage.getItem('lotto_theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
        themeToggleBtn.textContent = '☀️';
    }

    displayNumbers(generateNumbers());
    updateHistory();
}

init();
