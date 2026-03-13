/**
 * Daily Journal App
 * Features: Dark/Light Mode, Search, Grid, Modal, Toast
 */

// Theme Management
const ThemeManager = {
    init() {
        this.themeToggle = document.getElementById('theme-toggle');
        this.html = document.documentElement;
        this.loadTheme();
        this.bindEvents();
    },

    loadTheme() {
        const saved = localStorage.getItem('theme') || 'dark';
        this.html.setAttribute('data-theme', saved);
        this.updateIcon(saved);
    },

    toggle() {
        const current = this.html.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        this.html.setAttribute('data-theme', next);
        localStorage.setItem('theme', next);
        this.updateIcon(next);
    },

    updateIcon(theme) {
        const icon = this.themeToggle.querySelector('i');
        icon.className = theme === 'dark' ? 'fas fa-moon' : 'fas fa-sun';
    },

    bindEvents() {
        this.themeToggle.addEventListener('click', () => this.toggle());
    }
};

// Toast Notifications
const ToastManager = {
    container: document.getElementById('toast-container'),
    
    show(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        this.container.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 3000);
    }
};

// Data Manager
const DataManager = {
    currentData: {},
    currentCategory: 'all',
    searchQuery: '',

    async load() {
        try {
            const response = await fetch('data/articles.json');
            if (!response.ok) throw new Error('Failed to load');
            this.currentData = await response.json();
            this.render();
            this.updateTimestamp();
        } catch (error) {
            console.error('Error loading data:', error);
            ToastManager.show('Fehler beim Laden der Daten', 'error');
            this.renderEmpty();
        }
    },

    getFiltered() {
        let articles = [];
        
        if (this.currentCategory === 'all') {
            Object.values(this.currentData).forEach(cat => {
                articles = articles.concat(cat.articles || []);
            });
        } else {
            articles = this.currentData[this.currentCategory]?.articles || [];
        }

        if (this.searchQuery) {
            const query = this.searchQuery.toLowerCase();
            articles = articles.filter(a => 
                (a.title?.toLowerCase() || '').includes(query) ||
                (a.content?.toLowerCase() || '').includes(query) ||
                (a.source?.toLowerCase() || '').includes(query)
            );
        }

        return articles.sort((a, b) => 
            new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0)
        );
    },

    render() {
        const grid = document.getElementById('articles-grid');
        const articles = this.getFiltered();
        
        if (articles.length === 0) {
            this.renderEmpty();
            return;
        }
        
        grid.innerHTML = articles.map(article => this.createCard(article)).join('');
        
        // Bind click events
        grid.querySelectorAll('.article-card').forEach(card => {
            card.addEventListener('click', () => {
                ModalManager.show(card.dataset.id);
            });
        });
    },

    createCard(article) {
        const categoryColors = {
            'ai-tech': '#58a6ff',
            'economy': '#238636',
            'geopolitics': '#e3b341',
            'trends': '#a371f7',
            'rumors': '#da3633'
        };

        const categoryNames = {
            'ai-tech': 'KI/Tech',
            'economy': 'Wirtschaft',
            'geopolitics': 'Geopolitik',
            'trends': 'Trends',
            'rumors': 'Gerüchte'
        };

        const color = categoryColors[article.category] || '#58a6ff';
        const categoryName = categoryNames[article.category] || 'News';

        return `
            <div class="article-card" data-id="${article.id}">
                <div class="article-card-header">
                    <span class="article-category" style="color: ${color}">
                        <i class="fas fa-circle" style="font-size: 8px; margin-right: 4px;"></i>
                        ${categoryName}
                    </span>
                    <span class="article-date">${this.formatDate(article.publishedAt)}</span>
                </div>
                <h3>${this.escapeHtml(article.title)}</h3>
                <p>${this.escapeHtml(article.excerpt || article.content?.substring(0, 200) || '')}</p>
                <div class="article-source">
                    <i class="fas fa-source"></i> ${this.escapeHtml(article.source || 'Unbekannt')}
                </div>
            </div>
        `;
    },

    renderEmpty() {
        const grid = document.getElementById('articles-grid');
        grid.innerHTML = `
            <div class="loading" style="color: var(--text-muted)">
                <i class="fas fa-inbox" style="font-size: 3rem; margin-bottom: 1rem; display: block;"></i>
                Keine Artikel gefunden
            </div>
        `;
    },

    formatDate(dateString) {
        if (!dateString) return 'Unbekannt';
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString;
        return date.toLocaleDateString('de-DE', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        });
    },

    updateTimestamp() {
        const el = document.getElementById('last-updated');
        el.textContent = `Aktualisiert: ${new Date().toLocaleTimeString('de-DE')}`;
    },

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    filter(category) {
        this.currentCategory = category;
        this.render();
    },

    search(query) {
        this.searchQuery = query;
        this.render();
    }
};

// Modal Manager
const ModalManager = {
    modal: document.getElementById('article-modal'),
    title: document.getElementById('modal-title'),
    content: document.getElementById('article-content'),
    meta: document.getElementById('article-meta'),
    image: document.getElementById('article-image'),
    link: document.getElementById('article-link'),

    init() {
        document.getElementById('close-modal').addEventListener('click', () => this.hide());
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) this.hide();
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.hide();
        });
    },

    show(articleId) {
        const article = this.findArticle(articleId);
        if (!article) return;

        this.title.textContent = article.title;
        this.content.innerHTML = `<p>${this.escapeHtml(article.content || article.excerpt || 'Kein Inhalt verfügbar')}</p>`;
        
        const metaItems = [];
        if (article.source) metaItems.push(`<i class="fas fa-source"></i> ${this.escapeHtml(article.source)}`);
        if (article.publishedAt) metaItems.push(`<i class="fas fa-calendar"></i> ${new Date(article.publishedAt).toLocaleString('de-DE')}`);
        if (article.author) metaItems.push(`<i class="fas fa-user"></i> ${this.escapeHtml(article.author)}`);
        
        this.meta.innerHTML = metaItems.join('<span style="margin: 0 0.5rem;">|</span>');
        
        if (article.image) {
            this.image.src = article.image;
            this.image.style.display = 'block';
            this.image.onerror = () => { this.image.style.display = 'none'; };
        } else {
            this.image.style.display = 'none';
        }

        if (article.url) {
            this.link.href = article.url;
            this.link.style.display = 'inline-flex';
        } else {
            this.link.style.display = 'none';
        }
        
        this.modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    },

    hide() {
        this.modal.classList.remove('active');
        document.body.style.overflow = '';
    },

    findArticle(id) {
        for (const category in DataManager.currentData) {
            const found = DataManager.currentData[category]?.articles?.find(a => a.id === id);
            if (found) return found;
        }
        return null;
    },

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

// Navigation
const NavigationManager = {
    init() {
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
                DataManager.filter(e.currentTarget.dataset.category);
            });
        });
    }
};

// Search
const SearchManager = {
    init() {
        const input = document.getElementById('search-input');
        let timeout;
        
        input.addEventListener('input', (e) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => {
                DataManager.search(e.target.value);
            }, 300);
        });
    }
};

// Refresh
const RefreshManager = {
    init() {
        document.getElementById('refresh-btn').addEventListener('click', () => {
            ToastManager.show('Aktualisiere...', 'info');
            DataManager.load().then(() => {
                ToastManager.show('Erfolgreich aktualisiert!', 'success');
            });
        });

        // Auto-refresh every 30 minutes
        setInterval(() => {
            DataManager.load();
        }, 30 * 60 * 1000);
    }
};

// Init
document.addEventListener('DOMContentLoaded', () => {
    ThemeManager.init();
    ModalManager.init();
    NavigationManager.init();
    SearchManager.init();
    RefreshManager.init();
    
    // Load data
    DataManager.load();
    
    // Welcome toast
    setTimeout(() => {
        ToastManager.show('Daily Journal geladen', 'success');
    }, 1000);
});
