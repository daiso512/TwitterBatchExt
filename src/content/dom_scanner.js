/**
 * dom_scanner.js
 * Scans the page for valid targets (Tweets, User Cards).
 * Uses robust selectors to handle X.com's obfuscated class names.
 */
class DOMScanner {
    constructor() {
        // Selectors are notoriously flaky on X.com due to randomly generated classes.
        // We use a combination of `data-testid` attributes which are more stable.
        this.selectors = {
            tweet: '[data-testid="tweet"]',
            likeButton: '[data-testid="like"]',
            unlikeButton: '[data-testid="unlike"]',
            followButton: '[data-testid$="-follow"]', // Ends with -follow (e.g. 12345-follow)
            unfollowButton: '[data-testid$="-unfollow"]',
            userCell: '[data-testid="UserCell"]',
            // Additional selectors for user info
            userAvatar: '[data-testid="UserAvatar-Container"]',
            userName: '[data-testid="User-Name"]',
            // Profile page selectors
            profileFollowButton: '[data-testid="placementTracking"] [role="button"]',
            followingIndicator: '[data-testid="userFollowIndicator"]'
        };
    }

    /**
     * Scans current viewport + buffer for action candidates.
     * @returns {Array<HTMLElement>}
     */
    findLikeCandidates() {
        const tweets = document.querySelectorAll(this.selectors.tweet);
        const candidates = [];

        tweets.forEach(tweet => {
            // Find the Like button within the tweet
            const likeBtn = tweet.querySelector(this.selectors.likeButton);
            if (likeBtn) {
                candidates.push({
                    type: 'LIKE',
                    element: likeBtn,
                    context: tweet // Store context for filtering (e.g. check text content)
                });
            }
        });

        return candidates;
    }

    /**
     * Find users that can be followed
     * @returns {Array<object>}
     */
    findFollowCandidates() {
        // Typically found in "Followers" lists or "Who to follow"
        const userCells = document.querySelectorAll(this.selectors.userCell);
        const candidates = [];

        userCells.forEach(cell => {
            const followBtn = cell.querySelector(this.selectors.followButton);
            if (followBtn) {
                const userInfo = this.extractUserInfo(cell);
                candidates.push({
                    type: 'FOLLOW',
                    element: followBtn,
                    context: cell,
                    userInfo: userInfo
                });
            }
        });
        return candidates;
    }

    /**
     * Find users that can be unfollowed
     * @returns {Array<object>}
     */
    findUnfollowCandidates() {
        const userCells = document.querySelectorAll(this.selectors.userCell);
        const candidates = [];

        userCells.forEach(cell => {
            const unfollowBtn = cell.querySelector(this.selectors.unfollowButton);
            if (unfollowBtn) {
                const userInfo = this.extractUserInfo(cell);
                candidates.push({
                    type: 'UNFOLLOW',
                    element: unfollowBtn,
                    context: cell,
                    userInfo: userInfo
                });
            }
        });

        // Also check for "Following" buttons on the page (profile pages)
        const followingBtns = document.querySelectorAll('[aria-label*="Following @"]');
        followingBtns.forEach(btn => {
            // Extract username from aria-label
            const ariaLabel = btn.getAttribute('aria-label') || '';
            const match = ariaLabel.match(/Following @(\w+)/);
            if (match) {
                const username = match[1];
                // Check if already in candidates
                const exists = candidates.some(c => c.userInfo && c.userInfo.username === username);
                if (!exists) {
                    candidates.push({
                        type: 'UNFOLLOW',
                        element: btn,
                        context: btn.closest('[data-testid="cellInnerDiv"]') || btn,
                        userInfo: { username: username }
                    });
                }
            }
        });

        return candidates;
    }

    /**
     * Extract user information from a user cell element
     * @param {HTMLElement} cell - UserCell element
     * @returns {object} - User information
     */
    extractUserInfo(cell) {
        const info = {
            username: null,
            displayName: null,
            isVerified: false,
            followsBack: false,
            bio: null
        };

        try {
            // Try to find username (usually starts with @)
            const links = cell.querySelectorAll('a[href^="/"]');
            for (const link of links) {
                const href = link.getAttribute('href');
                if (href && href.match(/^\/[a-zA-Z0-9_]+$/)) {
                    info.username = href.substring(1); // Remove leading /
                    break;
                }
            }

            // Find display name
            const userNameContainer = cell.querySelector('[data-testid="User-Name"]');
            if (userNameContainer) {
                // First span usually contains the display name
                const displayNameSpan = userNameContainer.querySelector('span span');
                if (displayNameSpan) {
                    info.displayName = displayNameSpan.textContent.trim();
                }
            }

            // Check for verified badge
            const verifiedBadge = cell.querySelector('[data-testid="icon-verified"]');
            info.isVerified = !!verifiedBadge;

            // Check if user follows back (look for "Follows you" indicator)
            const followsYouIndicator = cell.querySelector('[data-testid="userFollowIndicator"]');
            if (followsYouIndicator) {
                info.followsBack = true;
            }

            // Try to get bio text
            const bioElement = cell.querySelector('[data-testid="UserDescription"]');
            if (bioElement) {
                info.bio = bioElement.textContent.trim();
            }

            // Try to extract follower/following counts if visible
            const statsText = cell.textContent;
            const followerMatch = statsText.match(/(\d+(?:,\d+)*(?:\.\d+)?[KMB]?)\s*(?:Followers|关注者)/i);
            if (followerMatch) {
                info.followers = this.parseCount(followerMatch[1]);
            }

            const followingMatch = statsText.match(/(\d+(?:,\d+)*(?:\.\d+)?[KMB]?)\s*(?:Following|正在关注)/i);
            if (followingMatch) {
                info.following = this.parseCount(followingMatch[1]);
            }

        } catch (err) {
            console.error('Error extracting user info:', err);
        }

        return info;
    }

    /**
     * Parse count string (e.g., "1.5K", "2M") to number
     * @param {string} countStr 
     * @returns {number}
     */
    parseCount(countStr) {
        if (!countStr) return 0;

        countStr = countStr.replace(/,/g, '');
        const num = parseFloat(countStr);

        if (countStr.toUpperCase().includes('K')) {
            return num * 1000;
        } else if (countStr.toUpperCase().includes('M')) {
            return num * 1000000;
        } else if (countStr.toUpperCase().includes('B')) {
            return num * 1000000000;
        }

        return num;
    }

    /**
     * Get the current page type
     * @returns {string} - 'home', 'profile', 'following', 'followers', 'search', 'unknown'
     */
    getPageType() {
        const path = window.location.pathname;

        if (path === '/home') {
            return 'home';
        } else if (path.endsWith('/following')) {
            return 'following';
        } else if (path.endsWith('/followers')) {
            return 'followers';
        } else if (path.startsWith('/search')) {
            return 'search';
        } else if (path.match(/^\/[a-zA-Z0-9_]+$/)) {
            return 'profile';
        }

        return 'unknown';
    }

    /**
     * Check if current page is suitable for follow operations
     * @returns {boolean}
     */
    canFollow() {
        const pageType = this.getPageType();
        return ['home', 'profile', 'followers', 'search'].includes(pageType);
    }

    /**
     * Check if current page is suitable for unfollow operations
     * @returns {boolean}
     */
    canUnfollow() {
        const pageType = this.getPageType();
        return ['following', 'profile'].includes(pageType);
    }
}

window.domScanner = new DOMScanner();

