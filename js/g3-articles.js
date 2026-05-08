const articleGrid = document.getElementById("g3-article-grid");

function createArticleCard(article) {
  const card = document.createElement("article");
  card.className = "article-card";

  card.innerHTML = `
    <a class="article-image-link" href="${article.url}" target="_blank" rel="noreferrer">
      <img class="article-image" src="${article.image}" alt="${article.title}">
    </a>
    <div class="article-card-body">
      <p class="section-label">${article.author}</p>
      <h2>
        <a href="${article.url}" target="_blank" rel="noreferrer">${article.title}</a>
      </h2>
    </div>
  `;

  return card;
}

async function renderG3Articles() {
  if (!articleGrid) {
    return;
  }

  try {
    if (Array.isArray(window.g3Articles)) {
      articleGrid.replaceChildren(...window.g3Articles.map(createArticleCard));
      return;
    }

    const response = await fetch("../data/g3-articles.json");

    if (!response.ok) {
      throw new Error(`Article data returned ${response.status}`);
    }

    const articles = await response.json();
    articleGrid.replaceChildren(...articles.map(createArticleCard));
  } catch (error) {
    console.warn("Unable to load G3 article data.", error);
    articleGrid.innerHTML = `
      <article class="article-card">
        <div class="article-card-body">
          <p class="section-label">Articles</p>
          <h2>Unable to load articles.</h2>
          <p>Please refresh the page or try again later.</p>
        </div>
      </article>
    `;
  }
}

window.addEventListener("load", renderG3Articles);
