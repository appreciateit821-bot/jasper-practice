const numbersDiv = document.getElementById('numbers');
const generateBtn = document.getElementById('generate');
const themeToggleBtn = document.getElementById('theme-toggle');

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
    // Get number color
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
    if (number <= 10) {
        return '#f9d454'; // yellow
    } else if (number <= 20) {
        return '#3ac5f3'; // blue
    } else if (number <= 30) {
        return '#f46c65'; // red
    } else if (number <= 40) {
        return '#505866'; // black
    } else {
        return '#77c067'; // green
    }
}

generateBtn.addEventListener('click', () => {
    const newNumbers = generateNumbers();
    displayNumbers(newNumbers);
});

themeToggleBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDarkMode = document.body.classList.contains('dark-mode');
    themeToggleBtn.textContent = isDarkMode ? '☀️' : '🌙';
});

// Initial generation
displayNumbers(generateNumbers());