// State Management
let state = {
    releases: [],
    filteredReleases: [],
    filters: {
        search: '',
        type: 'all'
    },
    sortOrder: 'desc',
    selectedUpdate: null
};

// DOM Elements
const timeline = document.getElementById('timeline');
const refreshBtn = document.getElementById('refresh-btn');
const refreshIcon = refreshBtn.querySelector('.btn-icon');
const loadingState = document.getElementById('loading-state');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('search-input');
const typeButtons = document.querySelectorAll('.type-btn');
const sortOrderSelect = document.getElementById('sort-order');
const syncStatus = document.getElementById('sync-status');
const cacheIndicator = document.getElementById('cache-indicator');

// Mobile Menu Toggle
const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
const sidebar = document.querySelector('.sidebar');

// Modal Elements
const tweetModal = document.getElementById('tweet-modal');
const modalDate = document.getElementById('modal-date');
const modalBadge = document.getElementById('modal-badge');
const modalPreviewText = document.getElementById('modal-preview-text');
const tweetTextarea = document.getElementById('tweet-textarea');
const charCountSpan = document.getElementById('char-count');
const progressCircle = document.getElementById('progress-circle');
const modalCancelBtn = document.getElementById('modal-cancel-btn');
const closeModalBtn = document.getElementById('close-modal-btn');
const tweetSubmitBtn = document.getElementById('tweet-submit-btn');

// Toast Elements
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');

// Initialize Lucide Icons
lucide.createIcons();

// --- Event Listeners ---
document.addEventListener('DOMContentLoaded', () => {
    fetchReleases();
    
    refreshBtn.addEventListener('click', () => fetchReleases(true));
    searchInput.addEventListener('input', handleSearch);
    sortOrderSelect.addEventListener('change', handleSortChange);
    
    typeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            typeButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.filters.type = btn.dataset.type;
            applyFiltersAndRender();
        });
    });
    
    // Modal Listeners
    modalCancelBtn.addEventListener('click', hideTweetModal);
    closeModalBtn.addEventListener('click', hideTweetModal);
    tweetTextarea.addEventListener('input', updateCharCount);
    tweetSubmitBtn.addEventListener('click', submitTweet);
    
    // Mobile Sidebar Toggle
    if (mobileMenuToggle) {
        mobileMenuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('open');
        });
    }
    
    // Close sidebar on option select in mobile
    typeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            if (window.innerWidth <= 900) {
                sidebar.classList.remove('open');
            }
        });
    });
});

// --- Fetch Data ---
async function fetchReleases(forceRefresh = false) {
    showLoading(true);
    
    // Spin refresh button
    refreshIcon.classList.add('spinning');
    refreshBtn.disabled = true;
    
    const url = forceRefresh ? '/api/releases?refresh=true' : '/api/releases';
    
    try {
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.status === 'success' || data.status === 'warning') {
            state.releases = data.releases;
            
            // Update UI indicators
            if (data.source === 'cache') {
                cacheIndicator.classList.remove('hidden');
                syncStatus.textContent = 'Using Cached Data';
                syncStatus.style.color = 'var(--text-secondary)';
            } else {
                cacheIndicator.classList.add('hidden');
                syncStatus.textContent = 'Connected & Live';
                syncStatus.style.color = 'var(--color-feature)';
            }
            
            if (data.status === 'warning') {
                showToast(data.message, 'warning');
            }
            
            applyFiltersAndRender();
        } else {
            showToast(data.message || 'Error fetching release notes.', 'error');
            showEmptyState(true);
        }
    } catch (error) {
        console.error('Error:', error);
        showToast('Network error while loading feed.', 'error');
        showEmptyState(true);
    } finally {
        showLoading(false);
        refreshIcon.classList.remove('spinning');
        refreshBtn.disabled = false;
    }
}

// --- Search & Filter Logic ---
function handleSearch(e) {
    state.filters.search = e.target.value.toLowerCase().trim();
    applyFiltersAndRender();
}

function handleSortChange(e) {
    state.sortOrder = e.target.value;
    applyFiltersAndRender();
}

function applyFiltersAndRender() {
    let filtered = [];
    
    state.releases.forEach(day => {
        // Filter the individual updates inside each day
        const dayUpdates = day.updates.filter(update => {
            // Type matching
            const matchType = state.filters.type === 'all' || 
                update.type.toLowerCase() === state.filters.type.toLowerCase();
            
            // Search text matching
            const textToSearch = `${update.type} ${update.description}`.toLowerCase();
            const matchSearch = !state.filters.search || textToSearch.includes(state.filters.search);
            
            return matchType && matchSearch;
        });
        
        // Only keep days that have matching updates after filtering
        if (dayUpdates.length > 0) {
            filtered.push({
                ...day,
                updates: dayUpdates
            });
        }
    });
    
    // Sort logic
    filtered.sort((a, b) => {
        const dateA = new Date(a.updated || a.date);
        const dateB = new Date(b.updated || b.date);
        return state.sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
    });
    
    state.filteredReleases = filtered;
    renderTimeline();
}

// --- UI Rendering ---
function renderTimeline() {
    timeline.innerHTML = '';
    
    if (state.filteredReleases.length === 0) {
        showEmptyState(true);
        return;
    }
    
    showEmptyState(false);
    
    state.filteredReleases.forEach(day => {
        const dayEl = document.createElement('div');
        dayEl.className = 'timeline-day';
        
        // Calculate relative time string
        const relativeTimeStr = getRelativeTime(day.updated || day.date);
        
        let updatesHTML = '';
        day.updates.forEach((update, idx) => {
            const badgeClass = getBadgeClass(update.type);
            updatesHTML += `
                <div class="update-card" data-date="${day.date}" data-idx="${idx}">
                    <div class="card-header">
                        <span class="badge ${badgeClass}">${update.type}</span>
                        <div class="card-actions">
                            <button class="action-icon-btn btn-tweet-action" title="Tweet this update" onclick="openTweetComposer('${day.date}', ${idx})">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                                </svg>
                            </button>
                        </div>
                    </div>
                    <div class="card-content">
                        ${update.description}
                    </div>
                </div>
            `;
        });
        
        dayEl.innerHTML = `
            <div class="day-header">
                <h2>${day.date}</h2>
                <div class="relative-time">${relativeTimeStr}</div>
            </div>
            <div class="day-updates">
                ${updatesHTML}
            </div>
        `;
        
        timeline.appendChild(dayEl);
    });
}

// --- Tweet Modal Logic ---
window.openTweetComposer = function(dateStr, updateIdx) {
    const day = state.releases.find(d => d.date === dateStr);
    if (!day) return;
    
    const update = day.updates[updateIdx];
    if (!update) return;
    
    state.selectedUpdate = {
        date: dateStr,
        ...update
    };
    
    // Set UI
    modalDate.textContent = dateStr;
    modalBadge.textContent = update.type;
    modalBadge.className = `badge ${getBadgeClass(update.type)}`;
    modalPreviewText.innerHTML = update.description;
    
    // Generate draft
    const tweetText = generateDraftTweet(update);
    tweetTextarea.value = tweetText;
    
    // Update character limit ring
    updateCharCount();
    
    // Show modal
    tweetModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden'; // prevent bg scrolling
};

function hideTweetModal() {
    tweetModal.classList.add('hidden');
    document.body.style.overflow = '';
    state.selectedUpdate = null;
}

function stripHtml(html) {
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = html;
    return tempDiv.textContent || tempDiv.innerText || "";
}

function generateDraftTweet(update) {
    let rawText = stripHtml(update.description).trim();
    // Normalize spaces and linebreaks
    rawText = rawText.replace(/\s+/g, ' ');
    
    const prefix = `BigQuery [${update.type}]: `;
    const hashtags = `\n\n#BigQuery #GoogleCloud`;
    const learnMoreUrl = ` https://cloud.google.com/bigquery`;
    
    // Twitter's limit is 280 characters
    const maxDescLength = 280 - prefix.length - hashtags.length - learnMoreUrl.length - 4; // 4 safety chars (ellipses)
    
    let descText = rawText;
    if (descText.length > maxDescLength) {
        descText = descText.slice(0, maxDescLength).trim() + '...';
    }
    
    return `${prefix}${descText}${learnMoreUrl}${hashtags}`;
}

function updateCharCount() {
    const text = tweetTextarea.value;
    const len = text.length;
    const limit = 280;
    
    charCountSpan.textContent = limit - len;
    
    // Progress circle math
    const radius = 14;
    const circumference = 2 * Math.PI * radius;
    
    progressCircle.style.strokeDasharray = circumference;
    
    if (len > limit) {
        progressCircle.style.strokeDashoffset = 0;
        progressCircle.style.stroke = 'var(--color-issue)';
        charCountSpan.style.color = 'var(--color-issue)';
        tweetSubmitBtn.disabled = true;
    } else {
        const offset = circumference - (len / limit) * circumference;
        progressCircle.style.strokeDashoffset = offset;
        
        if (limit - len <= 20) {
            progressCircle.style.stroke = 'var(--color-deprecation)';
            charCountSpan.style.color = 'var(--color-deprecation)';
        } else {
            progressCircle.style.stroke = 'var(--google-blue)';
            charCountSpan.style.color = 'var(--text-secondary)';
        }
        tweetSubmitBtn.disabled = false;
    }
}

function submitTweet() {
    const tweetText = tweetTextarea.value;
    if (tweetText.length > 280) {
        showToast('Tweet exceeds the 280 character limit!', 'error');
        return;
    }
    
    const encodedTweet = encodeURIComponent(tweetText);
    const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${encodedTweet}`;
    
    // Open Twitter intent in a new window
    window.open(twitterIntentUrl, '_blank', 'width=550,height=420');
    
    hideTweetModal();
    showToast('Post drafted! Opened X/Twitter intent tab.');
}

// --- Helpers ---
function getBadgeClass(type) {
    const t = type.toLowerCase();
    if (t.includes('feature')) return 'feature';
    if (t.includes('issue') || t.includes('bug') || t.includes('fix')) return 'issue';
    if (t.includes('deprecation') || t.includes('removed')) return 'deprecation';
    return 'update';
}

function getRelativeTime(dateString) {
    try {
        const date = new Date(dateString);
        const now = new Date();
        const diffTime = Math.abs(now - date);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === 0 || diffDays === 1) return 'Today';
        if (diffDays === 2) return 'Yesterday';
        if (diffDays < 7) return `${diffDays} days ago`;
        if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
        
        // Fall back to clean date string format
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (e) {
        return '';
    }
}

function showLoading(show) {
    if (show) {
        loadingState.classList.remove('hidden');
        timeline.classList.add('hidden');
        emptyState.classList.add('hidden');
    } else {
        loadingState.classList.add('hidden');
        timeline.classList.remove('hidden');
    }
}

function showEmptyState(show) {
    if (show) {
        emptyState.classList.remove('hidden');
        timeline.classList.add('hidden');
    } else {
        emptyState.classList.add('hidden');
    }
}

function showToast(message, type = 'success') {
    toastMessage.textContent = message;
    
    // Change styling based on type
    if (type === 'error') {
        toast.style.borderLeftColor = 'var(--color-issue)';
        toast.querySelector('.toast-icon').style.color = 'var(--color-issue)';
    } else if (type === 'warning') {
        toast.style.borderLeftColor = 'var(--color-deprecation)';
        toast.querySelector('.toast-icon').style.color = 'var(--color-deprecation)';
    } else {
        toast.style.borderLeftColor = 'var(--color-feature)';
        toast.querySelector('.toast-icon').style.color = 'var(--color-feature)';
    }
    
    toast.classList.remove('hidden');
    
    // Hide toast after 4 seconds
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 4000);
}
