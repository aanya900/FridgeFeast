// 1. HTML Elements Selection
const ingredientInput = document.getElementById('ingredient-input');
const addBtn = document.getElementById('add-btn');
const tagsWrapper = document.getElementById('tags-wrapper');
const searchRecipesBtn = document.getElementById('search-recipes-btn');
const recipeGrid = document.querySelector('.recipe-grid');
const vegCheckbox = document.getElementById('veg-checkbox'); 

let ingredientsList = [];
tagsWrapper.innerHTML = ''; 

// 2. Tags Management
function displayTags() {
    tagsWrapper.innerHTML = '';
    ingredientsList.forEach((ingredient, index) => {
        const tagSpan = document.createElement('span');
        tagSpan.classList.add('tag');
        tagSpan.innerHTML = `
            ${ingredient} 
            <button class="remove-tag" onclick="removeIngredient(${index})">×</button>
        `;
        tagsWrapper.appendChild(tagSpan);
    });
}

function addIngredient() {
    const value = ingredientInput.value.trim().toLowerCase();
    if (value !== '' && !ingredientsList.includes(value)) {
        ingredientsList.push(value);
        ingredientInput.value = '';
        displayTags();
    }
}

function removeIngredient(index) {
    ingredientsList.splice(index, 1);
    displayTags();
}

// 3. THE ULTIMATE RECIPE SEARCH & RANKING LOGIC 🚀
async function findRecipes() {
    if (ingredientsList.length === 0) {
        alert("Please add at least one ingredient first!");
        return;
    }

    recipeGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: #718096; font-size: 18px;">Searching thousands of recipes... 🍳</p>';

    // Indian food ko priority dene ke liye hum background queries mix karenge
    let searchQuery = ingredientsList[0];
    
    // Smart Query Fixes for common combinations to get best results
    if (ingredientsList.includes('paneer')) searchQuery = 'paneer';
    else if (ingredientsList.includes('curry')) searchQuery = 'curry';
    else if (ingredientsList.includes('bread') && ingredientsList.includes('cheese')) searchQuery = 'sandwich';
    else if (ingredientsList.includes('potato')) searchQuery = 'potato';

    const apiUrl = `https://forkify-api.herokuapp.com/api/v2/recipes?search=${searchQuery}`;

    try {
        const response = await fetch(apiUrl);
        const data = await response.json();

        recipeGrid.innerHTML = ''; 

        if (!data.data || data.data.recipes.length === 0) {
            recipeGrid.innerHTML = `<p style="grid-column: 1/-1; text-align: center; color: #718096; font-size: 18px;">No recipes found. Try searching with different base ingredients!</p>';`;
            return;
        }

        let recipesWithScores = [];

        // Strict Egg & Non-Veg Block List
        const nonVegAndEggKeywords = ['chicken', 'beef', 'pork', 'salmon', 'meat', 'fish', 'bacon', 'turkey', 'shrimp', 'steak', 'lamb', 'egg', 'omelet', 'prosciutto'];

        data.data.recipes.forEach(recipe => {
            const title = recipe.title.toLowerCase();

            // 🌱 1. Filter out Egg and Non-Veg if Veg Only is checked
            if (vegCheckbox.checked) {
                const isNonVegOrEgg = nonVegAndEggKeywords.some(keyword => title.includes(keyword));
                if (isNonVegOrEgg) return; // Skip this recipe entirely
            }

            // 🎯 2. Calculate Match Score (Jitne zyada ingredients match honge, utna zyada score)
            let matchScore = 0;
            ingredientsList.forEach(tag => {
                if (title.includes(tag)) {
                    matchScore += 10; // High score if tag is in title
                }
            });

            // 🇮🇳 3. Boost Indian Recipes (Title mein curry, paneer, tikka, masala, indian ho toh upar dikhao)
            const indianKeywords = ['curry', 'paneer', 'tikka', 'masala', 'indian', 'dal', 'aloo', 'naan', 'chana', 'samosa'];
            const isIndian = indianKeywords.some(kw => title.includes(kw));
            if (isIndian) {
                matchScore += 5; // Give extra preference points to Indian dishes
            }

            recipesWithScores.push({ ...recipe, score: matchScore });
        });

        // 📊 4. Sort Recipes by Score (Highest matching and Indian ones come first!)
        recipesWithScores.sort((a, b) => b.score - a.score);

        if (recipesWithScores.length === 0) {
            recipeGrid.innerHTML = `<p style="grid-column: 1/-1; text-align: center; color: #718096; font-size: 18px;">No suitable vegetarian recipes found for this selection.</p>`;
            return;
        }

        // 5. Render top results (Ab dher saari recipes dikhengi)
        recipesWithScores.slice(0, 24).forEach(recipe => {
            const titleLower = recipe.title.toLowerCase();
            const isIndian = ['curry', 'paneer', 'tikka', 'masala', 'indian', 'dal', 'aloo'].some(kw => titleLower.includes(kw));
            
            createRecipeCard(
                recipe.title, 
                recipe.image_url, 
                isIndian ? "Popular Indian Recipe 🇮🇳" : "Global Delicious Recipe 🌍"
            );
        });

    } catch (error) {
        console.error("Error fetching data:", error);
        recipeGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: red;">Network error! Please try again later.</p>';
    }
}

// Reusable card creator function
function createRecipeCard(title, imageUrl, badgeText) {
    const isIndian = badgeText.includes("🇮🇳");
    const card = document.createElement('div');
    card.classList.add('recipe-card');
    card.innerHTML = `
        <div class="card-img-placeholder" style="height: 200px; background-image: url('${imageUrl}'); background-size: cover; background-position: center;"></div>
        <div class="card-content">
            <span class="match-badge" style="${isIndian ? 'background-color: #E6FFFA; color: #234E52;' : 'background-color: #EDF2F7; color: #4A5568;'}">${badgeText}</span>
            <h3>${title}</h3>
            <p class="cooking-time">Matches your ingredients</p>
            <button class="view-btn" onclick="window.open('https://www.google.com/search?q=${encodeURIComponent(title)}+recipe', '_blank')">View Recipe</button>
        </div>
    `;
    recipeGrid.appendChild(card);
}

// 4. Event Listeners
addBtn.addEventListener('click', addIngredient);
ingredientInput.addEventListener('keypress', function(event) {
    if (event.key === 'Enter') addIngredient();
});
searchRecipesBtn.addEventListener('click', findRecipes);
