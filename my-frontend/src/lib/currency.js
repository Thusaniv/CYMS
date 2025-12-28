// Currency symbol mapping
export const getCurrencySymbol = (currencyCode) => {
    const currencyMap = {
        'LKR': 'Rs.',
        'INR': '₹',
        'USD': '$',
        'EUR': '€',
        'GBP': '£',
    };

    return currencyMap[currencyCode] || currencyCode;
};

// Format currency with symbol
export const formatCurrency = (amount, currencyCode = 'INR') => {
    const symbol = getCurrencySymbol(currencyCode);
    const formattedAmount = (amount || 0).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    return `${symbol}${formattedAmount}`;
};
