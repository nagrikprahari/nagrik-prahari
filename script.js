
const menuToggle = document.getElementById('menuToggle');
const mainNav = document.getElementById('mainNav');

menuToggle?.addEventListener('click', () => {
  mainNav?.classList.toggle('open');
});

mainNav?.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    mainNav.classList.remove('open');
  });
});

const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const newsGrid = document.getElementById('newsGrid');
const emptyState = document.getElementById('emptyState');

const MAX_AGE_MS = 24 * 60 * 60 * 1000;

const SUPABASE_URL = 'https://sffmbrjuokglvpjcnfbo.supabase.co';
const SUPABASE_KEY = 'sb_publishable_aDGRC0AmlV5GEFF-b4wEcA_YNUbU9mA';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let mainCards = [];
let archiveCards = [];

function isRecent(dateValue) {
  if (!dateValue) return false;

  const date = Date.parse(dateValue);
  if (!Number.isFinite(date)) return false;

  const age = Date.now() - date;
  return age >= -5 * 60 * 1000 && age <= MAX_AGE_MS;
}

function createNewsCard(item) {
  const card = document.createElement('article');
  card.className = 'news-card';
  card.dataset.category = item.category || 'देश';

  const title = document.createElement('h3');
  title.textContent = item.title || 'शीर्षक उपलब्ध नहीं';

  card.append(title);

  if (item.description) {
    const description = document.createElement('p');
    description.textContent = item.description;
    card.append(description);
  }

  if (item.image_url) {
    try {
      const imageUrl = new URL(item.image_url);
      if (imageUrl.protocol === 'https:' || imageUrl.protocol === 'http:') {
        const image = document.createElement('img');
        image.src = imageUrl.href;
        image.alt = item.title || 'समाचार चित्र';
        image.loading = 'lazy';
        image.className = 'news-image';
        card.append(image);
      }
    } catch (error) {
      console.warn('समाचार चित्र URL अमान्य है।');
    }
  }

  const dateValue =
    item.source_published_at ||
    item.published_at ||
    item.created_at;

  const meta = document.createElement('p');
  meta.className = 'meta';
  meta.textContent =
    'स्रोत: ' + (item.source || 'समाचार स्रोत') +
    ' | तारीख: ' +
    (dateValue
      ? new Date(dateValue).toLocaleString('hi-IN')
      : 'उपलब्ध नहीं');

  card.append(meta);

  const linkUrl = item.source_url;

  if (linkUrl) {
    try {
      const url = new URL(linkUrl);
      if (url.protocol === 'https:' || url.protocol === 'http:') {
        const link = document.createElement('a');
        link.href = url.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'पूरी खबर पढ़ें';
        card.append(link);
      }
    } catch (error) {
      console.warn('समाचार लिंक अमान्य है।');
    }
  }

  if (item.flash_until && Date.parse(item.flash_until) > Date.now()) {
    const flash = document.createElement('span');
    flash.className = 'flash-label';
    flash.textContent = 'FLASH';
    card.prepend(flash);
  }

  return card;
}

function renderNews(items) {
  newsGrid.innerHTML = '';
  mainCards = [];
  archiveCards = [];

  let archiveHeading = document.getElementById('archiveHeading');
  let archiveGrid = document.getElementById('archiveGrid');
  let archiveEmpty = document.getElementById('archiveEmpty');

  if (!archiveHeading) {
    archiveHeading = document.createElement('h2');
    archiveHeading.id = 'archiveHeading';
    archiveHeading.textContent = 'पुराने समाचार (Archive)';
    archiveHeading.hidden = true;
    newsGrid.parentNode.append(archiveHeading);
  }

  if (!archiveGrid) {
    archiveGrid = document.createElement('div');
    archiveGrid.id = 'archiveGrid';
    archiveGrid.className = 'news-grid';
    archiveGrid.hidden = true;
    archiveHeading.after(archiveGrid);
  }

  if (!archiveEmpty) {
    archiveEmpty = document.createElement('p');
    archiveEmpty.id = 'archiveEmpty';
    archiveEmpty.className = 'empty-state';
    archiveEmpty.textContent = 'अभी Archive में कोई खबर उपलब्ध नहीं है।';
    archiveEmpty.hidden = true;
    archiveGrid.after(archiveEmpty);
  }

  items.forEach(item => {
    if (!item.title) return;

    const isOriginal = item.content_origin === 'original';
    const dateValue = item.source_published_at || item.published_at;

    const card = createNewsCard(item);

    if (isOriginal || isRecent(dateValue)) {
      newsGrid.append(card);
      mainCards.push(card);
    } else {
      archiveGrid.append(card);
      archiveCards.push(card);
    }
  });

  archiveHeading.hidden = archiveCards.length === 0;
  archiveGrid.hidden = archiveCards.length === 0;
  archiveEmpty.hidden = archiveCards.length !== 0;

  filterNews();
}

function filterNews() {
  const query = (searchInput?.value || '').trim().toLocaleLowerCase('hi');
  const category = categoryFilter?.value || 'all';

  let visibleMain = 0;
  let visibleArchive = 0;

  mainCards.forEach(card => {
    const matchesText = card.innerText.toLocaleLowerCase('hi').includes(query);
    const matchesCategory =
      category === 'all' || card.dataset.category === category;

    const show = matchesText && matchesCategory;
    card.hidden = !show;

    if (show) visibleMain++;
  });

  archiveCards.forEach(card => {
    const matchesText = card.innerText.toLocaleLowerCase('hi').includes(query);
    const matchesCategory =
      category === 'all' || card.dataset.category === category;

    const show = matchesText && matchesCategory;
    card.hidden = !show;

    if (show) visibleArchive++;
  });

  if (emptyState) {
    emptyState.hidden = visibleMain !== 0;
    emptyState.textContent = 'मुख्य समाचार में कोई परिणाम नहीं मिला।';
  }

  const archiveEmpty = document.getElementById('archiveEmpty');
  if (archiveEmpty) {
    archiveEmpty.hidden = archiveCards.length === 0 || visibleArchive !== 0;
    archiveEmpty.textContent = 'Archive में कोई परिणाम नहीं मिला।';
  }
}

async function loadPublishedNews() {
  try {
    const { data, error } = await db
      .from('articles')
      .select(
        'id,title,description,source,source_url,image_url,category,content_origin,published_at,source_published_at,flash_until,created_at'
      )
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .limit(500);

    if (error) throw error;

    renderNews(Array.isArray(data) ? data : []);
  } catch (error) {
    console.error('समाचार लोड करने में समस्या:', error);

    newsGrid.innerHTML = '';

    if (emptyState) {
      emptyState.hidden = false;
      emptyState.textContent =
        'समाचार लोड नहीं हो सके। कृपया कुछ समय बाद पुनः प्रयास करें।';
    }
  }
}

searchInput?.addEventListener('input', filterNews);
categoryFilter?.addEventListener('change', filterNews);

const year = document.getElementById('year');
if (year) {
  year.textContent = new Date().getFullYear();
}

loadPublishedNews();

