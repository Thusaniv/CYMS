// Update favicon dynamically
export const updateFavicon = (logoPath) => {
    if (!logoPath) return;

    // Remove existing favicon links
    const existingLinks = document.querySelectorAll("link[rel*='icon']");
    existingLinks.forEach(link => link.remove());

    // Create new favicon link
    const link = document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/x-icon';
    link.href = logoPath;

    // Add to document head
    document.head.appendChild(link);
};

// Fetch and set favicon from yard settings
export const setFaviconFromSettings = async () => {
    try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const response = await fetch('http://localhost:5000/api/yard-settings', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            if (data.logo) {
                updateFavicon(`/uploads/${data.logo}`);
            }
        }
    } catch (error) {
        console.error('Failed to load favicon from settings:', error);
    }
};
