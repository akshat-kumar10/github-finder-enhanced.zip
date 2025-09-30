// Enhanced GitHub User Finder Application with Recommendations and Theme System
class GitHubUserFinder {
    constructor() {
        this.currentUser = null;
        this.currentRepos = [];
        this.searchTimeout = null;
        this.requestTimeout = 10000;
        this.debounceDelay = 300;
        this.searchHistoryData = this.loadSearchHistory();
        this.currentTheme = this.loadTheme();
        
        // Configuration
        this.config = {
            baseURL: "https://api.github.com",
            timeout: 10000,
            endpoints: {
                user: "/users/{username}",
                repos: "/users/{username}/repos",
                searchUsers: "/search/users"
            }
        };

        // Language colors mapping
        this.languageColors = {
            "JavaScript": "#f1e05a",
            "TypeScript": "#2b7489", 
            "Python": "#3572A5",
            "Java": "#b07219",
            "C++": "#f34b7d",
            "C": "#555555",
            "HTML": "#e34c26",
            "CSS": "#563d7c",
            "Go": "#00ADD8",
            "Rust": "#dea584",
            "PHP": "#4F5D95"
        };

        // Recommendation patterns
        this.recommendationPatterns = [
            "{username}123",
            "{username}_dev",
            "{username}99", 
            "the{username}",
            "{username}x",
            "{username}_",
            "{username}01"
        ];

        this.errorMessages = {
            404: "User not found. But don't worry, we've found some similar users below!",
            403: "API rate limit exceeded. Please try again later.",
            timeout: "Request timeout. Please check your connection and try again.",
            network: "Network error occurred. Please check your internet connection.",
            general: "An unexpected error occurred. Please try again."
        };
        
        this.initializeElements();
        this.initializeTheme();
        this.bindEvents();
        this.renderSearchHistory();
        this.setLoadingState(false);
    }

    initializeElements() {
        // Theme elements
        this.themeToggle = document.getElementById('themeToggle');
        this.themeIconLight = document.querySelector('.theme-toggle__icon--light');
        this.themeIconDark = document.querySelector('.theme-toggle__icon--dark');
        this.githubLogo = document.querySelector('.github-logo');

        // Form elements
        this.searchForm = document.getElementById('searchForm');
        this.usernameInput = document.getElementById('usernameInput');
        this.searchButton = document.getElementById('searchButton');
        this.clearButton = document.getElementById('clearButton');
        this.searchButtonText = document.querySelector('.search-button-text');
        this.searchButtonLoading = document.querySelector('.search-button-loading');

        // Search history elements
        this.searchHistory = document.getElementById('searchHistory');
        this.searchHistoryList = document.getElementById('searchHistoryList');

        // Section elements
        this.errorSection = document.getElementById('errorSection');
        this.loadingSection = document.getElementById('loadingSection');
        this.resultsSection = document.getElementById('resultsSection');
        this.recommendationsSection = document.getElementById('recommendationsSection');
        this.recommendationsList = document.getElementById('recommendationsList');

        // Error elements
        this.errorTitle = document.getElementById('errorTitle');
        this.errorText = document.getElementById('errorText');

        // User profile elements
        this.userAvatar = document.getElementById('userAvatar');
        this.userName = document.getElementById('userName');
        this.userLogin = document.getElementById('userLogin');
        this.userBio = document.getElementById('userBio');
        this.followersCount = document.getElementById('followersCount');
        this.followingCount = document.getElementById('followingCount');
        this.reposCount = document.getElementById('reposCount');
        this.userLocation = document.getElementById('userLocation');
        this.userCompany = document.getElementById('userCompany');
        this.userBlog = document.getElementById('userBlog');
        this.userJoined = document.getElementById('userJoined');
        this.profileLink = document.getElementById('profileLink');
        this.shareButton = document.getElementById('shareButton');

        // Detail containers
        this.locationDetail = document.getElementById('locationDetail');
        this.companyDetail = document.getElementById('companyDetail');
        this.blogDetail = document.getElementById('blogDetail');

        // Repository elements
        this.sortSelect = document.getElementById('sortSelect');
        this.repositoriesList = document.getElementById('repositoriesList');
        this.noRepositories = document.getElementById('noRepositories');
    }

    bindEvents() {
        // Search events
        this.searchForm.addEventListener('submit', this.handleSearch.bind(this));
        this.usernameInput.addEventListener('input', this.handleInputChange.bind(this));
        this.clearButton.addEventListener('click', this.clearSearch.bind(this));
        this.sortSelect.addEventListener('change', this.handleSortChange.bind(this));
        
        // Theme toggle
        this.themeToggle.addEventListener('click', this.toggleTheme.bind(this));
        
        // Share button
        this.shareButton.addEventListener('click', this.shareProfile.bind(this));
    }

    // Theme Management
    initializeTheme() {
        this.applyTheme(this.currentTheme);
    }

    loadTheme() {
        try {
            const saved = localStorage.getItem('github-finder-theme');
            if (saved) return saved;
            
            // Auto-detect system preference
            return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        } catch (error) {
            console.warn('Could not load theme preference:', error);
            return 'light';
        }
    }

    saveTheme(theme) {
        try {
            localStorage.setItem('github-finder-theme', theme);
        } catch (error) {
            console.warn('Could not save theme preference:', error);
        }
    }

    toggleTheme() {
        this.currentTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        this.applyTheme(this.currentTheme);
        this.saveTheme(this.currentTheme);
    }

    applyTheme(theme) {
        document.documentElement.setAttribute('data-color-scheme', theme);
        
        if (theme === 'dark') {
            this.themeIconLight.classList.add('hidden');
            this.themeIconDark.classList.remove('hidden');
        } else {
            this.themeIconLight.classList.remove('hidden');
            this.themeIconDark.classList.add('hidden');
        }
    }

    // Search History Management
    loadSearchHistory() {
        try {
            const saved = localStorage.getItem('github-finder-history');
            return saved ? JSON.parse(saved) : [];
        } catch (error) {
            console.warn('Could not load search history:', error);
            return [];
        }
    }

    saveSearchHistory() {
        try {
            localStorage.setItem('github-finder-history', JSON.stringify(this.searchHistoryData));
        } catch (error) {
            console.warn('Could not save search history:', error);
        }
    }

    addToSearchHistory(username) {
        // Remove if exists and add to front
        this.searchHistoryData = this.searchHistoryData.filter(item => item !== username);
        this.searchHistoryData.unshift(username);
        
        // Keep only last 5 searches
        this.searchHistoryData = this.searchHistoryData.slice(0, 5);
        this.saveSearchHistory();
        this.renderSearchHistory();
    }

    renderSearchHistory() {
        if (this.searchHistoryData.length === 0) {
            this.searchHistory.classList.add('hidden');
            return;
        }

        this.searchHistoryList.innerHTML = this.searchHistoryData
            .map(username => `
                <button class="search-history__item" data-username="${username}">
                    ${username}
                </button>
            `)
            .join('');
        
        // Add click listeners to history items
        const historyItems = this.searchHistoryList.querySelectorAll('.search-history__item');
        historyItems.forEach(item => {
            item.addEventListener('click', (e) => {
                const username = e.target.getAttribute('data-username');
                this.searchFromHistory(username);
            });
        });
        
        this.searchHistory.classList.remove('hidden');
    }

    searchFromHistory(username) {
        this.usernameInput.value = username;
        this.searchUser(username);
    }

    clearSearch() {
        this.usernameInput.value = '';
        this.clearButton.classList.add('hidden');
        this.hideAllSections();
        this.usernameInput.focus();
    }

    handleInputChange() {
        const value = this.usernameInput.value.trim();
        
        // Show/hide clear button
        if (value) {
            this.clearButton.classList.remove('hidden');
        } else {
            this.clearButton.classList.add('hidden');
            this.hideAllSections();
        }

        // Clear existing timeout
        if (this.searchTimeout) {
            clearTimeout(this.searchTimeout);
        }
    }

    handleSearch(event) {
        event.preventDefault();
        
        const username = this.usernameInput.value.trim();
        if (!username) {
            this.showError('Validation Error', 'Please enter a GitHub username.');
            return;
        }

        // Clear any existing timeout
        if (this.searchTimeout) {
            clearTimeout(this.searchTimeout);
        }

        // Debounced search
        this.searchTimeout = setTimeout(() => {
            this.searchUser(username);
        }, this.debounceDelay);
    }

    handleSortChange() {
        const sortBy = this.sortSelect.value;
        this.sortRepositories(sortBy);
        this.renderRepositories();
    }

    setLoadingState(isLoading) {
        try {
            this.searchButton.disabled = isLoading;
            
            if (isLoading) {
                this.searchButtonText.classList.add('hidden');
                this.searchButtonLoading.classList.remove('hidden');
            } else {
                this.searchButtonText.classList.remove('hidden');
                this.searchButtonLoading.classList.add('hidden');
            }
        } catch (error) {
            console.error('Error in setLoadingState:', error);
            this.searchButton.disabled = false;
            if (this.searchButtonText) this.searchButtonText.classList.remove('hidden');
            if (this.searchButtonLoading) this.searchButtonLoading.classList.add('hidden');
        }
    }

    async fetchWithTimeout(url) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.requestTimeout);

        try {
            const response = await fetch(url, {
                signal: controller.signal,
                headers: {
                    'Accept': 'application/vnd.github.v3+json',
                    'User-Agent': 'GitHub-User-Finder'
                }
            });
            
            clearTimeout(timeoutId);
            return response;
        } catch (error) {
            clearTimeout(timeoutId);
            if (error.name === 'AbortError') {
                throw new Error('TIMEOUT');
            }
            throw error;
        }
    }

    async searchUser(username) {
        this.setLoadingState(true);
        this.hideAllSections();
        this.showLoadingSection();

        try {
            const [userData, reposData] = await Promise.all([
                this.fetchUserData(username),
                this.fetchUserRepositories(username)
            ]);

            this.currentUser = userData;
            this.currentRepos = reposData;
            
            // Add to search history on success
            this.addToSearchHistory(username);

            this.hideAllSections();
            this.renderUserProfile();
            this.renderRepositories();
            this.resultsSection.classList.remove('hidden');

        } catch (error) {
            this.hideAllSections();
            
            if (error.message === 'USER_NOT_FOUND') {
                await this.handleUserNotFound(username);
            } else {
                this.handleError(error);
            }
        } finally {
            this.setLoadingState(false);
        }
    }

    async fetchUserData(username) {
        const url = `${this.config.baseURL}/users/${username}`;
        
        try {
            const response = await this.fetchWithTimeout(url);
            
            if (!response.ok) {
                if (response.status === 404) {
                    throw new Error('USER_NOT_FOUND');
                } else if (response.status === 403) {
                    throw new Error('RATE_LIMIT_EXCEEDED');
                } else {
                    console.error('API Error:', response.status, response.statusText);
                    throw new Error('API_ERROR');
                }
            }

            return await response.json();
        } catch (error) {
            if (error.message === 'TIMEOUT') {
                throw new Error('TIMEOUT');
            } else if (!navigator.onLine) {
                throw new Error('NETWORK_ERROR');
            }
            console.error('Fetch user data error:', error);
            throw error;
        }
    }

    async fetchUserRepositories(username) {
        const url = `${this.config.baseURL}/users/${username}/repos?per_page=50&sort=updated`;
        
        try {
            const response = await this.fetchWithTimeout(url);
            
            if (!response.ok) {
                if (response.status === 403) {
                    throw new Error('RATE_LIMIT_EXCEEDED');
                } else {
                    console.error('Repos API Error:', response.status, response.statusText);
                    // Don't throw error for repos, just return empty array
                    return [];
                }
            }

            return await response.json();
        } catch (error) {
            if (error.message === 'TIMEOUT') {
                throw new Error('TIMEOUT');
            } else if (!navigator.onLine) {
                throw new Error('NETWORK_ERROR');
            }
            console.warn('Could not fetch repositories:', error);
            return []; // Return empty array instead of throwing
        }
    }

    // Recommendation System
    async handleUserNotFound(originalUsername) {
        this.showError('User Not Found', this.errorMessages[404]);
        
        try {
            const suggestions = await this.generateUsernameSuggestions(originalUsername);
            if (suggestions.length > 0) {
                this.renderRecommendations(suggestions);
            }
        } catch (error) {
            console.error('Error generating suggestions:', error);
        }
    }

    async generateUsernameSuggestions(originalUsername) {
        const suggestions = [];
        const maxSuggestions = 8;

        try {
            // 1. Pattern-based suggestions
            const patternSuggestions = this.generatePatternSuggestions(originalUsername);
            
            // 2. GitHub Search API suggestions
            const searchSuggestions = await this.fetchSimilarUsers(originalUsername);
            
            // 3. Character modification suggestions
            const modificationSuggestions = this.generateModificationSuggestions(originalUsername);
            
            // Combine and deduplicate
            const allSuggestions = [
                ...searchSuggestions.slice(0, 4),
                ...patternSuggestions.slice(0, 3),
                ...modificationSuggestions.slice(0, 2)
            ];

            // Remove duplicates and limit
            const uniqueSuggestions = [...new Set(allSuggestions)];
            return uniqueSuggestions.slice(0, maxSuggestions);

        } catch (error) {
            console.error('Error in generateUsernameSuggestions:', error);
            return this.generatePatternSuggestions(originalUsername).slice(0, maxSuggestions);
        }
    }

    generatePatternSuggestions(username) {
        return this.recommendationPatterns.map(pattern => 
            pattern.replace('{username}', username)
        );
    }

    generateModificationSuggestions(username) {
        const suggestions = [];
        
        // Add numbers
        suggestions.push(username + '1', username + '2', username + '10');
        
        // Add/remove characters
        if (username.length > 3) {
            suggestions.push(username.slice(0, -1)); // Remove last char
        }
        suggestions.push(username + 'x'); // Add 'x'
        
        // Character substitution (simple)
        if (username.includes('a')) suggestions.push(username.replace('a', 'e'));
        if (username.includes('e')) suggestions.push(username.replace('e', 'a'));
        
        return suggestions;
    }

    async fetchSimilarUsers(username) {
        try {
            const url = `${this.config.baseURL}/search/users?q=${username}&type=Users&per_page=10`;
            const response = await this.fetchWithTimeout(url);
            
            if (!response.ok) return [];
            
            const data = await response.json();
            return data.items ? data.items.map(user => user.login) : [];
            
        } catch (error) {
            console.error('Error fetching similar users:', error);
            return [];
        }
    }

    async renderRecommendations(suggestions) {
        if (suggestions.length === 0) return;

        try {
            const recommendationCards = await Promise.all(
                suggestions.map(async (username) => {
                    try {
                        const userData = await this.fetchUserData(username);
                        return this.createRecommendationCard(userData);
                    } catch (error) {
                        // If user doesn't exist, create a simple suggestion card
                        return this.createSimpleRecommendationCard(username);
                    }
                })
            );

            this.recommendationsList.innerHTML = recommendationCards.join('');
            
            // Add click listeners to recommendation cards
            const recommendationCards2 = this.recommendationsList.querySelectorAll('.recommendation-card');
            recommendationCards2.forEach(card => {
                card.addEventListener('click', (e) => {
                    const username = e.currentTarget.getAttribute('data-username');
                    if (username) {
                        this.searchFromRecommendation(username);
                    }
                });
            });
            
            this.recommendationsSection.classList.remove('hidden');
            
        } catch (error) {
            console.error('Error rendering recommendations:', error);
        }
    }

    createRecommendationCard(user) {
        return `
            <div class="recommendation-card" data-username="${user.login}" style="cursor: pointer;">
                <img class="recommendation-card__avatar" src="${user.avatar_url}" alt="${user.login}">
                <div class="recommendation-card__username">${user.name || user.login}</div>
                <p class="recommendation-card__login">@${user.login}</p>
            </div>
        `;
    }

    createSimpleRecommendationCard(username) {
        return `
            <div class="recommendation-card" data-username="${username}" style="cursor: pointer;">
                <div class="recommendation-card__avatar" style="background: var(--color-secondary); display: flex; align-items: center; justify-content: center; font-weight: bold; color: var(--color-text);">
                    ${username.charAt(0).toUpperCase()}
                </div>
                <div class="recommendation-card__username">${username}</div>
                <p class="recommendation-card__login">Suggested username</p>
            </div>
        `;
    }

    searchFromRecommendation(username) {
        this.usernameInput.value = username;
        this.searchUser(username);
    }

    renderUserProfile() {
        const user = this.currentUser;

        // Basic info
        this.userAvatar.src = user.avatar_url;
        this.userAvatar.alt = `${user.login}'s avatar`;
        this.userName.textContent = user.name || user.login;
        this.userLogin.textContent = `@${user.login}`;
        
        // Bio
        if (user.bio) {
            this.userBio.textContent = user.bio;
            this.userBio.style.display = 'block';
        } else {
            this.userBio.style.display = 'none';
        }

        // Stats
        this.followersCount.textContent = this.formatNumber(user.followers);
        this.followingCount.textContent = this.formatNumber(user.following);
        this.reposCount.textContent = this.formatNumber(user.public_repos);

        // Details
        this.renderUserDetail(this.locationDetail, this.userLocation, user.location);
        this.renderUserDetail(this.companyDetail, this.userCompany, user.company);
        this.renderUserBlog(user.blog);

        // Joined date
        this.userJoined.textContent = this.formatDate(user.created_at);

        // Profile link
        this.profileLink.href = user.html_url;
    }

    renderUserDetail(container, element, value) {
        if (value) {
            element.textContent = value;
            container.style.display = 'flex';
        } else {
            container.style.display = 'none';
        }
    }

    renderUserBlog(blogUrl) {
        if (blogUrl) {
            const url = blogUrl.startsWith('http') ? blogUrl : `https://${blogUrl}`;
            this.userBlog.href = url;
            this.userBlog.textContent = blogUrl;
            this.blogDetail.style.display = 'flex';
        } else {
            this.blogDetail.style.display = 'none';
        }
    }

    sortRepositories(sortBy) {
        switch (sortBy) {
            case 'stars':
                this.currentRepos.sort((a, b) => b.stargazers_count - a.stargazers_count);
                break;
            case 'forks':
                this.currentRepos.sort((a, b) => b.forks_count - a.forks_count);
                break;
            case 'created':
                this.currentRepos.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                break;
            case 'name':
                this.currentRepos.sort((a, b) => a.name.localeCompare(b.name));
                break;
            case 'updated':
            default:
                this.currentRepos.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
                break;
        }
    }

    renderRepositories() {
        if (!this.currentRepos || this.currentRepos.length === 0) {
            this.repositoriesList.style.display = 'none';
            this.noRepositories.classList.remove('hidden');
            return;
        }

        this.noRepositories.classList.add('hidden');
        this.repositoriesList.style.display = 'block';

        const reposToShow = this.currentRepos.slice(0, 10);
        
        this.repositoriesList.innerHTML = reposToShow.map(repo => 
            this.createRepositoryCard(repo)
        ).join('');
    }

    createRepositoryCard(repo) {
        const language = repo.language || 'Text';
        const description = repo.description || 'No description available';
        const starsCount = this.formatNumber(repo.stargazers_count);
        const forksCount = this.formatNumber(repo.forks_count);
        const createdDate = this.formatDate(repo.created_at);
        const updatedDate = this.formatDate(repo.updated_at);
        const languageColor = this.languageColors[language] || '#666';
        const topics = repo.topics || [];

        const topicsHtml = topics.length > 0 ? `
            <div class="repository-card__topics">
                ${topics.slice(0, 3).map(topic => `
                    <span class="topic-tag">${topic}</span>
                `).join('')}
            </div>
        ` : '';

        return `
            <div class="card repository-card">
                <div class="card__body">
                    <div class="repository-card__header">
                        <a href="${repo.html_url}" target="_blank" rel="noopener noreferrer" class="repository-card__title">
                            ${repo.name}
                        </a>
                        <div class="repository-card__language">
                            <span class="language-dot" style="background-color: ${languageColor};"></span>
                            ${language}
                        </div>
                    </div>
                    
                    <p class="repository-card__description">${description}</p>
                    
                    ${topicsHtml}
                    
                    <div class="repository-card__stats">
                        <div class="repository-stat">
                            <span class="repository-stat__icon">⭐</span>
                            <span>${starsCount}</span>
                        </div>
                        <div class="repository-stat">
                            <span class="repository-stat__icon">🍴</span>
                            <span>${forksCount}</span>
                        </div>
                    </div>
                    
                    <div class="repository-card__meta">
                        <span>Created ${createdDate}</span>
                        <span>Updated ${updatedDate}</span>
                    </div>
                </div>
            </div>
        `;
    }

    shareProfile() {
        if (!this.currentUser) return;

        const shareData = {
            title: `${this.currentUser.name || this.currentUser.login} - GitHub Profile`,
            text: `Check out ${this.currentUser.name || this.currentUser.login}'s GitHub profile!`,
            url: this.currentUser.html_url
        };

        if (navigator.share) {
            navigator.share(shareData).catch(err => console.log('Error sharing:', err));
        } else {
            // Fallback: copy to clipboard
            const fallbackText = `${shareData.title}\n${shareData.url}`;
            if (navigator.clipboard) {
                navigator.clipboard.writeText(fallbackText).then(() => {
                    alert('Profile information copied to clipboard!');
                }).catch(() => {
                    prompt('Copy this profile information:', fallbackText);
                });
            } else {
                prompt('Copy this profile information:', fallbackText);
            }
        }
    }

    handleError(error) {
        let title = 'Error';
        let message = this.errorMessages.general;

        try {
            switch (error.message) {
                case 'RATE_LIMIT_EXCEEDED':
                    title = 'Rate Limit Exceeded';
                    message = this.errorMessages[403];
                    break;
                case 'TIMEOUT':
                    title = 'Request Timeout';
                    message = this.errorMessages.timeout;
                    break;
                case 'NETWORK_ERROR':
                    title = 'Network Error';
                    message = this.errorMessages.network;
                    break;
                default:
                    title = 'API Error';
                    message = this.errorMessages.general;
                    break;
            }

            this.showError(title, message);
        } catch (errorHandlingError) {
            console.error('Error in handleError:', errorHandlingError);
            this.showError('Error', this.errorMessages.general);
        } finally {
            this.setLoadingState(false);
        }
    }

    showError(title, message) {
        try {
            this.errorTitle.textContent = title;
            this.errorText.textContent = message;
            this.errorSection.classList.remove('hidden');
        } catch (error) {
            console.error('Error in showError:', error);
        }
    }

    showLoadingSection() {
        try {
            this.loadingSection.classList.remove('hidden');
        } catch (error) {
            console.error('Error in showLoadingSection:', error);
        }
    }

    hideAllSections() {
        try {
            this.errorSection.classList.add('hidden');
            this.loadingSection.classList.add('hidden');
            this.resultsSection.classList.add('hidden');
            this.recommendationsSection.classList.add('hidden');
        } catch (error) {
            console.error('Error in hideAllSections:', error);
        }
    }

    formatNumber(num) {
        if (num >= 1000000) {
            return (num / 1000000).toFixed(1) + 'M';
        } else if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'K';
        }
        return num.toString();
    }

    formatDate(dateString) {
        try {
            const date = new Date(dateString);
            const options = { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
            };
            return date.toLocaleDateString('en-US', options);
        } catch (error) {
            console.error('Error formatting date:', error);
            return 'Unknown';
        }
    }
}

// Global app instance
let app;

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    try {
        app = new GitHubUserFinder();
    } catch (error) {
        console.error('Error initializing GitHubUserFinder:', error);
    }
});

// Handle online/offline status
window.addEventListener('online', () => {
    console.log('Connection restored');
});

window.addEventListener('offline', () => {
    console.log('Connection lost');
});

// Additional safeguard for loading states
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && app) {
        app.setLoadingState(false);
    }
});