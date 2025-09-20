// ===== MAIN JAVASCRIPT FILE =====
// Core functionality for the TechVoid blog

class TechVoidBlog {
    constructor() {
        this.articles = [];
        this.filteredArticles = [];
        this.displayedArticles = [];
        this.currentFilter = 'all';
        this.isBookmarksView = false;
        this.articlesPerBatch = 6;
        this.currentBatch = 0;
        this.isLoading = false;
        this.hasMoreArticles = true;
        this.init();
        this.bindEvents();
        this.setupLazyLoading();
        this.setupReadTimeCalculation();
        this.setupBackToTop();
        this.setupThemeToggle();
        this.setupMobileMenu();
        this.setupSearch();
        this.setupSmoothScroll();
        this.setupInfiniteScroll();
        this.loadArticles();
    }

    init() {
        // Set initial theme based on user preference or system
        this.setInitialTheme();
        
        // Add focus-visible polyfill class
        document.body.classList.add('js-focus-visible');
        
        // Initialize components after DOM is ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                this.setupComponents();
            });
        } else {
            this.setupComponents();
        }
    }

    setupComponents() {
        // Initialize article filtering
        this.setupArticleFiltering();
        
        // Initialize share buttons if on article page
        if (document.querySelector('.share-buttons')) {
            this.setupShareButtons();
        }
        
        // Add loading animations
        this.addLoadingAnimations();
    }

    bindEvents() {
        // Window events
        window.addEventListener('scroll', this.throttle(this.handleScroll.bind(this), 16));
        window.addEventListener('resize', this.debounce(this.handleResize.bind(this), 250));
        
        // Keyboard navigation
        document.addEventListener('keydown', this.handleKeyboardNav.bind(this));
    }

    // ===== THEME TOGGLE FUNCTIONALITY =====
    setInitialTheme() {
        const savedTheme = localStorage.getItem('techvoid-theme');
        const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        
        if (savedTheme) {
            document.body.className = savedTheme;
        } else if (systemPrefersDark) {
            document.body.className = 'dark-theme';
        } else {
            document.body.className = 'light-theme';
        }
    }

    setupThemeToggle() {
        const themeToggle = document.querySelector('.theme-toggle');
        if (!themeToggle) return;

        themeToggle.addEventListener('click', () => {
            const currentTheme = document.body.className;
            const newTheme = currentTheme === 'dark-theme' ? 'light-theme' : 'dark-theme';
            
            document.body.className = newTheme;
            localStorage.setItem('techvoid-theme', newTheme);
            
            // Animate the toggle
            themeToggle.style.transform = 'scale(0.8)';
            setTimeout(() => {
                themeToggle.style.transform = 'scale(1)';
            }, 150);
        });

        // Listen for system theme changes
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
            if (!localStorage.getItem('techvoid-theme')) {
                document.body.className = e.matches ? 'dark-theme' : 'light-theme';
            }
        });
    }

    // ===== MOBILE MENU FUNCTIONALITY =====
    setupMobileMenu() {
        const hamburger = document.querySelector('.hamburger');
        const mobileMenu = document.querySelector('.mobile-menu');
        
        if (!hamburger || !mobileMenu) return;

        hamburger.addEventListener('click', () => {
            const isActive = hamburger.classList.contains('active');
            
            if (isActive) {
                this.closeMobileMenu(hamburger, mobileMenu);
            } else {
                this.openMobileMenu(hamburger, mobileMenu);
            }
        });

        // Close menu when clicking on mobile links
        const mobileLinks = document.querySelectorAll('.mobile-category-link');
        mobileLinks.forEach(link => {
            link.addEventListener('click', () => {
                this.closeMobileMenu(hamburger, mobileMenu);
            });
        });

        // Close menu when clicking outside
        document.addEventListener('click', (e) => {
            if (!hamburger.contains(e.target) && !mobileMenu.contains(e.target)) {
                this.closeMobileMenu(hamburger, mobileMenu);
            }
        });
    }

    openMobileMenu(hamburger, mobileMenu) {
        hamburger.classList.add('active');
        mobileMenu.classList.add('active');
        document.body.style.overflow = 'hidden';
        
        // Focus first menu item for accessibility
        const firstLink = mobileMenu.querySelector('.mobile-category-link');
        if (firstLink) firstLink.focus();
    }

    closeMobileMenu(hamburger, mobileMenu) {
        hamburger.classList.remove('active');
        mobileMenu.classList.remove('active');
        document.body.style.overflow = '';
    }

    // ===== SMOOTH SCROLL FUNCTIONALITY =====
    setupSmoothScroll() {
        // Smooth scroll for anchor links
        const anchorLinks = document.querySelectorAll('a[href^="#"]');
        
        anchorLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                const href = link.getAttribute('href');
                if (href === '#') return;
                
                const target = document.querySelector(href);
                if (target) {
                    e.preventDefault();
                    const navHeight = document.querySelector('.nav-container').offsetHeight;
                    const targetPosition = target.offsetTop - navHeight - 20;
                    
                    window.scrollTo({
                        top: targetPosition,
                        behavior: 'smooth'
                    });
                }
            });
        });
    }

    // ===== BACK TO TOP BUTTON =====
    setupBackToTop() {
        const backToTop = document.querySelector('.back-to-top');
        if (!backToTop) return;

        backToTop.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }

    // ===== SCROLL HANDLING =====
    handleScroll() {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        
        // Show/hide back to top button
        this.toggleBackToTop(scrollTop);
        
        // Update navigation background opacity
        this.updateNavBackground(scrollTop);
        
        // Check for infinite scroll trigger
        this.checkInfiniteScrollTrigger();
    }

    checkInfiniteScrollTrigger() {
        if (this.isLoading || !this.hasMoreArticles) return;
        
        const scrollHeight = document.documentElement.scrollHeight;
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const clientHeight = window.innerHeight;
        
        // Trigger load more when user is 200px from bottom
        if (scrollTop + clientHeight >= scrollHeight - 200) {
            this.loadMoreArticles();
        }
    }

    toggleBackToTop(scrollTop) {
        const backToTop = document.querySelector('.back-to-top');
        if (!backToTop) return;

        if (scrollTop > 500) {
            backToTop.classList.add('visible');
        } else {
            backToTop.classList.remove('visible');
        }
    }

    updateNavBackground(scrollTop) {
        const nav = document.querySelector('.nav-container');
        if (!nav) return;

        const opacity = Math.min(scrollTop / 100, 0.95);
        const currentTheme = document.body.className;
        const bgColor = currentTheme === 'dark-theme' ? '13, 17, 23' : '255, 255, 255';
        
        nav.style.background = `rgba(${bgColor}, ${opacity})`;
    }

    // ===== LAZY LOADING =====
    setupLazyLoading() {
        if ('IntersectionObserver' in window) {
            this.lazyImageObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const img = entry.target;
                        this.loadImage(img);
                        this.lazyImageObserver.unobserve(img);
                    }
                });
            }, {
                rootMargin: '50px 0px'
            });

            document.querySelectorAll('.lazy-load').forEach(img => {
                this.lazyImageObserver.observe(img);
            });
        } else {
            // Fallback for browsers without IntersectionObserver
            document.querySelectorAll('.lazy-load').forEach(img => {
                this.loadImage(img);
            });
        }
    }

    loadImage(img) {
        if (img.src && img.src !== img.dataset.src) return;
        
        const src = img.getAttribute('src');
        if (src) {
            img.onload = () => {
                img.classList.add('loaded');
            };
            img.onerror = () => {
                img.classList.add('error');
                // Set fallback image
                img.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjI1MCIgdmlld0JveD0iMCAwIDQwMCAyNTAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI0MDAiIGhlaWdodD0iMjUwIiBmaWxsPSIjMTYxQjIyIi8+CjxwYXRoIGQ9Im0xMjUgMTI1IDUwLTUwaDEwMGwtNTAgNTAtNTAtNTB6IiBmaWxsPSIjMzAzNjNEIi8+CjwvRz4KPC9zdmc+';
            };
            
            // Trigger load
            if (!img.classList.contains('loaded')) {
                img.src = src;
            }
        }
    }

    // ===== READ TIME CALCULATION =====
    setupReadTimeCalculation() {
        const readTimeElements = document.querySelectorAll('#estimated-read-time, .read-time');
        
        readTimeElements.forEach(element => {
            const content = this.getReadableContent();
            const readTime = this.calculateReadTime(content);
            element.textContent = `${readTime} min read`;
        });
    }

    getReadableContent() {
        // Get all readable text content from the page
        const contentSelectors = [
            '.article-content',
            '.hero-description',
            '.card-excerpt',
            'p',
            'h1', 'h2', 'h3', 'h4', 'h5', 'h6'
        ];
        
        let content = '';
        contentSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(el => {
                content += el.textContent + ' ';
            });
        });
        
        return content;
    }

    calculateReadTime(text) {
        const wordsPerMinute = 200; // Average reading speed
        const words = text.trim().split(/\s+/).length;
        const readTime = Math.ceil(words / wordsPerMinute);
        return readTime || 1; // Minimum 1 minute
    }

    // ===== ARTICLE FILTERING =====
    setupArticleFiltering() {
        const filterButtons = document.querySelectorAll('.filter-btn');
        const articles = document.querySelectorAll('.article-card');
        
        if (!filterButtons.length || !articles.length) return;

        filterButtons.forEach(button => {
            button.addEventListener('click', () => {
                const category = button.dataset.category;
                
                // Update active button
                filterButtons.forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');
                
                // Filter articles
                this.filterArticles(articles, category);
            });
        });
    }

    filterArticles(articles, category) {
        articles.forEach(article => {
            const articleCategory = article.dataset.category;
            const shouldShow = category === 'all' || articleCategory === category;
            
            if (shouldShow) {
                article.style.display = 'flex';
                article.classList.add('fade-in');
            } else {
                article.style.display = 'none';
                article.classList.remove('fade-in');
            }
        });
    }

    // ===== SEARCH FUNCTIONALITY =====
    setupSearch() {
        const searchBtn = document.querySelector('.search-btn');
        if (!searchBtn) return;

        searchBtn.addEventListener('click', () => {
            this.toggleSearch();
        });

        // Create search overlay if it doesn't exist
        this.createSearchOverlay();
    }

    createSearchOverlay() {
        if (document.querySelector('.search-overlay')) return;

        const overlay = document.createElement('div');
        overlay.className = 'search-overlay';
        overlay.innerHTML = `
            <div class="search-container">
                <input type="text" class="search-input" placeholder="Search articles..." autocomplete="off">
                <div class="search-results"></div>
            </div>
        `;

        document.body.appendChild(overlay);

        // Bind search events
        const searchInput = overlay.querySelector('.search-input');
        const searchResults = overlay.querySelector('.search-results');

        searchInput.addEventListener('input', this.debounce((e) => {
            this.performSearch(e.target.value, searchResults);
        }, 300));

        // Close search on escape or click outside
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                this.toggleSearch();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && overlay.classList.contains('active')) {
                this.toggleSearch();
            }
        });
    }

    toggleSearch() {
        const overlay = document.querySelector('.search-overlay');
        const searchInput = overlay.querySelector('.search-input');
        
        if (overlay.classList.contains('active')) {
            overlay.classList.remove('active');
            document.body.style.overflow = '';
        } else {
            overlay.classList.add('active');
            document.body.style.overflow = 'hidden';
            setTimeout(() => searchInput.focus(), 300);
        }
    }

    performSearch(query, resultsContainer) {
        if (query.length < 2) {
            resultsContainer.innerHTML = '';
            return;
        }

        // Simple search implementation (you can enhance this)
        const articles = document.querySelectorAll('.article-card');
        const results = [];

        articles.forEach(article => {
            const title = article.querySelector('.card-title').textContent.toLowerCase();
            const excerpt = article.querySelector('.card-excerpt').textContent.toLowerCase();
            const searchQuery = query.toLowerCase();

            if (title.includes(searchQuery) || excerpt.includes(searchQuery)) {
                results.push({
                    title: article.querySelector('.card-title').textContent,
                    excerpt: article.querySelector('.card-excerpt').textContent,
                    link: article.querySelector('.card-title a').href
                });
            }
        });

        this.displaySearchResults(results, resultsContainer);
    }

    displaySearchResults(results, container) {
        if (results.length === 0) {
            container.innerHTML = '<div class="search-result-item">No articles found.</div>';
            return;
        }

        const resultsHtml = results.map(result => `
            <div class="search-result-item" onclick="window.location.href='${result.link}'">
                <div class="search-result-title">${result.title}</div>
                <div class="search-result-excerpt">${result.excerpt.substring(0, 150)}...</div>
            </div>
        `).join('');

        container.innerHTML = resultsHtml;
    }

    // ===== SHARE BUTTONS =====
    setupShareButtons() {
        const shareButtons = document.querySelectorAll('[data-share]');
        
        shareButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                const platform = button.dataset.share;
                this.shareArticle(platform);
            });
        });
    }

    shareArticle(platform) {
        const url = window.location.href;
        const title = document.title;
        
        let shareUrl = '';
        
        switch (platform) {
            case 'twitter':
                shareUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`;
                break;
            case 'linkedin':
                shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
                break;
            case 'copy':
                this.copyToClipboard(url);
                return;
        }
        
        if (shareUrl) {
            window.open(shareUrl, '_blank', 'width=600,height=400');
        }
    }

    copyToClipboard(text) {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text).then(() => {
                this.showToast('Link copied to clipboard!', 'success');
            });
        } else {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = text;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            this.showToast('Link copied to clipboard!', 'success');
        }
    }

    // ===== TOAST NOTIFICATIONS =====
    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        document.body.appendChild(toast);
        
        setTimeout(() => toast.classList.add('show'), 100);
        
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => document.body.removeChild(toast), 300);
        }, 3000);
    }

    // ===== KEYBOARD NAVIGATION =====
    handleKeyboardNav(e) {
        // Keyboard shortcuts
        if (e.ctrlKey || e.metaKey) {
            switch (e.key) {
                case 'k':
                    e.preventDefault();
                    this.toggleSearch();
                    break;
                case '/':
                    e.preventDefault();
                    this.toggleSearch();
                    break;
            }
        }
        
        // Tab navigation improvements
        if (e.key === 'Tab') {
            document.body.classList.add('keyboard-nav');
        }
    }

    // ===== LOADING ANIMATIONS =====
    addLoadingAnimations() {
        const animatedElements = document.querySelectorAll('.article-card, .hero-content, .section-header');
        
        if ('IntersectionObserver' in window) {
            const animationObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('fade-in');
                        animationObserver.unobserve(entry.target);
                    }
                });
            }, {
                threshold: 0.1
            });

            animatedElements.forEach(el => {
                animationObserver.observe(el);
            });
        } else {
            // Fallback - just add the class immediately
            animatedElements.forEach(el => {
                el.classList.add('fade-in');
            });
        }
    }

    // ===== RESIZE HANDLING =====
    handleResize() {
        // Close mobile menu on resize to desktop
        if (window.innerWidth > 767) {
            const hamburger = document.querySelector('.hamburger');
            const mobileMenu = document.querySelector('.mobile-menu');
            
            if (hamburger && mobileMenu) {
                this.closeMobileMenu(hamburger, mobileMenu);
            }
        }
    }

    
    // ===== INFINITE SCROLL SETUP =====
    setupInfiniteScroll() {
        // Create load more button
        this.createLoadMoreButton();
        
        // Setup intersection observer for infinite scroll
        if ('IntersectionObserver' in window) {
            this.infiniteScrollObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting && !this.isLoading && this.hasMoreArticles) {
                        this.loadMoreArticles();
                    }
                });
            }, {
                rootMargin: '100px 0px'
            });
        }
    }

    createLoadMoreButton() {
        const articlesSection = document.querySelector('.articles-section');
        if (!articlesSection) return;

        const loadMoreContainer = document.createElement('div');
        loadMoreContainer.className = 'load-more-container';
        loadMoreContainer.innerHTML = `
            <button class="load-more-btn btn btn-primary" id="loadMoreBtn">
                <span class="load-more-text">Load More Articles</span>
                <div class="loading-spinner" style="display: none;">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" opacity="0.3"/>
                        <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" stroke-width="2"/>
                    </svg>
                </div>
            </button>
            <div class="scroll-indicator" id="scrollIndicator" style="display: none;">
                <div class="scroll-indicator-content">
                    <div class="loading-dots">
                        <span></span><span></span><span></span>
                    </div>
                    <p>Loading more articles...</p>
                </div>
            </div>
        `;

        articlesSection.appendChild(loadMoreContainer);

        // Add click event for load more button
        const loadMoreBtn = document.getElementById('loadMoreBtn');
        loadMoreBtn.addEventListener('click', () => {
            this.loadMoreArticles();
        });
    }

    // ===== ARTICLES LOADING FROM JSON =====
    async loadArticles() {
        try {
            const response = await fetch('articles.json');
            const articles = await response.json();
            this.articles = articles;
            this.filteredArticles = [...articles];
            this.displayedArticles = [];
            this.currentBatch = 0;
            this.hasMoreArticles = true;
            
            // Load first batch
            this.loadMoreArticles();
            this.setupDynamicFiltering();
            this.setupBookmarkSystem();
        } catch (error) {
            console.error('Failed to load articles:', error);
            // Fallback to existing hardcoded articles if JSON fails
        }
    }

    // ===== LOAD MORE ARTICLES FUNCTIONALITY =====
    loadMoreArticles() {
        if (this.isLoading || !this.hasMoreArticles) return;

        this.isLoading = true;
        this.showLoadingState();

        // Simulate network delay for better UX
        setTimeout(() => {
            const startIndex = this.currentBatch * this.articlesPerBatch;
            const endIndex = startIndex + this.articlesPerBatch;
            const articlesToLoad = this.isBookmarksView 
                ? this.getBookmarkedArticles().slice(startIndex, endIndex)
                : this.filteredArticles.slice(startIndex, endIndex);

            if (articlesToLoad.length === 0) {
                this.hasMoreArticles = false;
                this.hideLoadMoreButton();
                this.hideLoadingState();
                this.isLoading = false;
                return;
            }

            // Add new articles to displayed articles
            this.displayedArticles.push(...articlesToLoad);
            
            // Create and append new article cards with animation
            this.appendNewArticles(articlesToLoad);
            
            this.currentBatch++;
            
            // Check if there are more articles
            const totalArticles = this.isBookmarksView 
                ? this.getBookmarkedArticles().length 
                : this.filteredArticles.length;
            
            if (this.displayedArticles.length >= totalArticles) {
                this.hasMoreArticles = false;
                this.hideLoadMoreButton();
            }

            this.hideLoadingState();
            this.isLoading = false;

            // Setup infinite scroll observer for new articles
            this.setupInfiniteScrollForNewArticles();
            
        }, 800); // Add slight delay for better UX
    }

    appendNewArticles(articles) {
        const articlesGrid = document.querySelector('.articles-grid');
        if (!articlesGrid) return;

        articles.forEach((article, index) => {
            const articleCard = this.createArticleCard(article);
            
            // Add initial animation classes
            articleCard.style.opacity = '0';
            articleCard.style.transform = 'translateY(30px)';
            articleCard.classList.add('article-card-new');
            
            articlesGrid.appendChild(articleCard);
            
            // Trigger entrance animation with staggered delay
            setTimeout(() => {
                articleCard.style.transition = 'all 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
                articleCard.style.opacity = '1';
                articleCard.style.transform = 'translateY(0)';
                articleCard.classList.add('article-card-loaded');
                
                // Add subtle pop animation
                setTimeout(() => {
                    articleCard.style.transform = 'translateY(-2px)';
                    setTimeout(() => {
                        articleCard.style.transform = 'translateY(0)';
                        articleCard.classList.remove('article-card-new');
                    }, 200);
                }, 100);
                
            }, index * 100); // Stagger animation
        });

        // Re-setup lazy loading for new images
        this.setupLazyLoadingForNewImages();
    }

    setupInfiniteScrollForNewArticles() {
        if (!this.infiniteScrollObserver) return;
        
        // Observe the last few articles for infinite scroll trigger
        const allArticles = document.querySelectorAll('.article-card');
        const lastArticles = Array.from(allArticles).slice(-2); // Last 2 articles
        
        lastArticles.forEach(article => {
            this.infiniteScrollObserver.observe(article);
        });
    }

    showLoadingState() {
        const loadMoreBtn = document.getElementById('loadMoreBtn');
        const scrollIndicator = document.getElementById('scrollIndicator');
        
        if (loadMoreBtn) {
            const spinner = loadMoreBtn.querySelector('.loading-spinner');
            const text = loadMoreBtn.querySelector('.load-more-text');
            
            spinner.style.display = 'block';
            text.style.display = 'none';
            loadMoreBtn.disabled = true;
            loadMoreBtn.classList.add('loading');
        }
        
        if (scrollIndicator) {
            scrollIndicator.style.display = 'block';
        }
    }

    hideLoadingState() {
        const loadMoreBtn = document.getElementById('loadMoreBtn');
        const scrollIndicator = document.getElementById('scrollIndicator');
        
        if (loadMoreBtn) {
            const spinner = loadMoreBtn.querySelector('.loading-spinner');
            const text = loadMoreBtn.querySelector('.load-more-text');
            
            spinner.style.display = 'none';
            text.style.display = 'block';
            loadMoreBtn.disabled = false;
            loadMoreBtn.classList.remove('loading');
        }
        
        if (scrollIndicator) {
            scrollIndicator.style.display = 'none';
        }
    }

    hideLoadMoreButton() {
        const loadMoreContainer = document.querySelector('.load-more-container');
        if (loadMoreContainer) {
            loadMoreContainer.style.display = 'none';
        }
    }

    // ===== RENDER ARTICLES DYNAMICALLY =====
    renderArticles() {
        const articlesGrid = document.querySelector('.articles-grid');
        if (!articlesGrid) return;

        // Clear existing articles
        articlesGrid.innerHTML = '';
        
        // Reset infinite scroll state
        this.displayedArticles = [];
        this.currentBatch = 0;
        this.hasMoreArticles = true;
        this.isLoading = false;
        
        // Show load more button again
        const loadMoreContainer = document.querySelector('.load-more-container');
        if (loadMoreContainer) {
            loadMoreContainer.style.display = 'block';
        }

        const articlesToRender = this.isBookmarksView ? this.getBookmarkedArticles() : this.filteredArticles;
        
        if (articlesToRender.length === 0) {
            articlesGrid.innerHTML = this.isBookmarksView 
                ? '<div class="no-articles">No bookmarked articles yet. Start exploring and bookmark your favorites!</div>'
                : '<div class="no-articles">No articles found matching your search.</div>';
            this.hideLoadMoreButton();
            return;
        }

        // Load first batch
        this.loadMoreArticles();
    }

    // ===== CREATE ARTICLE CARD =====
    createArticleCard(article) {
        const isBookmarked = this.isArticleBookmarked(article.file);
        
        const card = document.createElement('article');
        card.className = 'article-card fade-in';
        card.setAttribute('data-category', article.category);
        card.innerHTML = `
            <div class="card-image-container">
                <img src="${article.image}" 
                     alt="${article.title}" 
                     class="card-image lazy-load" 
                     loading="lazy">
                <div class="card-overlay">
                    <span class="category-tag ${article.category}">${this.getCategoryDisplayName(article.category)}</span>
                    <button class="bookmark-star ${isBookmarked ? 'bookmarked' : ''}" data-article="${article.file}" aria-label="Bookmark article">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="${isBookmarked ? 'currentColor' : 'none'}">
                            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" stroke="currentColor" stroke-width="2"/>
                        </svg>
                    </button>
                </div>
            </div>
            <div class="card-content">
                <h3 class="card-title">
                    <a href="${article.file}">${article.title}</a>
                </h3>
                <p class="card-excerpt">${article.excerpt}</p>
                <div class="card-meta">
                    <span class="read-time">${article.readTime}</span>
                    <span class="publish-date">${this.formatDate(article.date)}</span>
                </div>
                <div class="card-tags">
                    ${article.tags.map(tag => `<span class="article-tag" data-tag="${tag.toLowerCase()}">${tag}</span>`).join('')}
                </div>
            </div>
        `;

        return card;
    }

    // ===== BOOKMARK SYSTEM =====
    setupBookmarkSystem() {
        // Add bookmark toggle to header
        this.addBookmarkToggle();
        
        // Handle bookmark star clicks
        document.addEventListener('click', (e) => {
            if (e.target.closest('.bookmark-star')) {
                e.preventDefault();
                const button = e.target.closest('.bookmark-star');
                const articleFile = button.dataset.article;
                this.toggleBookmark(articleFile, button);
            }
        });
    }

    addBookmarkToggle() {
        const navActions = document.querySelector('.nav-actions');
        if (!navActions || document.querySelector('.bookmarks-toggle')) return;

        const bookmarksToggle = document.createElement('button');
        bookmarksToggle.className = 'bookmarks-toggle';
        bookmarksToggle.setAttribute('aria-label', 'Toggle bookmarks view');
        bookmarksToggle.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" stroke="currentColor" stroke-width="2"/>
            </svg>
        `;

        bookmarksToggle.addEventListener('click', () => {
            this.toggleBookmarksView();
        });

        // Insert before search button
        const searchBtn = navActions.querySelector('.search-btn');
        navActions.insertBefore(bookmarksToggle, searchBtn);
    }

    toggleBookmarksView() {
        this.isBookmarksView = !this.isBookmarksView;
        const toggle = document.querySelector('.bookmarks-toggle');
        
        if (this.isBookmarksView) {
            toggle.classList.add('active');
            this.updateSectionTitle('📚 Your Bookmarks');
        } else {
            toggle.classList.remove('active');
            this.updateSectionTitle('> Latest Articles');
        }
        
        this.renderArticles();
    }

    updateSectionTitle(title) {
        const sectionTitle = document.querySelector('.section-title');
        if (sectionTitle) {
            sectionTitle.innerHTML = title;
        }
    }

    toggleBookmark(articleFile, button) {
        const article = this.articles.find(a => a.file === articleFile);
        if (!article) return;

        const isCurrentlyBookmarked = this.isArticleBookmarked(articleFile);
        
        if (isCurrentlyBookmarked) {
            this.removeBookmark(articleFile);
            button.classList.remove('bookmarked');
            button.querySelector('svg path').setAttribute('fill', 'none');
            this.showToast('Removed from bookmarks', 'info');
        } else {
            this.addBookmark(article);
            button.classList.add('bookmarked');
            button.querySelector('svg path').setAttribute('fill', 'currentColor');
            this.showToast('Added to bookmarks!', 'success');
        }
    }

    addBookmark(article) {
        const bookmarks = this.getBookmarks();
        const bookmarkData = {
            ...article,
            bookmarkedAt: new Date().toISOString()
        };
        bookmarks[article.file] = bookmarkData;
        localStorage.setItem('techvoid-bookmarks', JSON.stringify(bookmarks));
    }

    removeBookmark(articleFile) {
        const bookmarks = this.getBookmarks();
        delete bookmarks[articleFile];
        localStorage.setItem('techvoid-bookmarks', JSON.stringify(bookmarks));
    }

    isArticleBookmarked(articleFile) {
        const bookmarks = this.getBookmarks();
        return !!bookmarks[articleFile];
    }

    getBookmarks() {
        const bookmarksData = localStorage.getItem('techvoid-bookmarks');
        return bookmarksData ? JSON.parse(bookmarksData) : {};
    }

    getBookmarkedArticles() {
        const bookmarks = this.getBookmarks();
        return Object.values(bookmarks).sort((a, b) => 
            new Date(b.bookmarkedAt) - new Date(a.bookmarkedAt)
        );
    }

    // ===== ENHANCED SEARCH & FILTERING =====
    setupDynamicFiltering() {
        // Filter buttons
        const filterButtons = document.querySelectorAll('.filter-btn');
        filterButtons.forEach(button => {
            button.addEventListener('click', () => {
                if (this.isBookmarksView) return; // Don't filter in bookmarks view
                
                const category = button.dataset.category;
                this.setActiveFilter(button, category);
                this.filterArticlesByCategory(category);
            });
        });

        // Tag clicks - delegate event handling for dynamically loaded articles
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('article-tag')) {
                const tag = e.target.dataset.tag;
                if (tag) {
                    this.filterArticlesByTag(tag);
                }
            }
        });
    }

    setActiveFilter(activeButton, category) {
        const filterButtons = document.querySelectorAll('.filter-btn');
        filterButtons.forEach(btn => btn.classList.remove('active'));
        activeButton.classList.add('active');
        this.currentFilter = category;
    }

    filterArticlesByCategory(category) {
        if (category === 'all') {
            this.filteredArticles = [...this.articles];
        } else {
            this.filteredArticles = this.articles.filter(article => 
                article.category === category
            );
        }
        
        // Reset and re-render with new filter
        this.renderArticles();
    }

    filterArticlesByTag(tag) {
        this.filteredArticles = this.articles.filter(article => 
            article.tags.some(articleTag => 
                articleTag.toLowerCase().includes(tag.toLowerCase())
            )
        );
        
        // Reset filter buttons
        const filterButtons = document.querySelectorAll('.filter-btn');
        filterButtons.forEach(btn => btn.classList.remove('active'));
        
        // Update section title to show tag filter
        this.updateSectionTitle(`Articles tagged: ${tag}`);
        
        // Reset and re-render with new filter
        this.renderArticles();
    }

    setActiveFilter(activeButton, category) {
        document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
        activeButton.classList.add('active');
        this.currentFilter = category;
    }

    filterArticlesByCategory(category) {
        if (category === 'all') {
            this.filteredArticles = [...this.articles];
        } else {
            this.filteredArticles = this.articles.filter(article => article.category === category);
        }
        this.renderArticles();
    }

    filterArticlesByTag(tag) {
        // Switch to all articles view if in bookmarks
        if (this.isBookmarksView) {
            this.toggleBookmarksView();
        }

        this.filteredArticles = this.articles.filter(article => 
            article.tags.some(articleTag => articleTag.toLowerCase().includes(tag))
        );
        
        // Update filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
        
        this.renderArticles();
        this.showToast(`Filtered by: ${tag}`, 'info');
    }

    // ===== ENHANCED SEARCH =====
    performSearch(query, resultsContainer) {
        if (query.length < 2) {
            resultsContainer.innerHTML = '';
            return;
        }

        const searchQuery = query.toLowerCase();
        const results = [];

        this.articles.forEach(article => {
            const titleMatch = article.title.toLowerCase().includes(searchQuery);
            const excerptMatch = article.excerpt.toLowerCase().includes(searchQuery);
            const tagMatch = article.tags.some(tag => tag.toLowerCase().includes(searchQuery));

            if (titleMatch || excerptMatch || tagMatch) {
                results.push({
                    ...article,
                    matchType: titleMatch ? 'title' : (tagMatch ? 'tag' : 'content')
                });
            }
        });

        this.displaySearchResults(results, resultsContainer);
    }

    displaySearchResults(results, container) {
        if (results.length === 0) {
            container.innerHTML = '<div class="search-result-item">No articles found.</div>';
            return;
        }

        const resultsHtml = results.map(result => `
            <div class="search-result-item" onclick="window.location.href='${result.file}'">
                <div class="search-result-title">${result.title}</div>
                <div class="search-result-excerpt">${result.excerpt.substring(0, 150)}...</div>
                <div class="search-result-meta">
                    <span class="search-result-category">${this.getCategoryDisplayName(result.category)}</span>
                    <span class="search-result-date">${this.formatDate(result.date)}</span>
                </div>
            </div>
        `).join('');

        container.innerHTML = resultsHtml;
    }

    // ===== UTILITY FUNCTIONS =====
    getCategoryDisplayName(category) {
        const categoryMap = {
            'ai-ml': 'AI/ML',
            'web-dev': 'Web Dev',
            'blockchain': 'Blockchain',
            'devops': 'DevOps',
            'security': 'Security'
        };
        return categoryMap[category] || category;
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        });
    }

    setupLazyLoadingForNewImages() {
        if ('IntersectionObserver' in window && this.lazyImageObserver) {
            document.querySelectorAll('.lazy-load:not(.loaded)').forEach(img => {
                this.lazyImageObserver.observe(img);
            });
        } else {
            document.querySelectorAll('.lazy-load:not(.loaded)').forEach(img => {
                this.loadImage(img);
            });
        }
    }

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        document.body.appendChild(toast);
        
        setTimeout(() => toast.classList.add('show'), 100);
        
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                if (document.body.contains(toast)) {
                    document.body.removeChild(toast);
                }
            }, 300);
        }, 3000);
    }

    // ===== ARTICLE FILTERING (UPDATED) =====
    setupArticleFiltering() {
        // This method is called by setupComponents but now we handle filtering in setupDynamicFiltering
        // Keep for compatibility but delegate to new system
        return;
    }

    // ===== UTILITY FUNCTIONS =====
    throttle(func, delay) {
        let timeoutId;
        let lastExecTime = 0;
        
        return function (...args) {
            const currentTime = Date.now();
            
            if (currentTime - lastExecTime > delay) {
                func.apply(this, args);
                lastExecTime = currentTime;
            } else {
                clearTimeout(timeoutId);
                timeoutId = setTimeout(() => {
                    func.apply(this, args);
                    lastExecTime = Date.now();
                }, delay - (currentTime - lastExecTime));
            }
        };
    }

    debounce(func, delay) {
        let timeoutId;
        
        return function (...args) {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => func.apply(this, args), delay);
        };
    }
}

// Initialize the blog when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new TechVoidBlog();
    });
} else {
    new TechVoidBlog();
}