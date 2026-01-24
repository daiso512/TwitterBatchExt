/**
 * executor.js
 * Handles safe interaction with DOM elements.
 * Simulates human-like events (mouseover, mousedown, mouseup, click).
 */
class InteractionExecutor {
    /**
     * Dispatches a sequence of events to simulate a real click.
     * @param {HTMLElement} element 
     */
    async safeClick(element) {
        if (!element) return false;

        // Scroll into view if needed
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await this.wait(300 + Math.random() * 200);

        const rect = element.getBoundingClientRect();
        const x = rect.left + (rect.width / 2);
        const y = rect.top + (rect.height / 2);

        const events = [
            new MouseEvent('mouseover', { view: window, bubbles: true, cancelable: true }),
            new MouseEvent('mousedown', { view: window, bubbles: true, cancelable: true }),
            new MouseEvent('mouseup', { view: window, bubbles: true, cancelable: true }),
            new MouseEvent('click', { view: window, bubbles: true, cancelable: true })
        ];

        for (const event of events) {
            element.dispatchEvent(event);
            await this.wait(50 + Math.random() * 50); // Small delay between events
        }

        return true;
    }

    wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Global instance
window.interactionExecutor = new InteractionExecutor();
